// Backups, credit limits, wholesale prices, break bulk, expiry and expenses.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const Database = require('better-sqlite3');
const { startServer, client } = require('./helpers');

const PW = 'correct-horse-battery';
const backups = fs.mkdtempSync(path.join(os.tmpdir(), 'nodedr-bk-'));
let srv, admin, cashier;

test.before(async () => {
  srv = await startServer(4190, { BACKUP_DIR: backups });
  admin = client(srv.base);
  await admin.post('/api/auth/register', { name: 'Owner', email: 'o@example.com', password: PW });
  await admin.post('/api/auth/login', { email: 'o@example.com', password: PW });
  const s = await admin.post('/api/settings', { shopName: 'Duka', address1: 'Nairobi', currencyCode: 'KES' });
  assert.equal(s.status, 201, JSON.stringify(s.data));
});
test.after(() => {
  srv?.stop();
  fs.rmSync(backups, { recursive: true, force: true });
});

let n = 0;
async function product(extra = {}) {
  n++;
  const r = await admin.post('/api/products', { barcode: `B${n}`, name: `Item ${n}`, purchasePrice: 50, sellingPrice: 100, stock: 100, ...extra });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return r.data;
}
const stockOf = async (id) => (await admin.get('/api/products')).data.find((p) => p.id === id).stock;
const sell = (items, extra = {}) => admin.post('/api/invoices', { items, paymentMethod: 'CASH', amountPaid: 1_000_000, ...extra });
const today = () => {
  const d = new Date();
  const p = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

test('wholesale price: by quantity, or for wholesale customers', async () => {
  const p = await product({ wholesalePrice: 80, wholesaleMinQty: 10 });
  assert.equal((await sell([{ productId: p.id, quantity: 9 }])).data.totalAmount, 900);
  assert.equal((await sell([{ productId: p.id, quantity: 10 }])).data.totalAmount, 800);
  assert.equal((await sell([{ productId: p.id, quantity: 6 }, { productId: p.id, quantity: 4 }])).data.totalAmount, 800, 'lines of one product count together');
  const c = await admin.post('/api/customers', { name: 'Trader', phone: '0712000001', priceLevel: 'WHOLESALE' });
  assert.equal(c.status, 201, JSON.stringify(c.data));
  assert.equal((await sell([{ productId: p.id, quantity: 1 }], { customerPhone: '0712000001' })).data.totalAmount, 80);
});

test('credit limit: the debt may not pass it; only an admin changes it', async () => {
  const p = await product();
  assert.equal((await admin.put('/api/settings', { defaultCreditLimit: 150, confirmPassword: PW })).status, 200);
  const c = (await admin.post('/api/customers', { name: 'Njeri', phone: '0712000002' })).data;
  const onCredit = () => sell([{ productId: p.id, quantity: 1 }], { customerPhone: '0712000002', amountPaid: 0 });
  assert.equal((await onCredit()).status, 201);
  const before = await stockOf(p.id);
  const over = await onCredit();
  assert.equal(over.status, 409);
  assert.match(over.data.error, /Credit limit/);
  assert.equal(await stockOf(p.id), before, 'a refused bill moves no stock');
  assert.equal((await admin.put(`/api/customers/${c.id}`, { creditLimit: 500 })).status, 200);
  assert.equal((await onCredit()).status, 201, 'own limit overrides the shop limit');
  // Paying in full is never blocked by the limit.
  await admin.put(`/api/customers/${c.id}`, { creditLimit: 0 });
  assert.equal((await sell([{ productId: p.id, quantity: 1 }], { customerPhone: '0712000002', amountPaid: 100 })).status, 201);

  const r = await admin.post(`/api/customers/${c.id}/reminder`, {});
  assert.equal(r.status, 200);
  assert.match(r.data.whatsappUrl, /^https:\/\/wa\.me\/254712000002\?text=/);
  assert.match(r.data.text, /KSh 200\.00/);

  const staff = await admin.post('/api/auth/users', { name: 'Till', email: 't@example.com', password: PW, role: 'cashier', permissions: ['customers'], confirmPassword: PW });
  assert.equal(staff.status, 201, JSON.stringify(staff.data));
  cashier = client(srv.base);
  await cashier.post('/api/auth/login', { email: 't@example.com', password: PW });
  assert.equal((await cashier.put(`/api/customers/${c.id}`, { creditLimit: 9999 })).status, 403);
  assert.equal((await cashier.put(`/api/customers/${c.id}`, { priceLevel: 'WHOLESALE' })).status, 403);
  assert.equal((await cashier.put(`/api/customers/${c.id}`, { name: 'Njeri W' })).status, 200);
  assert.equal((await cashier.get('/api/backup')).status, 403);
  assert.equal((await cashier.get('/api/expenses')).status, 403);
  await admin.put('/api/settings', { defaultCreditLimit: null, confirmPassword: PW });
});

test('expiry: earliest sells first; write-off removes stock and books the loss', async () => {
  const p = await product({ stock: 0 });
  const add = (expiryDate, quantity, addStock = true) => admin.post('/api/stock/batches', { productId: p.id, expiryDate, quantity, addStock });
  assert.equal((await add('2000-01-01', 5)).status, 201);
  assert.equal((await add('2999-01-01', 5)).status, 201);
  assert.equal(await stockOf(p.id), 10);
  assert.equal((await add('2999-02-01', 1, false)).status, 409, 'cannot date stock that already has a date');
  await sell([{ productId: p.id, quantity: 3 }]);
  const mine = async () => (await admin.get('/api/stock/expiry?days=3650')).data.filter((b) => b.productId === p.id);
  let rows = await mine();
  assert.deepEqual(rows.map((b) => [b.expiryDate, b.remaining, b.expired]), [['2000-01-01', 2, true]]);
  assert.equal((await admin.post(`/api/stock/batches/${rows[0].batchId}/write-off`, {})).status, 200);
  assert.equal(await stockOf(p.id), 5);
  assert.equal((await mine()).length, 0);
  const got = await admin.get('/api/expenses');
  assert.equal(got.status, 200, JSON.stringify(got.data) + srv.log().slice(-1500));
  const loss = got.data.expenses.find((e) => e.category === 'Stock written off');
  assert.equal(loss.amount, 100);
  assert.equal(loss.paidBy, 'STOCK');
});

test('break bulk: stock, cost and expiry date move to the small unit', async () => {
  const sack = await product({ stock: 0, purchasePrice: 5000, sellingPrice: 6000, unit: 'BAG' });
  await admin.post('/api/stock/batches', { productId: sack.id, expiryDate: '2999-05-05', quantity: 2, addStock: true });
  const kilo = await product({ stock: 0, purchasePrice: 0, sellingPrice: 130, unit: 'KGS', bulkParentId: sack.id, unitsPerParent: 50 });
  assert.equal((await admin.put(`/api/products/${sack.id}`, { bulkParentId: kilo.id, unitsPerParent: 2 })).status, 400, 'no loops');
  assert.equal((await admin.post('/api/stock/convert', { childId: kilo.id, packs: 3 })).status, 409);
  const r = await admin.post('/api/stock/convert', { childId: kilo.id, packs: 1 });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.deepEqual(r.data, { units: 50, parentStock: 1, childStock: 50 });
  const rows = (await admin.get('/api/stock/expiry?days=3650')).data;
  assert.equal(rows.find((b) => b.productId === kilo.id), undefined, 'far-off dates are outside ten years');
  const db = new Database(srv.dbPath, { readonly: true });
  assert.deepEqual(db.prepare('SELECT productId, quantity FROM Batch WHERE expiryDate = ? ORDER BY productId').all('2999-05-05'), [{ productId: sack.id, quantity: 1 }, { productId: kilo.id, quantity: 50 }]);
  assert.equal(db.prepare('SELECT purchasePrice FROM Product WHERE id = ?').get(kilo.id).purchasePrice, 100);
  db.close();
});

test('daily profit: gross profit less expenses, returns undone', async () => {
  const before = (await admin.get('/api/expenses')).data.daily[0];
  assert.equal(before.date, today());
  const p = await product();
  const sale = (await sell([{ productId: p.id, quantity: 2 }])).data;
  assert.equal((await admin.post('/api/expenses', { category: 'Rent', amount: 30 })).status, 201);
  let now = (await admin.get('/api/expenses')).data.daily[0];
  assert.equal(now.grossProfit - before.grossProfit, 100);
  assert.equal(now.netProfit - before.netProfit, 70);
  const line = (await admin.get(`/api/invoices/${sale.id}`)).data.items[0].id;
  const back = await admin.post('/api/returns', { invoiceId: sale.id, items: [{ invoiceItemId: line, quantity: 1 }], confirmPassword: PW });
  assert.equal(back.status, 201, JSON.stringify(back.data));
  now = (await admin.get('/api/expenses')).data.daily[0];
  assert.equal(now.grossProfit - before.grossProfit, 50);
});

test('backup: made on demand, pruned, downloadable with a password, and restorable', async () => {
  assert.equal((await admin.put('/api/backup', { enabled: true, keep: 2 })).status, 200);
  for (let i = 0; i < 3; i++) assert.equal((await admin.post('/api/backup/run', {})).status, 201);
  const status = (await admin.get('/api/backup')).data;
  assert.equal(status.files.length, 2);
  assert.ok(status.lastAt);
  assert.deepEqual(fs.readdirSync(backups).filter((f) => f.startsWith('.')), [], 'no temporary files left');

  const name = status.files[0].name;
  assert.equal((await admin.post('/api/backup/download', { name })).status, 401);
  assert.equal((await admin.post('/api/backup/download', { name: '../x', confirmPassword: PW })).status, 404);
  const file = await admin.post('/api/backup/download', { name, confirmPassword: PW });
  assert.equal(file.status, 200);
  assert.deepEqual([...file.data.subarray(0, 2)], [0x1f, 0x8b]);

  const target = path.join(backups, 'restored', 'pos.db');
  execFileSync(process.execPath, ['scripts/restore.js', path.join(backups, name)], { cwd: path.join(__dirname, '..'), env: { ...process.env, DATABASE_URL: `file:${target}` }, stdio: 'pipe' });
  const count = (file) => {
    const db = new Database(file, { readonly: true });
    const c = db.prepare('SELECT COUNT(*) AS c FROM Invoice').get().c;
    db.close();
    return c;
  };
  assert.ok(count(target) > 0);
  assert.equal(count(target), count(srv.dbPath));
});
