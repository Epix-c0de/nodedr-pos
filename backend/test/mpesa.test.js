// M-Pesa STK push end-to-end against a local fake Daraja (the real sandbox
// needs internet + credentials; these script the contract our side holds to):
// only Safaricom's callback marks a payment PAID, it must carry the exact
// amount, a payment bills exactly once, prompts nobody answers expire, and
// nothing about M-Pesa exists outside a KES shop.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { startServer, client } = require('./helpers');

const PW = 'correct-horse-battery';
const SHORTCODE = '174379';
const PASSKEY = 'bfb279f9aa9bdbcf158e97dd71a467cd';
const CALLBACK = 'https://shop.example.com/api/payments/mpesa/callback';

let srv;
let admin;
let fake;
let fakeBase;
let product;
let customer;
// What the fake Daraja saw, for request-shape assertions.
const seen = { auth: null, stk: [] };

function startFakeDaraja() {
  return new Promise((resolve) => {
    const s = http.createServer((req, res) => {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        res.setHeader('content-type', 'application/json');
        if (req.url.startsWith('/oauth/v1/generate')) {
          seen.auth = req.headers.authorization;
          return res.end(JSON.stringify({ access_token: 'fake-token', expires_in: 3599 }));
        }
        if (req.url === '/mpesa/stkpush/v1/processrequest') {
          const payload = JSON.parse(body);
          seen.stk.push({ headers: req.headers, payload });
          const n = seen.stk.length;
          // A phone ending 0000 simulates Daraja refusing the push outright.
          if (String(payload.PhoneNumber).endsWith('0000')) {
            return res.end(JSON.stringify({ ResponseCode: '1032', ResponseDescription: 'Request cancelled by user' }));
          }
          return res.end(
            JSON.stringify({
              MerchantRequestID: `m-${n}`,
              CheckoutRequestID: `ws_CO_TEST_${n}`,
              ResponseCode: '0',
              ResponseDescription: 'Success. Request accepted for processing',
              CustomerMessage: 'Enter M-Pesa PIN on your phone to confirm',
            })
          );
        }
        res.statusCode = 404;
        res.end('{}');
      });
    });
    s.listen(0, '127.0.0.1', () => resolve(s));
  });
}

const initiate = (amount, phone = '0712345678') => admin.post('/api/payments/mpesa/initiate', { amount, phone });

// Drive a result callback exactly as Safaricom would — deliberately
// anonymous: this route must work without a session.
async function callback(checkoutRequestId, { resultCode = 0, amount, receipt = 'SGH12ABCD3E' } = {}) {
  return client(srv.base).post('/api/payments/mpesa/callback', {
    Body: {
      stkCallback: {
        MerchantRequestID: 'm-x',
        CheckoutRequestID: checkoutRequestId,
        ResultCode: resultCode,
        ResultDesc: resultCode === 0 ? 'The service request is processed successfully.' : 'Request cancelled by user',
        ...(resultCode === 0
          ? { CallbackMetadata: { Item: [{ Name: 'Amount', Value: amount }, { Name: 'MpesaReceiptNumber', Value: receipt }, { Name: 'PhoneNumber', Value: '254712345678' }] } }
          : {}),
      },
    },
  });
}

const statusOf = (id) => admin.get(`/api/payments/mpesa/status/${id}`);
const lastPush = () => seen.stk[seen.stk.length - 1];

// The checkout payload for an M-Pesa bill: one 100 KSh line, optionally
// clearing the customer's old due.
const mpesaBill = (paymentId, extra = {}) => ({
  items: [{ productId: product.id, quantity: 1 }],
  paymentMethod: 'MPESA',
  customerPhone: '0712345678',
  mpesaPaymentId: paymentId,
  ...extra,
});

