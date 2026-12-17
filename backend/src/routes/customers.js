const express = require('express');
const { z } = require('zod');
const prisma = require('../lib/prisma');
const { requireAuth, requirePerm } = require('../middleware/auth');
const { makePortalToken } = require('../lib/publicLink');
const { round2 } = require('../lib/pricing');

const { publicBaseUrl, httpError } = require('../lib/http');
const { getSettings } = require('../lib/settings');
const { normalizePhone, isValidKraPin, withCountryPrefix } = require('../lib/region');
const router = express.Router();
router.use(requireAuth);

const customerSchema = z.object({
  name: z.string().trim().min(1).max(160),
  phone: z.string().trim().min(3).max(30),
  email: z.string().trim().max(200).optional().or(z.literal('')),
  gstin: z.string().trim().toUpperCase().regex(/^[0-9A-Z]{15}$/, 'GSTIN must be 15 characters').optional().or(z.literal('')),
  // Kenya: the buyer's KRA PIN, printed on B2B VAT invoices. Structural check
  // only (see region.js) — same philosophy as the GSTIN rule above.
  kraPin: z.string().trim().toUpperCase().max(20).optional().or(z.literal('')),
  creditLimit: z.number().min(0).max(100_000_000).nullable().optional(),
  priceLevel: z.enum(['RETAIL', 'WHOLESALE']).optional(),
});

// Only an admin decides who gets more credit or wholesale prices.
const changesTerms = (data) => data.creditLimit !== undefined || data.priceLevel !== undefined;
const termsRefused = { error: 'Only an admin can set credit limits and price levels', code: 'PERMISSION_DENIED' };

// A Kenyan number is stored once, canonically (2547XXXXXXXX), so the same
// person is one record whether the cashier types 0712 345 678, 712345678 or
// +254712345678. Other regions keep numbers exactly as entered.
async function canonicalPhone(raw) {
  const settings = await getSettings();
  const norm = normalizePhone(settings?.currencyCode, raw);
  // The raw form is kept as a fallback so rows written before this rule (or
  // typed with a stray character) are still found.
  return { phone: norm, candidates: [...new Set([norm, raw].filter(Boolean))] };
}

function kraPinError(data) {
  if (data.kraPin && !isValidKraPin(data.kraPin)) {
    return 'KRA PIN must be 11 characters: a letter, 9 digits and a check letter (e.g. P051234567X)';
  }
  return null;
}

// POST /api/customers/:id/reminder — a WhatsApp message about the balance,
// sent by the shopkeeper from their own WhatsApp.
router.post('/:id/reminder', requirePerm('customers'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid customer id' });
  const [customer, shop] = await Promise.all([prisma.customer.findUnique({ where: { id } }), getSettings()]);
  if (!customer || !shop) return res.status(404).json({ error: 'Customer not found' });
  if (!(customer.totalDue >= 0.01)) return res.status(400).json({ error: 'This customer has no outstanding due' });

  // Build a list of payment methods the shop accepts so the customer
  // knows exactly how to settle. Always include cash; add the others
  // based on what the shop has configured.
  const methods = ['cash'];
  if (shop.mpesaConfigEnc) methods.push('M-Pesa');
  if (shop.upiId) methods.push('UPI');
  if (shop.terminalProvider && shop.terminalProvider !== 'none') methods.push('card');
  if (shop.displayWhatsapp) methods.push(`WhatsApp ${shop.displayWhatsapp}`);

  const methodList = methods.join(', ');
  const sym = shop.currencySymbol || '';
  const amount = `${sym} ${customer.totalDue.toFixed(2)}`;
  const text =
    `Hello ${customer.name}, this is a friendly reminder from ${shop.shopName}.\n\n` +
    `Your outstanding balance is *${amount}*.\n\n` +
    `You can settle via: ${methodList}.\n\n` +
    `Thank you for shopping with us!`;

  const phone = withCountryPrefix(shop, customer.phone.replace(/\D/g, ''));
  await prisma.customer.update({ where: { id }, data: { lastRemindedAt: new Date() } });
  res.json({ text, whatsappUrl: `https://wa.me/${phone}?text=${encodeURIComponent(text)}` });
});

