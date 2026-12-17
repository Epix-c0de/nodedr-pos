// M-Pesa STK push ("Lipa na M-Pesa Online") against Safaricom's Daraja API.
//
// Flow: the till calls stkPush (a prompt appears on the customer's phone),
// Safaricom POSTs the result to our public CallbackURL, and only that callback
// — never the browser — marks the M-PesaPayment row PAID. The checkout then
// re-verifies the row (status, amount, single use) before billing, exactly
// like the card terminal re-verifies with Stripe/Square.
//
// Endpoints (Daraja 3.0, sandbox by default):
//   GET  {base}/oauth/v1/generate?grant_type=client_credentials   (Basic auth)
//   POST {base}/mpesa/stkpush/v1/processrequest                   (Bearer token)
// The portal is a JS app whose doc routes don't answer direct fetches, so
// this contract is the long-standing documented one and is validated for
// real by the sandbox run in the test plan (test/mpesa.test.js covers our
// side against a local fake Daraja).
//
// Secrets (consumer key/secret, passkey) live in ShopSettings.mpesaConfigEnc,
// AES-GCM via lib/secretBox.js — decrypted only in this module, never
// returned to any client, never committed.
const { httpError } = require('./http');
const { getSettings } = require('./settings');
const { decryptJson } = require('./secretBox');
const { supportsMpesa, normalizeKenyaPhone } = require('./region');

const HOSTS = { sandbox: 'https://sandbox.safaricom.co.ke', live: 'https://api.safaricom.co.ke' };
// MPESA_BASE_URL overrides the host so tests can point at a local fake
// Daraja (test/mpesa.test.js). Unset in production: it is read only from
// the server's own environment, never from a request.
const baseUrl = (cfg) => process.env.MPESA_BASE_URL || (cfg.sandbox ? HOSTS.sandbox : HOSTS.live);

// Daraja takes whole shillings; the till's bill may carry cents, so the
// request rounds UP (never under-collects) and checkout accepts the sub-1 KSh
// slack as change (see lib/checkout.js).
const MAX_STK_AMOUNT = 150000;

// How long a PENDING prompt may sit before the till reports it EXPIRED.
// Daraja sends no timeout callback when nobody touches the prompt, so age
// is the only signal. Tests shorten it via MPESA_PENDING_TTL_SECONDS.
function pendingTtlMs() {
  const raw = process.env.MPESA_PENDING_TTL_SECONDS;
  const seconds = raw === undefined ? 180 : Number(raw);
  return (Number.isFinite(seconds) ? seconds : 180) * 1000;
}

// The shop's stored credentials, decrypted on use.
async function loadConfig() {
  const shop = await getSettings();
  if (!shop || !supportsMpesa(shop)) throw httpError('M-Pesa payments are not available for this shop', 409);
  const cfg = decryptJson(shop.mpesaConfigEnc) || {};
  if (!cfg.consumerKey || !cfg.consumerSecret || !cfg.shortcode || !cfg.passkey) {
    throw httpError('M-Pesa is not configured (Settings > Payments)', 409);
  }
  return { shop, cfg };
}

async function daraja(url, opts = {}) {
  const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(20000) });
  const raw = await res.text();
  let json = {};
  try { json = JSON.parse(raw); } catch { /* not JSON */ }
  if (!res.ok) throw httpError(`Daraja responded ${res.status} at ${new URL(url).pathname}: ${json.errorMessage || json.errorCode || raw.slice(0, 200) || '(empty body)'}`, 502);
  return json;
}

// OAuth token, cached until just before expiry (Daraja tokens last ~1h).
let tokenCache = { key: null, token: null, expiresAt: 0 };
async function accessToken(cfg) {
  const key = `${cfg.consumerKey}:${cfg.consumerSecret}`;
  if (tokenCache.key === key && Date.now() < tokenCache.expiresAt) return tokenCache.token;
  const basic = Buffer.from(key).toString('base64');
  const json = await daraja(`${baseUrl(cfg)}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${basic}` },
  });
  if (!json.access_token) throw httpError('Daraja did not return an access token', 502);
  const lifetime = Number(json.expires_in) || 3599;
  tokenCache = { key, token: json.access_token, expiresAt: Date.now() + (lifetime - 60) * 1000 };
  return tokenCache.token;
}

// YYYYMMDDHHmmss in server-local time — the format the Password field folds
// together with the shortcode and passkey.
function timestamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