test.before(async () => {
  fake = await startFakeDaraja();
  fakeBase = `http://127.0.0.1:${fake.address().port}`;
  srv = await startServer(0, { MPESA_BASE_URL: fakeBase });
  admin = client(srv.base);
  const reg = await admin.post('/api/auth/register', { name: 'Owner', email: 'm@example.com', password: PW });
  assert.equal(reg.status, 201, JSON.stringify(reg.data));
  const login = await admin.post('/api/auth/login', { email: 'm@example.com', password: PW });
  assert.equal(login.status, 200, JSON.stringify(login.data));
  const s = await admin.post('/api/settings', { shopName: 'Nakuru Grocers', address1: '1 Main Rd', gstEnabled: true, kraPin: 'P051234567X' });
  assert.equal(s.status, 201, JSON.stringify(s.data));
  assert.equal(s.data.currencyCode, 'KES', 'a fresh shop comes up Kenyan');
  const p = await admin.post('/api/products', { barcode: 'MP-1', name: 'Unga 2kg', purchasePrice: 80, sellingPrice: 100, taxRate: 0, stock: 50 });
  assert.equal(p.status, 201, JSON.stringify(p.data));
  product = p.data;
  const c = await admin.post('/api/customers', { name: 'Wanjiku', phone: '0712345678' });
  assert.equal(c.status, 201, JSON.stringify(c.data));
  customer = c.data;
});
test.after(async () => {
  await srv?.stop();
  await new Promise((r) => fake.close(r));
});

test('config: saved with the admin password, secrets never echoed back', async () => {
  const anonGet = await client(srv.base).get('/api/payments/mpesa-config');
  assert.equal(anonGet.status, 401, 'anonymous cannot read payment config');

  const noPw = await admin.put('/api/payments/mpesa-config', { consumerKey: 'ck', consumerSecret: 'cs' });
  assert.equal(noPw.status, 401, 'changing payment credentials needs the password re-entered');

  const save = await admin.put('/api/payments/mpesa-config', {
    consumerKey: 'test-consumer-key',
    consumerSecret: 'test-consumer-secret',
    shortcode: SHORTCODE,
    passkey: PASSKEY,
    sandbox: true,
    transactionType: 'paybill',
    callbackUrl: CALLBACK,
    confirmPassword: PW,
  });
  assert.equal(save.status, 200, JSON.stringify(save.data));

  const got = await admin.get('/api/payments/mpesa-config');
  assert.equal(got.status, 200);
  assert.equal(got.data.configured, true);
  assert.equal(got.data.shortcode, SHORTCODE);
  assert.equal(got.data.sandbox, true);
  assert.equal(got.data.callbackUrl, CALLBACK);
  for (const secret of ['consumerKey', 'consumerSecret', 'passkey']) {
    assert.equal(got.data[secret], undefined, `${secret} must never come back from the API`);
  }

  const bad = await admin.put('/api/payments/mpesa-config', { shortcode: 'not-digits', confirmPassword: PW });
  assert.equal(bad.status, 400, 'a malformed shortcode is rejected');

  // A partial save must not wipe the stored credentials.
  await admin.put('/api/payments/mpesa-config', { sandbox: false, confirmPassword: PW });
  await admin.put('/api/payments/mpesa-config', { sandbox: true, confirmPassword: PW });
  assert.equal((await admin.get('/api/payments/mpesa-config')).data.configured, true, 'credentials survived a partial save');
});

test('M-Pesa does not exist outside a KES shop', async () => {
  const switched = await admin.put('/api/settings', { currencyCode: 'INR', confirmPassword: PW });
  assert.equal(switched.status, 200, JSON.stringify(switched.data));

  const refused = await initiate(100);
  assert.equal(refused.status, 409, JSON.stringify(refused.data));
  assert.match(refused.data.error, /not available for this shop/);

  const back = await admin.put('/api/settings', { currencyCode: 'KES', confirmPassword: PW });
  assert.equal(back.status, 200, JSON.stringify(back.data));
});

