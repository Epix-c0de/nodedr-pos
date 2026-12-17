const crypto = require('crypto');
const express = require('express');
const prisma = require('../lib/prisma');
const router = express.Router();

// In-memory pairing codes with 60s TTL (replace with Redis in production)
const pairingCodes = new Map(); // code -> { sessionId, shopId, shopName, expiresAt }
// Scanned items queued per pairing session (sessionId -> Map<productId, qty>).
// The companion app scans barcodes; each scan adds the product to this
// queue. Nothing is sold until the cashier confirms the queue on a bill.
const sessionQueues = new Map(); // sessionId -> Map<productId, number>

// JWT secret for scanner session tokens (should be in env)
const SCANNER_JWT_SECRET = process.env.SCANNER_JWT_SECRET || 'scanner-secret-change-in-production';
const SCANNER_TOKEN_TTL = 4 * 60 * 60 * 1000; // 4 hours

function issueScannerToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({ ...payload, iat: Date.now(), exp: Date.now() + SCANNER_TOKEN_TTL })).toString('base64url');
  const signature = crypto.createHmac('sha256', SCANNER_JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verifyScannerToken(token) {
  try {
    const [header, body, signature] = token.split('.');
    const expectedSig = crypto.createHmac('sha256', SCANNER_JWT_SECRET).update(`${header}.${body}`).digest('base64url');
    if (signature !== expectedSig) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

// Effective sale price of a product: selling price, less percent/amount
// discount, rounded to the nearest paisa. The server computes it; the
// scanner only echoes it.
function effectivePrice(product) {
  let price = product.sellingPrice;
  if (product.discountType === 'percent') {
    price = price * (1 - (product.discountValue || 0) / 100);
  } else if (product.discountType === 'amount') {
    price = Math.max(0, price - (product.discountValue || 0));
  }
  return Math.round(price * 100) / 100;
}

// sessionId -> Map<productId, qty>
function queueFor(sessionId) {
  let q = sessionQueues.get(sessionId);
  if (!q) {
    q = new Map();
    sessionQueues.set(sessionId, q);
  }
  return q;
}

function queueEntries(sessionId) {
  const q = sessionQueues.get(sessionId);
  if (!q || q.size === 0) return [];
  return [...q.entries()].map(([productId, quantity]) => ({ productId, quantity }));
}

// Product info for the queued product ids (name, qty, effective price).
async function queuedItems(sessionId) {
  const entries = queueEntries(sessionId);
  if (entries.length === 0) return [];
  const products = await prisma.product.findMany({
    where: { id: { in: entries.map((e) => e.productId) } },
    select: { id: true, name: true, sellingPrice: true, discountType: true, discountValue: true },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  return entries
    .map((e) => {
      const p = byId.get(e.productId);
      if (!p) return null;
      return { productId: p.id, name: p.name, quantity: e.quantity, price: effectivePrice(p) };
    })
    .filter(Boolean);
}

function sweepExpiredPairingCodes() {
  const now = Date.now();
  for (const [code, entry] of pairingCodes) {
    if (entry.expiresAt < now) pairingCodes.delete(code);
  }
}

// POST /api/pos/scanner/pair
// Body: { code: "123456" }
// Returns: { sessionToken, checkoutId, shopName }
router.post('/pair', async (req, res) => {
  const { code } = req.body || {};
  if (!code || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: 'Invalid pairing code' });
  }
  const entry = pairingCodes.get(code);
  if (!entry) {
    return res.status(404).json({ error: 'Pairing code not found or expired' });
  }
  if (Date.now() > entry.expiresAt) {
    pairingCodes.delete(code);
    return res.status(410).json({ error: 'Pairing code expired' });
  }
  pairingCodes.delete(code); // single-use
  
  // The session token carries the sessionId so scans can be queued for
  // the pairing session; checkoutId is kept as an alias for callers
  // that already used that name.
  const sessionToken = issueScannerToken({
    sessionId: entry.sessionId,
    checkoutId: entry.sessionId,
    shopId: entry.shopId,
    type: 'scanner'
  });
  
  res.json({
    sessionToken,
    checkoutId: entry.sessionId,
    sessionId: entry.sessionId,
    shopName: entry.shopName
  });
});

// POST /api/pos/scanner/scan
// Auth: Bearer <sessionToken>
// Body: { barcode: "1234567890123", qty?: number }
// Finds the product and adds it to the pairing session's queue.
// Returns: { success, product, added, queue }
router.post('/scan', async (req, res) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing session token' });
  }
  const token = auth.slice(7);
  const payload = verifyScannerToken(token);
  if (!payload || payload.type !== 'scanner') {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }
  
  const { barcode, qty } = req.body || {};
  if (!barcode) {
    return res.status(400).json({ error: 'Barcode required' });
  }
  let quantity = 1;
  if (qty !== undefined) {
    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ error: 'Quantity must be a positive integer' });
    }
    quantity = qty;
  }
  
  // The session token carries the sessionId; scans are queued for it.
  const sessionId = payload.sessionId || payload.checkoutId;
  if (!sessionId) {
    return res.status(401).json({ error: 'Invalid session token' });
  }
  
  try {
    // Find product by barcode
    const product = await prisma.product.findUnique({
      where: { barcode },
      select: {
        id: true,
        name: true,
        sellingPrice: true,
        discountType: true,
        discountValue: true,
        unit: true,
        taxRate: true,
        taxClass: true,
        trackSerial: true,
        barcode: true,
        stock: true
      }
    });
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found', barcode });
    }
    
    const productInfo = {
      id: product.id,
      name: product.name,
      barcode: product.barcode,
      price: effectivePrice(product),
      unit: product.unit,
      trackSerial: product.trackSerial,
      taxRate: product.taxRate,
      taxClass: product.taxClass,
      was: product.sellingPrice
    };
    
    // Serial (IMEI) tracked products need the serials, which the companion
    // app can't supply at scan time. Look the product up, but leave it out
    // of the queue; the cashier confirms serial items on a bill.
    if (product.trackSerial) {
      return res.json({ success: true, product: productInfo, added: null, queue: await queuedItems(sessionId), serialsRequired: true });
    }
    
    // Add to the session queue, respecting available stock.
    const queue = queueFor(sessionId);
    const current = queue.get(product.id) || 0;
    if (current + quantity > product.stock) {
      return res.status(409).json({ error: `Insufficient stock for "${product.name}" (have ${product.stock}, need ${current + quantity})` });
    }
    queue.set(product.id, current + quantity);
    
    const added = { productId: product.id, quantity };
    res.json({ success: true, product: productInfo, added, queue: await queuedItems(sessionId) });
  } catch (err) {
    console.error('Scanner scan error:', err);
    res.status(500).json({ error: 'Scan failed' });
  }
});