// Push the prompt. Returns the ids and the (already rounded-up) whole-shilling
// amount that was actually requested — the value every later check compares
// against. Throws httpError(400) for bad input, 409 for missing config and
// 502 when Daraja refuses or is unreachable.
async function stkPush({ amount, phone, reference, description, callbackUrl }) {
  const { shop, cfg } = await loadConfig();
  const msisdn = normalizeKenyaPhone(phone);
  if (!msisdn) throw httpError('Enter a Kenyan mobile number (07… or 01…)', 400);
  const whole = Math.ceil(Number(amount));
  if (!Number.isFinite(whole) || whole < 1 || whole > MAX_STK_AMOUNT) {
    throw httpError(`M-Pesa amount must be between 1 and ${MAX_STK_AMOUNT} KSh`, 400);
  }
  if (!/^https:\/\//.test(String(callbackUrl || ''))) {
    throw httpError('M-Pesa needs an https callback URL — set one in Settings > Payments or put HTTPS in front of this install', 400);
  }

  const ts = timestamp();
  const password = Buffer.from(`${cfg.shortcode}${cfg.passkey}${ts}`).toString('base64');
  const token = await accessToken(cfg);
  const json = await daraja(`${baseUrl(cfg)}/mpesa/stkpush/v1/processrequest`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      BusinessShortCode: String(cfg.shortcode),
      Password: password,
      Timestamp: ts,
      TransactionType: cfg.transactionType === 'till' ? 'CustomerBuyGoodsOnline' : 'CustomerPayBillOnline',
      Amount: whole,
      PartyA: msisdn,
      PartyB: String(cfg.shortcode),
      PhoneNumber: msisdn,
      CallBackURL: String(callbackUrl),
      // Daraja caps these: 12 and 13 characters respectively.
      AccountReference: String(reference || shop.shopName).slice(0, 12),
      TransactionDesc: String(description || 'POS sale').slice(0, 13),
    }),
  });
  if (String(json.ResponseCode) !== '0' || !json.CheckoutRequestID) {
    throw httpError(`M-Pesa rejected the request: ${json.ResponseDescription || json.errorMessage || 'unknown error'}`, 502);
  }
  return {
    checkoutRequestId: String(json.CheckoutRequestID),
    merchantRequestId: json.MerchantRequestID ? String(json.MerchantRequestID) : null,
    customerMessage: String(json.CustomerMessage || ''),
    amount: whole,
    phone: msisdn,
  };
}

// Shape of Safaricom's result callback: { Body: { stkCallback: { … } } }.
// Returns null for anything we don't recognise — callers must then ignore
// the payload entirely (a callback never creates a payment, it can only
// settle one that stkPush already wrote).
function parseCallback(raw) {
  const cb = raw?.Body?.stkCallback;
  if (!cb || !cb.CheckoutRequestID) return null;
  const items = Array.isArray(cb.CallbackMetadata?.Item) ? cb.CallbackMetadata.Item : [];
  const at = (name) => items.find((i) => i && i.Name === name)?.Value;
  const amount = at('Amount');
  const receipt = at('MpesaReceiptNumber');
  const resultCode = Number(cb.ResultCode);
  return {
    checkoutRequestId: String(cb.CheckoutRequestID),
    merchantRequestId: cb.MerchantRequestID ? String(cb.MerchantRequestID) : null,
    resultCode: Number.isFinite(resultCode) ? resultCode : 1,
    resultDesc: String(cb.ResultDesc || ''),
    amount: amount === undefined || amount === null ? null : Number(amount),
    receipt: receipt === undefined || receipt === null ? null : String(receipt),
  };
}

// A PENDING prompt nobody answered goes EXPIRED after the TTL (Daraja sends
// no timeout callback). Lazily persisted, so every reader agrees.
async function effectiveStatus(pay, db) {
  const dao = db || require('./prisma');
  if (pay.status === 'PENDING' && Date.now() - new Date(pay.createdAt).getTime() > pendingTtlMs()) {
    const changed = await dao.mpesaPayment.updateMany({
      where: { id: pay.id, status: 'PENDING' },
      data: { status: 'EXPIRED', resultDesc: pay.resultDesc || 'No response on the phone' },
    });
    if (changed.count === 1) pay.status = 'EXPIRED';
  }
  return pay.status;
}

module.exports = { stkPush, parseCallback, effectiveStatus, loadConfig, pendingTtlMs, MAX_STK_AMOUNT, timestamp };
