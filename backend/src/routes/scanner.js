const crypto = require('crypto');
const express = require('express');
const router = express.Router();

// In-memory pairing codes with 60s TTL (replace with Redis in production)
const pairingCodes = new Map(); // code -> { checkoutId, shopId, expiresAt }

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
  
  const sessionToken = issueScannerToken({
    checkoutId: entry.checkoutId,
    shopId: entry.shopId,
    type: 'scanner'
  });
  
  res.json({
    sessionToken,
    checkoutId: entry.checkoutId,
    shopName: entry.shopName
  });
});

// POST /api/pos/scanner/scan
// Auth: Bearer <sessionToken>
// Body: { barcode: "1234567890123", format: "EAN_13" }
// Returns: { success: true, line: { id, name, qty, price, total } }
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
  
  const { barcode, format } = req.body || {};
  if (!barcode) {
    return res.status(400).json({ error: 'Barcode required' });
  }
  
  try {
    // Find product by barcode
    const product = await req.prisma.product.findUnique({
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
        barcode: true
      }
    });
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found', barcode });
    }
    
    // Calculate effective price
    let price = product.sellingPrice;
    if (product.discountType === 'percent') {
      price = price * (1 - (product.discountValue || 0) / 100);
    } else if (product.discountType === 'amount') {
      price = Math.max(0, price - (product.discountValue || 0));
    }
    price = Math.round(price * 100) / 100;
    
    // Check if there's an active checkout for this shop
    // The checkoutId in token should match the active session
    // For now, we'll find the most recent open checkout for this shop
    // In production, you'd store checkoutId in the pairing code
    
    res.json({
      success: true,
      product: {
        id: product.id,
        name: product.name,
        barcode: product.barcode,
        price,
        unit: product.unit,
        trackSerial: product.trackSerial,
        taxRate: product.taxRate,
        taxClass: product.taxClass,
        was: product.sellingPrice
      }
    });
  } catch (err) {
    console.error('Scanner scan error:', err);
    res.status(500).json({ error: 'Scan failed' });
  }
});

// GET /api/pos/scanner/status
// Auth: Bearer <sessionToken>
// Returns: { checkoutId, shopName, status }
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
  
  res.json({
    checkoutId: payload.checkoutId,
    shopId: payload.shopId,
    status: 'active'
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
  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId required' });
  }
  
  // Generate 6-digit code
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 60 * 1000; // 60 seconds
  
  pairingCodes.set(code, {
    sessionId,
    shopId: req.shop?.id,
    shopName: req.shop?.shopName || 'Shop',
    expiresAt
  });
  
  res.json({ code, expiresAt });
});

module.exports = router;