// Card terminal x old debt: the reader must have collected the bill AND the
// due it clears, or the checkout is refused. Before the fix, only `payable`
// was verified while the tender pool assumed payable + due — so a charge
// started before the due was entered wrote the whole old debt off as paid
// (customerDuePayment.create) without the money arriving.
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client } = require('./helpers');

let srv;
let admin;
const PW = 'correct-horse-battery';
let product;
let customer;
let invoicesBefore;

test.before(async () => {
  // Fake driver (see lib/terminal.js): ids are fake:<STATUS>:<amount>.
  srv = await startServer(0, { TERMINAL_DRIVER: 'fake' });
  admin = client(srv.base);
  const reg = await admin.post('/api/auth/register', { name: 'Owner', email: 't@example.com', password: PW });
  assert.equal(reg.status, 201, JSON.stringify(reg.data));
  const login = await admin.post('/api/auth/login', { email: 't@example.com', password: PW });
  assert.equal(login.status, 200, JSON.stringify(login.data));
  const s = await admin.post('/api/settings', { shopName: 'Terminal Mart', address1: '1 Road', gstEnabled: false });
  assert.equal(s.status, 201, JSON.stringify(s.data));
  const p = await admin.post('/api/products', { barcode: 'TERM-1', name: 'Widget', purchasePrice: 60, sellingPrice: 100, taxRate: 0, stock: 50 });
  assert.equal(p.status, 201, JSON.stringify(p.data));
  product = p.data;
  const c = await admin.post('/api/customers', { name: 'Wanjiku', phone: '0712345678' });
  assert.equal(c.status, 201, JSON.stringify(c.data));
  customer = c.data;

  // Open a 40 due: cash sale of 100 with only 60 tendered.
  const sale = await admin.post('/api/invoices', {
    items: [{ productId: product.id, quantity: 1 }],
    paymentMethod: 'CASH',
    amountPaid: 60,
    customerPhone: '0712345678',
  });
  assert.equal(sale.status, 201, JSON.stringify(sale.data));
  assert.equal(sale.data.dueAmount, 40);
  invoicesBefore = (await admin.get('/api/invoices')).data.length;
});
test.after(() => srv?.stop());

const due = async () => (await admin.get('/api/customers')).data.find((c) => c.id === customer.id).totalDue;
const charge = async (amount) => {
  const r = await admin.post('/api/payments/terminal/charge', { amount, reference: 'POS' });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return r.data.id;
};
const bill = (extra = {}) => ({
  items: [{ productId: product.id, quantity: 1 }],
  paymentMethod: 'CARD',
  customerPhone: '0712345678',
  ...extra,
});

test('a card charge that does not cover bill + due is refused; the due stays open', async () => {
  // The POS charged only the goods (100) — the stale-charge scenario.
  const id = await charge(100);
  const r = await admin.post('/api/invoices', bill({ terminalPaymentId: id, duePaid: 40 }));
  assert.equal(r.status, 402, JSON.stringify(r.data));
  assert.match(r.data.error, /less than the bill and due/);
  assert.equal(await due(), 40, 'no phantom clearance: the customer still owes 40');
  assert.equal((await admin.get('/api/invoices')).data.length, invoicesBefore, 'no invoice was written');
});

test('a card charge covering bill + due clears exactly that and bills once', async () => {
  const id = await charge(140);
  const r = await admin.post('/api/invoices', bill({ terminalPaymentId: id, duePaid: 40 }));
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.paymentMethod, 'CARD');
  assert.equal(r.data.paymentRef, id);
  assert.equal(r.data.previousDuePaid, 40, 'the cleared due is recorded on the bill');
  assert.equal(r.data.dueAmount, 0, 'the goods were paid in full, not put on credit');
  assert.equal(await due(), 0, 'the old debt is really gone — the card collected it');

  // Same terminal payment cannot fund a second bill.
  const again = await admin.post('/api/invoices', bill({ terminalPaymentId: id }));
  assert.equal(again.status, 409);
  assert.match(again.data.error, /already used/);
});

test('a card charge for more than the bill is refused (a card cannot give change)', async () => {
  const id = await charge(150);
  const r = await admin.post('/api/invoices', bill({ terminalPaymentId: id }));
  assert.equal(r.status, 402, JSON.stringify(r.data));
  assert.match(r.data.error, /more than the bill and due/);
  assert.equal((await admin.get('/api/invoices')).data.length, invoicesBefore + 1, 'only the successful bill exists');
});

test('a pending or unknown terminal payment never finalizes a sale', async () => {
  const pending = await admin.post('/api/invoices', bill({ terminalPaymentId: 'fake:PENDING:100' }));
  assert.equal(pending.status, 402);
  assert.match(pending.data.error, /not completed/);
  const unknown = await admin.post('/api/invoices', bill({ terminalPaymentId: 'not-a-real-payment' }));
  assert.equal(unknown.status, 404, 'an id the provider does not know is refused');
  assert.match(unknown.data.error, /Unknown fake payment/);
});