test('initiate: Daraja request shape, whole-shilling rounding, Kenyan phone', async () => {
  const r = await initiate(140.5);
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.amount, 141, 'the prompt rounds UP — never under-collects');
  assert.equal(r.data.phone, '254712345678', 'canonical 254 form is what Daraja gets');
  assert.equal(r.data.customerMessage, 'Enter M-Pesa PIN on your phone to confirm');

  // OAuth used Basic auth with the consumer key/secret.
  assert.match(String(seen.auth), /^Basic /, 'token fetched with Basic auth');

  const { headers, payload } = lastPush();
  assert.match(headers.authorization, /^Bearer fake-token$/, 'stk push uses the OAuth token');
  assert.equal(payload.BusinessShortCode, SHORTCODE);
  assert.equal(payload.Amount, 141, 'Daraja received the rounded amount');
  assert.equal(payload.PartyA, '254712345678');
  assert.equal(payload.PhoneNumber, '254712345678');
  assert.equal(payload.PartyB, SHORTCODE);
  assert.equal(payload.TransactionType, 'CustomerPayBillOnline');
  assert.equal(payload.CallBackURL, CALLBACK, 'the stored https callback is used verbatim');
  assert.ok(payload.AccountReference.length <= 12, 'AccountReference is capped at 12 chars');
  assert.ok(payload.TransactionDesc.length <= 13, 'TransactionDesc is capped at 13 chars');
  // Password = base64(shortcode + passkey + Timestamp), Timestamp matches.
  assert.match(payload.Timestamp, /^\d{14}$/);
  const expected = Buffer.from(`${SHORTCODE}${PASSKEY}${payload.Timestamp}`).toString('base64');
  assert.equal(payload.Password, expected, 'password folds shortcode + passkey + timestamp');

  const badPhone = await initiate(100, '12345');
  assert.equal(badPhone.status, 400, 'a non-Kenyan number is refused');
  const badAmount = await initiate(0);
  assert.equal(badAmount.status, 400, 'a non-positive amount is refused');

  // Daraja itself refusing the push is a 502, not a saved payment.
  const refused = await initiate(100, '0700000000');
  assert.equal(refused.status, 502, JSON.stringify(refused.data));
  assert.match(refused.data.error, /cancelled by user/);
});

test('callback: an unknown checkout id is acknowledged and dropped', async () => {
  const r = await callback('ws_CO_NEVER_ISSUED', { amount: 100 });
  assert.equal(r.status, 200, 'Daraja always gets 200 so it stops retrying');
  assert.equal(r.data.ResultCode, 1, 'but we did not accept it');
});

test('wrong amount: the payment fails and can never bill', async () => {
  const init = await initiate(140); // prompt asks 140
  assert.equal(init.status, 201, JSON.stringify(init.data));
  const payId = init.data.id;

  const before = await statusOf(payId);
  assert.equal(before.data.status, 'PENDING', 'nobody has answered the phone yet');

  const bad = await callback('ws_CO_TEST_' + seen.stk.length, { amount: 100, receipt: 'SGHFORGED1' });
  assert.equal(bad.status, 200);

  const after = await statusOf(payId);
  assert.equal(after.data.status, 'FAILED', 'a mismatched amount is never PAID');
  assert.match(after.data.resultDesc, /Amount mismatch/);

  const bill = await admin.post('/api/invoices', mpesaBill(payId));
  assert.equal(bill.status, 402, JSON.stringify(bill.data));
  assert.match(bill.data.error, /not completed/);
});

test('a prompt nobody answers expires and stays unbillable', async () => {
  const init = await initiate(100);
  assert.equal(init.status, 201, JSON.stringify(init.data));
  const bill = await admin.post('/api/invoices', mpesaBill(init.data.id));
  assert.equal(bill.status, 402, 'a PENDING prompt is not money yet');
  assert.match(bill.data.error, /PENDING/);
});

test('the callback marks it PAID once; a replay changes nothing', async () => {
  const init = await initiate(100);
  assert.equal(init.status, 201, JSON.stringify(init.data));
  const payId = init.data.id;
  const checkoutRequestId = 'ws_CO_TEST_' + seen.stk.length;

  const cb = await callback(checkoutRequestId, { amount: 100, receipt: 'SGH12ABCD3E' });
  assert.equal(cb.status, 200);
  assert.equal(cb.data.ResultCode, 0);

  const paid = await statusOf(payId);
  assert.equal(paid.data.status, 'PAID');
  assert.equal(paid.data.receipt, 'SGH12ABCD3E');

  // Replay: same payload again — still one PAID payment, receipt intact.
  const replay = await callback(checkoutRequestId, { amount: 100, receipt: 'SGH12ABCD3E' });
  assert.equal(replay.status, 200);
  const still = await statusOf(payId);
  assert.equal(still.data.status, 'PAID', 'replay did not flip or duplicate anything');
  assert.equal(still.data.receipt, 'SGH12ABCD3E');
});

