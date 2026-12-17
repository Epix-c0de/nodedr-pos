// M-Pesa endpoints (Kenya, lib/mpesa.js).
//
//   POST /api/payments/mpesa/callback  — PUBLIC: Safaricom posts the result
//                                        here; it is the only thing that can
//                                        mark a payment PAID.
//   POST /api/payments/mpesa/initiate  — start an STK push (auth)
//   GET  /api/payments/mpesa/status/:id — till-side polling (auth)
//   GET/PUT /api/payments/mpesa-config  — Daraja credentials (auth/admin)
const express = require('express');
const { z } = require('zod');
const prisma = require('../lib/prisma');
const { requireAuth, requireAdmin, requirePasswordConfirm } = require('../middleware/auth');
const { encryptJson, decryptJson } = require('../lib/secretBox');
const { getSettings } = require('../lib/settings');
const { publicBaseUrl } = require('../lib/http');
const { supportsMpesa } = require('../lib/region');
const mpesa = require('../lib/mpesa');

const router = express.Router();

// ---- callback (public, registered before requireAuth) ----------------------

// Safaricom does not sign this callback (documented limitation of Daraja),
// so trust comes from the shape of the deal instead: the CheckoutRequestID
// must be one THIS server created, the Amount must equal what the prompt
// asked for, and the transition PENDING -> PAID happens exactly once
// (updateMany guarded on status). A forged callback for an unknown id is
// dropped; a replayed one is a no-op. Always answer 200 so Daraja stops
// retrying — the ResultCode in the body only reflects whether we accepted
// the payload.
router.post('/mpesa/callback', async (req, res) => {
  try {
    const parsed = mpesa.parseCallback(req.body);
    if (!parsed) return res.status(200).json({ ResultCode: 1, ResultDesc: 'Malformed callback' });

    const pay = await prisma.mpesaPayment.findUnique({ where: { checkoutRequestId: parsed.checkoutRequestId } });
    if (!pay) return res.status(200).json({ ResultCode: 1, ResultDesc: 'Unknown checkout request' });

    if (parsed.resultCode !== 0) {
      await prisma.mpesaPayment.updateMany({
        where: { id: pay.id, status: { in: ['PENDING', 'EXPIRED'] } },
        data: { status: 'FAILED', resultCode: parsed.resultCode, resultDesc: parsed.resultDesc, merchantRequestId: parsed.merchantRequestId ?? pay.merchantRequestId },
      });
      return res.status(200).json({ ResultCode: 0, ResultDesc: 'Recorded' });
    }

    // Success, but only for the amount we actually asked for. A mismatch
    // means either a tampered callback or a wrong prompt: the money claim is
    // never trusted, the row stays unpaid and the till refuses to bill it.
    if (parsed.amount === null || Math.abs(parsed.amount - pay.amount) > 0.005) {
      await prisma.mpesaPayment.updateMany({
        where: { id: pay.id, status: { in: ['PENDING', 'EXPIRED'] } },
        data: {
          status: 'FAILED',
          resultCode: parsed.resultCode,
          resultDesc: `Amount mismatch: callback said ${parsed.amount}, prompt asked ${pay.amount}`,
          merchantRequestId: parsed.merchantRequestId ?? pay.merchantRequestId,
        },
      });
      return res.status(200).json({ ResultCode: 0, ResultDesc: 'Amount mismatch recorded' });
    }

    // Single-flight: only the first unpaid -> PAID transition wins; a replay
    // (or two copies racing) finds count 0 and changes nothing. EXPIRED is
    // included on purpose — if Safaricom confirms the money a moment after
    // our TTL, the customer has paid and the payment must stay billable.
    await prisma.mpesaPayment.updateMany({
      where: { id: pay.id, status: { in: ['PENDING', 'EXPIRED'] } },
      data: {
        status: 'PAID',
        resultCode: 0,
        resultDesc: parsed.resultDesc || 'Success',
        mpesaReceipt: parsed.receipt,
        merchantRequestId: parsed.merchantRequestId ?? pay.merchantRequestId,
      },
    });
    res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
  } catch (err) {
    console.error('mpesa callback failed', err);
    // Still 200: a 5xx would make Daraja retry a payload we failed to store.
    res.status(200).json({ ResultCode: 1, ResultDesc: 'Processing error' });
  }
});

// Everything below needs a signed-in user.
router.use(requireAuth);

// ---- initiate --------------------------------------------------------------

const initiateSchema = z.object({
  amount: z.number().positive().max(mpesa.MAX_STK_AMOUNT),
  phone: z.string().trim().min(3).max(20),
  reference: z.string().trim().max(30).optional(),
});

