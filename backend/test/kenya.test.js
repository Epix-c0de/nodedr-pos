// Kenya (KES) localisation end-to-end: the shop defaults to shillings, the
// till charges VAT by class, Kenyan phone formats land on one customer, and
// India-only surfaces (UPI, GSTR-1) are refused server-side.
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client } = require('./helpers');

let srv;
let admin;
const PW = 'correct-horse-battery';

test.before(async () => {
  srv = await startServer(4179);
  admin = client(srv.base);
  const reg = await admin.post('/api/auth/register', { name: 'Owner', email: 'k@example.com', password: PW });
  assert.equal(reg.status, 201, JSON.stringify(reg.data));
  const login = await admin.post('/api/auth/login', { email: 'k@example.com', password: PW });
  assert.equal(login.status, 200, JSON.stringify(login.data));
  // No currencyCode on purpose: a fresh shop must come up Kenyan.
  const s = await admin.post('/api/settings', { shopName: 'Nairobi Mini Mart', address1: '1 Kenyatta Ave', gstEnabled: true, kraPin: 'P051234567X' });
  assert.equal(s.status, 201, JSON.stringify(s.data));
});
test.after(() => srv?.stop());

test('a new shop defaults to KES / KSh', async () => {
  const s = (await admin.get('/api/settings')).data;
  assert.equal(s.currencyCode, 'KES');
  assert.equal(s.currencySymbol, 'KSh');
  assert.equal(s.kraPin, 'P051234567X');
});

test('the KRA PIN is validated structurally: 11 characters, letter + 9 digits + check letter', async () => {
  const bad = await admin.put('/api/settings', { kraPin: 'NOT-A-PIN', confirmPassword: PW });
  assert.equal(bad.status, 400, JSON.stringify(bad.data));
  assert.match(bad.data.error, /KRA PIN/);
  const short = await admin.put('/api/settings', { kraPin: 'P05123456', confirmPassword: PW });
  assert.equal(short.status, 400);
  const ok = await admin.put('/api/settings', { kraPin: 'P051234567X', confirmPassword: PW });
  assert.equal(ok.status, 200, JSON.stringify(ok.data));
});

test('UPI is refused for a Kenyan shop: no QR link, no payment method', async () => {
  const qr = await admin.get('/api/payments/upi?amount=100');
  assert.equal(qr.status, 409);
  assert.match(qr.data.error, /not available/i);

  const p = await admin.post('/api/products', { barcode: 'KE-UPI', name: 'Sukuma Wiki', purchasePrice: 10, sellingPrice: 20, taxRate: 0, stock: 5 });
  assert.equal(p.status, 201, JSON.stringify(p.data));
  const sale = await admin.post('/api/invoices', { items: [{ productId: p.data.id, quantity: 1 }], paymentMethod: 'UPI' });
  assert.equal(sale.status, 400);
  assert.match(sale.data.error, /not available/i);
});

test('GSTR-1 is India-only; the tax summary export carries the VAT class', async () => {
  const g = await admin.get('/api/reports/gstr1?month=2026-12');
  assert.equal(g.status, 403);
  assert.match(g.data.error, /India/);

  const d = new Date();
  const fmt = (x) => x.toISOString().slice(0, 10);
  const csv = await admin.get(`/api/reports/tax-summary.csv?from=${fmt(new Date(d.getTime() - 86400000))}&to=${fmt(new Date(d.getTime() + 86400000))}`);
  assert.equal(csv.status, 200);
  assert.match(csv.data.toString().split('\r\n')[0], /^Tax rate %,VAT class,/);
});

test('VAT classes drive the tax charged; every Kenyan phone format is one customer', async () => {
  // STANDARD: the stored 16% applies. ZERO_RATED: stored 16% must be ignored.
  const std = await admin.post('/api/products', { barcode: 'KE-STD', name: 'Bread', purchasePrice: 80, sellingPrice: 100, taxRate: 16, stock: 10 });
  assert.equal(std.status, 201, JSON.stringify(std.data));
  assert.equal(std.data.taxClass, 'STANDARD');
  const zero = await admin.post('/api/products', { barcode: 'KE-ZERO', name: 'Maize flour 2kg', purchasePrice: 40, sellingPrice: 50, taxRate: 16, taxClass: 'ZERO_RATED', stock: 10 });
  assert.equal(zero.status, 201, JSON.stringify(zero.data));
  assert.equal(zero.data.taxClass, 'ZERO_RATED');

  const badPin = await admin.post('/api/invoices', {
    items: [{ productId: std.data.id, quantity: 1 }],
    paymentMethod: 'CASH',
    amountPaid: 100,
    customerKraPin: 'ABC',
  });
  // Rejected by the checkout schema (400); the wording lives in the zod
  // details either way, so match against the whole payload.
  assert.equal(badPin.status, 400, 'a malformed buyer PIN is rejected');
  assert.match(JSON.stringify(badPin.data), /KRA PIN/);

  // Typed the way a cashier hears it: local format, spaces and all.
  const sale = await admin.post('/api/invoices', {
    items: [
      { productId: std.data.id, quantity: 1 },
      { productId: zero.data.id, quantity: 1 },
    ],
    paymentMethod: 'CASH',
    amountPaid: 150,
    customerName: 'Wanjiku',
    customerPhone: '0712 345 678',
    customerKraPin: 'P051234567X',
  });
  assert.equal(sale.status, 201, JSON.stringify(sale.data));

  // 16% backed out of the inclusive 100 only — the zero-rated 50 contributes
  // nothing: 100 - 100/1.16 = 13.7931… → 13.79.
  assert.equal(sale.data.taxAmount, 13.79);
  assert.equal(sale.data.totalAmount, 150);
  assert.equal(sale.data.customerPhone, '254712345678', 'stored in the canonical 12-digit form');
  assert.equal(sale.data.customerKraPin, 'P051234567X');
  const zeroLine = sale.data.items.find((i) => i.productId === zero.data.id);
  assert.equal(zeroLine.taxRate, 0, 'the class wins over the stored rate');

  // The same person again, in international format: still one record.
  const again = await admin.post('/api/invoices', {
    items: [{ productId: std.data.id, quantity: 1 }],
    paymentMethod: 'CASH',
    amountPaid: 100,
    customerPhone: '+254712345678',
  });
  assert.equal(again.status, 201, JSON.stringify(again.data));
  const customers = (await admin.get('/api/customers')).data;
  assert.equal(customers.length, 1, '0712 345 678 and +254712345678 are the same customer');
  assert.equal(customers[0].phone, '254712345678');

  // Lookup by any spelling reaches that record.
  const byLocal = await admin.get('/api/customers/phone/0712345678');
  assert.equal(byLocal.status, 200);
  assert.equal(byLocal.data.id, customers[0].id);
  const byIntl = await admin.get('/api/customers/phone/254712345678');
  assert.equal(byIntl.status, 200);
  assert.equal(byIntl.data.id, customers[0].id);
});