test('checkout: a PAID prompt bills once, clears the old due, and is single-use', async () => {
  // Open a 40 due: cash sale of 100 with only 60 tendered.
  const openDue = await admin.post('/api/invoices', {
    items: [{ productId: product.id, quantity: 1 }],
    paymentMethod: 'CASH',
    amountPaid: 60,
    customerPhone: '0712345678',
  });
  assert.equal(openDue.status, 201, JSON.stringify(openDue.data));
  assert.equal(openDue.data.dueAmount, 40);

  // Customer pays bill + old due (140) by M-Pesa.
  const init = await initiate(140);
  assert.equal(init.status, 201, JSON.stringify(init.data));
  const payId = init.data.id;
  const checkoutRequestId = 'ws_CO_TEST_' + seen.stk.length;
  await callback(checkoutRequestId, { amount: 140, receipt: 'SGHPAID42' });
  assert.equal((await statusOf(payId)).data.status, 'PAID');

  const bill = await admin.post('/api/invoices', mpesaBill(payId, { duePaid: 40 }));
  assert.equal(bill.status, 201, JSON.stringify(bill.data));
  assert.equal(bill.data.paymentMethod, 'MPESA');
  assert.equal(bill.data.paymentRef, checkoutRequestId, 'the receipt can be traced to Daraja');
  assert.equal(bill.data.previousDuePaid, 40, 'the cleared due is on the bill');
  assert.equal(bill.data.dueAmount, 0, 'goods were paid in full');
  const customers = (await admin.get('/api/customers')).data;
  assert.equal(customers.find((c) => c.id === customer.id).totalDue, 0, 'the old debt is really gone');

  // Single use: the same payment cannot fund a second bill.
  const again = await admin.post('/api/invoices', mpesaBill(payId));
  assert.equal(again.status, 409, JSON.stringify(again.data));
  assert.match(again.data.error, /already used/);

  // Method and id must agree: MPESA demands an id, others may not send one.
  const noId = await admin.post('/api/invoices', { ...mpesaBill(undefined), mpesaPaymentId: undefined });
  assert.equal(noId.status, 400, 'MPESA without a payment id is refused');
  const cashWithId = await admin.post('/api/invoices', { ...mpesaBill(payId), paymentMethod: 'CASH', mpesaPaymentId: payId });
  assert.equal(cashWithId.status, 400, 'a payment id on a non-MPESA bill is refused');
});

test('expiry: a prompt nobody answers goes EXPIRED after the TTL', async () => {
  // Second server with a zero TTL, so "a moment later" is every moment.
  const fast = await startServer(0, { MPESA_BASE_URL: fakeBase, MPESA_PENDING_TTL_SECONDS: '0' });
  try {
    const c = client(fast.base);
    const reg = await c.post('/api/auth/register', { name: 'Fast', email: 'fast@example.com', password: PW });
    assert.equal(reg.status, 201, JSON.stringify(reg.data));
    await c.post('/api/auth/login', { email: 'fast@example.com', password: PW });
    const s = await c.post('/api/settings', { shopName: 'Fast Shop', address1: '1 Rd' });
    assert.equal(s.status, 201, JSON.stringify(s.data));
    const cfg = await c.put('/api/payments/mpesa-config', {
      consumerKey: 'test-key', consumerSecret: 'test-secret', shortcode: SHORTCODE, passkey: PASSKEY, sandbox: true, callbackUrl: CALLBACK, confirmPassword: PW,
    });
    assert.equal(cfg.status, 200, JSON.stringify(cfg.data));
    const p = await c.post('/api/products', { barcode: 'F-1', name: 'Sukuma', purchasePrice: 40, sellingPrice: 100, taxRate: 0, stock: 10 });
    assert.equal(p.status, 201, JSON.stringify(p.data));

    const init = await c.post('/api/payments/mpesa/initiate', { amount: 100, phone: '0712345678' });
    assert.equal(init.status, 201, JSON.stringify(init.data));
    const st = await c.get(`/api/payments/mpesa/status/${init.data.id}`);
    assert.equal(st.data.status, 'EXPIRED', 'the till reports the stale prompt instead of hanging');

    const bill = await c.post('/api/invoices', {
      items: [{ productId: p.data.id, quantity: 1 }],
      paymentMethod: 'MPESA',
      customerPhone: '0712345678',
      mpesaPaymentId: init.data.id,
    });
    assert.equal(bill.status, 402, 'an expired prompt can never bill');
    assert.match(bill.data.error, /EXPIRED/);
  } finally {
    await fast.stop();
  }
});