// GET /api/customers/search?q=...&limit=8 — fast POS inline search.
// Returns only the fields needed by the checkout dropdown: id, name, phone,
// totalDue, creditLimit, priceLevel. Avoids the 500-row cap of GET /.
router.get('/search', async (req, res) => {
  const q = (req.query.q || '').toString().trim();
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 8));
  if (q.length < 2) return res.json([]);
  const or = [{ name: { contains: q } }, { phone: { contains: q } }];
  const { candidates } = await canonicalPhone(q);
  const expanded = candidates.find((c) => c !== q);
  if (expanded) or.push({ phone: { contains: expanded } });
  const customers = await prisma.customer.findMany({
    where: { OR: or },
    orderBy: { totalDue: 'desc' }, // customers with debt first — most useful in POS
    take: limit,
    select: { id: true, name: true, phone: true, totalDue: true, creditLimit: true, creditBalance: true, priceLevel: true, loyaltyPoints: true },
  });
  res.json(customers);
});

// GET /api/customers?q=search
router.get('/', async (req, res) => {
  const q = (req.query.q || '').toString().trim();
  let where;
  if (q) {
    const or = [{ name: { contains: q } }, { phone: { contains: q } }];
    // Searching "0712 345 678" must also hit the canonical "254712345678".
    const { candidates } = await canonicalPhone(q);
    const expanded = candidates.find((c) => c !== q);
    if (expanded) or.push({ phone: { contains: expanded } });
    where = { OR: or };
  }
  const customers = await prisma.customer.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 500,
  });
  res.json(customers);
});

// GET /api/customers/top-loyalty?limit=5 — dashboard widget, ranked by
// current loyalty point balance (not lifetime points earned, since redeemed
// points are already subtracted — this reflects what a customer could
// redeem right now).
router.get('/top-loyalty', async (req, res) => {
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 5));
  const customers = await prisma.customer.findMany({
    where: { loyaltyPoints: { gt: 0 } },
    orderBy: { loyaltyPoints: 'desc' },
    take: limit,
  });
  res.json(customers);
});

// GET /api/customers/due-summary — dashboard "Total Due" stat: how much
// udhaar is outstanding across every customer right now, and how many
// customers it's spread across. Summed in SQL rather than pulled client-side
// so this stays correct even past the 500-row cap on GET /customers.
router.get('/due-summary', async (req, res) => {
  const [agg, count] = await Promise.all([
    prisma.customer.aggregate({ where: { totalDue: { gt: 0 } }, _sum: { totalDue: true } }),
    prisma.customer.count({ where: { totalDue: { gt: 0 } } }),
  ]);
  res.json({ totalDue: round2(agg._sum.totalDue || 0), customersWithDue: count });
});

// GET /api/customers/top-due?limit=5 — dashboard widget, customers who owe
// the most right now.
router.get('/top-due', async (req, res) => {
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 5));
  const customers = await prisma.customer.findMany({
    where: { totalDue: { gt: 0 } },
    orderBy: { totalDue: 'desc' },
    take: limit,
  });
  res.json(customers);
});

// GET /api/customers/phone/:phone — POS lookup for loyalty
router.get('/phone/:phone', async (req, res) => {
  const raw = String(req.params.phone);
  const { candidates } = await canonicalPhone(raw);
  const customer = await prisma.customer.findFirst({ where: { phone: { in: candidates } } });
  if (!customer) return res.status(404).json({ error: 'Customer not found' });
  res.json(customer);
});

// GET /api/customers/by-card/:uid — an NFC card/tag tap identifies the customer.
router.get('/by-card/:uid', async (req, res) => {
  const customer = await prisma.customer.findUnique({ where: { cardUid: String(req.params.uid).toUpperCase() } });
  if (!customer) return res.status(404).json({ error: 'No customer linked to that card' });
  res.json(customer);
});