router.post('/mpesa/initiate', async (req, res) => {
  const parsed = initiateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
  try {
    const shop = await getSettings();
    // Region gate first (supportsMpesa = KES), config check inside stkPush.
    if (!supportsMpesa(shop)) return res.status(409).json({ error: 'M-Pesa payments are not available for this shop' });
    // Safaricom must be able to REACH this URL from the internet: use the
    // configured override (tunnel/public hostname) or this request's own
    // origin. stkPush refuses plain http with a message naming the fix.
    const callbackUrl = decryptJson(shop.mpesaConfigEnc)?.callbackUrl || `${publicBaseUrl(req)}/api/payments/mpesa/callback`;
    const out = await mpesa.stkPush({ ...parsed.data, callbackUrl });

    const pay = await prisma.mpesaPayment.create({
      data: {
        checkoutRequestId: out.checkoutRequestId,
        merchantRequestId: out.merchantRequestId,
        phone: out.phone,
        amount: out.amount,
        status: 'PENDING',
      },
    });
    res.status(201).json({ id: pay.id, amount: pay.amount, phone: pay.phone, customerMessage: out.customerMessage });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.status ? err.message : 'Could not reach M-Pesa' });
  }
});

// ---- status (till polling) -------------------------------------------------

router.get('/mpesa/status/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid payment id' });
  const pay = await prisma.mpesaPayment.findUnique({ where: { id } });
  if (!pay) return res.status(404).json({ error: 'Payment not found' });
  const status = await mpesa.effectiveStatus(pay);
  res.json({ status, amount: pay.amount, receipt: pay.mpesaReceipt, resultDesc: pay.resultDesc });
});

// ---- verify by receipt code (M-Pesa code entry flow) ----------------------
// The cashier types the confirmation code (e.g. QGH7XK2LMN) as an alternative
// to an STK push. We look up the MpesaPayment by mpesaReceipt, confirm it is
// PAID and not yet used, and return its id + amount so the client can include
// it in the split-payment payments[] array with method MPESA_CODE.
router.get('/mpesa/verify-code/:code', async (req, res) => {
  const code = String(req.params.code).trim().toUpperCase();
  if (!code || code.length < 6 || code.length > 20) {
    return res.status(400).json({ error: 'Invalid M-Pesa code' });
  }
  const pay = await prisma.mpesaPayment.findFirst({ where: { mpesaReceipt: code } });
  if (!pay) return res.status(404).json({ error: 'M-Pesa code not found — check the receipt and try again' });
  if (pay.status !== 'PAID') return res.status(402).json({ error: `Payment is not completed (${pay.status})` });
  if (pay.invoiceId) return res.status(409).json({ error: 'That M-Pesa code was already used for another bill' });
  res.json({ id: pay.id, amount: pay.amount, receipt: pay.mpesaReceipt, phone: pay.phone });
});

// ---- configuration ---------------------------------------------------------

// Never echoes a stored secret back — `configured` is the whole truth, same
// contract as /terminal-config.
router.get('/mpesa-config', requireAdmin, async (req, res) => {
  const s = await getSettings();
  const cfg = decryptJson(s?.mpesaConfigEnc) || {};
  res.json({
    configured: Boolean(cfg.consumerKey && cfg.consumerSecret && cfg.shortcode && cfg.passkey),
    shortcode: cfg.shortcode || '',
    sandbox: Boolean(cfg.sandbox),
    transactionType: cfg.transactionType || 'paybill',
    callbackUrl: cfg.callbackUrl || '',
  });
});

const cfgSchema = z.object({
  consumerKey: z.string().trim().min(4).max(200).optional(),
  consumerSecret: z.string().trim().min(4).max(200).optional(),
  shortcode: z.string().trim().regex(/^\d{5,7}$/, 'Shortcode is 5–7 digits').optional(),
  passkey: z.string().trim().min(8).max(400).optional(),
  sandbox: z.boolean().optional(),
  transactionType: z.enum(['paybill', 'till']).optional(),
  callbackUrl: z.string().trim().url().max(300).optional().or(z.literal('')),
});

router.put('/mpesa-config', requireAdmin, requirePasswordConfirm, async (req, res) => {
  const parsed = cfgSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
  const s = await getSettings();
  if (!s) return res.status(404).json({ error: 'No shop settings' });
  const prev = decryptJson(s.mpesaConfigEnc) || {};
  // Merge over what is stored so a partial save (e.g. only the sandbox
  // toggle) never wipes the credentials — an empty string clears a field.
  const next = { ...prev };
  for (const [k, v] of Object.entries(parsed.data)) {
    if (v === undefined) continue;
    if (v === '') delete next[k];
    else next[k] = v;
  }
  await prisma.shopSettings.update({ where: { id: s.id }, data: { mpesaConfigEnc: encryptJson(next) } });
  res.json({ ok: true });
});

module.exports = router;