// GET /api/pos/scanner/status
// Auth: Bearer <sessionToken>
// Returns: { sessionId, checkoutId, shopId, shopName, status, queuedItems }
router.get('/status', async (req, res) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing session token' });
  }
  const token = auth.slice(7);
  const payload = verifyScannerToken(token);
  if (!payload || payload.type !== 'scanner') {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }
  
  const sessionId = payload.sessionId || payload.checkoutId;
  if (!sessionId) {
    return res.status(401).json({ error: 'Invalid session token' });
  }
  
  let shopName = 'Shop';
  if (payload.shopId) {
    const shop = await prisma.shopSettings.findUnique({ where: { id: payload.shopId }, select: { shopName: true } });
    shopName = shop?.shopName || 'Shop';
  }
  
  res.json({
    sessionId,
    checkoutId: sessionId,
    shopId: payload.shopId ?? null,
    shopName,
    status: 'active',
    queuedItems: await queuedItems(sessionId)
  });
});

// Helper: Generate pairing code (called from POS when "Connect Scanner" clicked)
// POST /api/pos/scanner/generate-pairing
// Auth: POS session (cookie)
// Body: { sessionId }
// Returns: { code, expiresAt }
router.post('/generate-pairing', async (req, res) => {
  // This endpoint is called from POS with authenticated session
  const { sessionId } = req.body || {};
  if (!sessionId || typeof sessionId !== 'string') {
    return res.status(400).json({ error: 'sessionId required' });
  }
  
  // The POS is authenticated (cookie); resolve its shop for the pairing.
  let shopId = null;
  let shopName = 'Shop';
  try {
    const shop = await prisma.shopSettings.findFirst({ select: { id: true, shopName: true } });
    if (shop) {
      shopId = shop.id;
      shopName = shop.shopName;
    }
  } catch (err) {
    console.error('Scanner pairing shop lookup failed:', err);
  }
  
  sweepExpiredPairingCodes();
  
  // Generate 6-digit code
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 60 * 1000; // 60 seconds
  
  pairingCodes.set(code, {
    sessionId,
    shopId,
    shopName,
    expiresAt
  });
  
  res.json({ code, expiresAt });
});

// POST /api/pos/scanner/queue/clear
// Auth: Bearer <sessionToken>
// Empties the session's queued items (the cashier confirmed/cancelled them).
router.post('/queue/clear', async (req, res) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing session token' });
  }
  const token = auth.slice(7);
  const payload = verifyScannerToken(token);
  if (!payload || payload.type !== 'scanner') {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }
  const sessionId = payload.sessionId || payload.checkoutId;
  if (!sessionId) {
    return res.status(401).json({ error: 'Invalid session token' });
  }
  sessionQueues.delete(sessionId);
  res.json({ success: true, cleared: true });
});

module.exports = router;