// PUT /api/customers/:id/card — link (or unlink with null) an NFC card UID.
router.put('/:id/card', requirePerm('customers'), async (req, res) => {
  const id = Number(req.params.id);
  const parsed = z.object({ cardUid: z.string().trim().regex(/^[0-9A-Fa-f:\-]{4,40}$/).nullable() }).safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid input' });
  try {
    const uid = parsed.data.cardUid ? parsed.data.cardUid.toUpperCase().replace(/[:\-]/g, '') : null;
    res.json(await prisma.customer.update({ where: { id }, data: { cardUid: uid } }));
  } catch (e) {
    res.status(e.code === 'P2002' ? 409 : 404).json({ error: e.code === 'P2002' ? 'That card is linked to another customer' : 'Customer not found' });
  }
});

// GET /api/customers/:id/portal-link — the customer's personal loyalty page.
router.get('/:id/portal-link', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid id' });
  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) return res.status(404).json({ error: 'Customer not found' });
  const shop = await getSettings();
  const origin = publicBaseUrl(req);
  const url = `${origin.replace(/\/$/, '')}/me/${makePortalToken(id)}`;
  res.json({ url, whatsappUrl: `https://wa.me/${withCountryPrefix(shop, customer.phone.replace(/\D/g, ''))}?text=${encodeURIComponent(`Your loyalty & receipts page: ${url}`)}` });
});

router.post('/', requirePerm('customers'), async (req, res) => {
  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
  }
  if (changesTerms(parsed.data) && req.user.role !== 'admin') return res.status(403).json(termsRefused);
  const pinErr = kraPinError(parsed.data);
  if (pinErr) return res.status(400).json({ error: pinErr });

  const { phone, candidates } = await canonicalPhone(parsed.data.phone);
  const existing = await prisma.customer.findFirst({ where: { phone: { in: candidates } } });
  if (existing) return res.status(409).json({ error: 'A customer with that phone already exists', customer: existing });

  const customer = await prisma.customer.create({ data: { ...parsed.data, phone } });
  res.status(201).json(customer);
});

const settleDueSchema = z.object({
  amount: z.number().positive(),
  note: z.string().trim().max(200).optional().or(z.literal('')),
});

// POST /api/customers/:id/settle-due — record a payment against a
// customer's running due balance ("udhaar"). Kept as its own audit trail
// (CustomerDuePayment) rather than just decrementing a number with no
// history. Amount is capped at the current balance — can't "overpay" a due
// into a negative number by mistake.
router.post('/:id/settle-due', requirePerm('customers'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid customer id' });
  const parsed = settleDueSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
  }

  try {
    const customer = await prisma.$transaction(async (tx) => {
      const existing = await tx.customer.findUnique({ where: { id } });
      if (!existing) throw httpError('Customer not found', 404);

      const amount = Math.min(parsed.data.amount, existing.totalDue);
      if (amount <= 0) throw httpError('This customer has no outstanding due', 400);

      await tx.customerDuePayment.create({
        data: { customerId: id, amount, note: parsed.data.note || null },
      });
      // Compute + round in JS rather than a DB-side float `decrement`, so a
      // fully-settled due lands on exactly 0 and can never leave sub-paise
      // residue that keeps displaying as an uncleared balance.
      const newTotalDue = round2(existing.totalDue - amount);
      return tx.customer.update({ where: { id }, data: { totalDue: newTotalDue } });
    });
    res.json(customer);
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: err.message || 'Could not record payment' });
  }
});

// GET /api/customers/:id/due-payments — settlement history for a customer
router.get('/:id/due-payments', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid customer id' });
  const payments = await prisma.customerDuePayment.findMany({
    where: { customerId: id },
    orderBy: { createdAt: 'desc' },
  });
  res.json(payments);
});

router.put('/:id', requirePerm('customers'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid customer id' });
  const parsed = customerSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
  }
  if (changesTerms(parsed.data) && req.user.role !== 'admin') return res.status(403).json(termsRefused);
  const pinErr = kraPinError(parsed.data);
  if (pinErr) return res.status(400).json({ error: pinErr });
  const data = { ...parsed.data };
  if (data.phone) data.phone = (await canonicalPhone(data.phone)).phone;
  try {
    const customer = await prisma.customer.update({ where: { id }, data });
    res.json(customer);
  } catch {
    res.status(404).json({ error: 'Customer not found' });
  }
});

module.exports = router;
