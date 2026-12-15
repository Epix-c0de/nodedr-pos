// Where the shop trades decides which local rules apply. Every region-specific
// branch asks one of these, so adding a market means editing this file rather
// than hunting for `currencyCode === ...` and `vfEnabled` checks.

const SPAIN_CURRENCY = 'EUR';
const INDIA_CURRENCY = 'INR';
const KENYA_CURRENCY = 'KES';

// Spain wording on customer documents: IVA, the NIF, a simplified-invoice
// title. Follows the shop turning VERI*FACTU on.
const usesSpanishInvoices = (shop) => !!shop?.vfEnabled;

// VERI*FACTU records are produced only for a Spanish (euro) shop that enabled it.
const verifactuActive = (shop) => !!shop?.vfEnabled && shop.currencyCode === SPAIN_CURRENCY;

// UPI payment links and QR codes exist only for rupee shops.
const supportsUpi = (shop) => shop?.currencyCode === INDIA_CURRENCY;

// GSTR-1 (India's GST return export) exists only for rupee shops. Every other
// market files a different return, so offering India's column layout there
// would only invite a wrong filing — the neutral tax summary CSV stays for all.
const supportsGstr1 = (shop) => shop?.currencyCode === INDIA_CURRENCY;

// Kenya: KRA-registered shops invoice in shillings, and their documents say
// VAT as ONE line (Kenya has no central/state split like CGST/SGST) and carry
// the KRA PIN instead of a GSTIN/PAN.
const usesKenyanInvoices = (shop) => shop?.currencyCode === KENYA_CURRENCY;

// M-Pesa STK push is Safaricom's Kenyan rail — only shilling shops can
// receive it (routes/mpesa.js refuses every other region server-side, and
// the POS hides the method).
const supportsMpesa = (shop) => usesKenyanInvoices(shop);

// What tax is called on this shop's receipts and invoices, and how it breaks
// down on the totals block:
//   India — GST, split into CGST + SGST
//   Spain — IVA, one line
//   Kenya — VAT, one line (no central/state split exists there)
function taxWording(shop) {
  if (usesSpanishInvoices(shop)) return { line: 'IVA', total: 'IVA (incl.)', split: false };
  if (usesKenyanInvoices(shop)) return { line: 'VAT', total: 'VAT (incl.)', split: false };
  return { line: 'GST', total: 'GST (incl.)', split: true };
}

// The tax identifier printed under the shop's address, or null when this shop
// has none to show. The cascade is the one the receipts always used: a Spanish
// shop shows its NIF as soon as VERI*FACTU is on, otherwise — and always for
// India and Kenya — it shows the identifier belonging to its own tax system,
// and only with tax switched on.
function shopTaxId(shop) {
  if (usesSpanishInvoices(shop) && shop?.vfNif) return { label: 'NIF', value: shop.vfNif };
  if (usesKenyanInvoices(shop)) return shop?.gstEnabled && shop?.kraPin ? { label: 'KRA PIN', value: shop.kraPin } : null;
  return shop?.gstEnabled && shop?.gstNumber ? { label: 'GSTIN', value: shop.gstNumber } : null;
}

// Customer phone numbers are stored without a country code; add India's
// when a 10-digit number is used to open a WhatsApp link from a rupee shop.
// Kenyan numbers are stored WITH254 already (see normalizeKenyaPhone), so
// what comes back out is already dialable — a legacy `07…` is converted here.
const withCountryPrefix = (shop, phone) => {
  if (shop?.currencyCode === KENYA_CURRENCY) return normalizeKenyaPhone(phone) || phone;
  return phone.length === 10 && shop?.currencyCode === INDIA_CURRENCY ? `91${phone}` : phone;
};

// --- Kenya phone numbers -------------------------------------------------
// Kenyan mobiles are dialled 07XXXXXXXX / 01XXXXXXXX at home and
// +2547XXXXXXXX / +2541XXXXXXXX from abroad. Customer.phone is the unique key
// used to find a returning customer, so the same person typing "0712 345 678"
// today and "+254712345678" next week must land on one record: store the
// canonical 12-digit national format (254 + 9 digits, no +, no leading 0).
// Returns '' when the input isn't a Kenyan mobile number at all, so callers
// can fall back to leaving the number as typed (foreign numbers, landlines).
function normalizeKenyaPhone(raw) {
  if (raw == null) return '';
  const digits = String(raw).replace(/\D/g, ''); // strip +, spaces, dashes, brackets
  if (!digits) return '';
  let n = digits;
  if (n.startsWith('254')) n = n.slice(3);
  if (n.startsWith('0')) n = n.slice(1);
  if (!/^[17]\d{8}$/.test(n)) return '';
  return `254${n}`;
}

// Phone normalisation is a per-region rule: Kenya canonicalises, everyone else
// (India's 10 digits, Spain, …) keeps the number exactly as entered.
function normalizePhone(currencyCode, raw) {
  if (currencyCode !== KENYA_CURRENCY) return raw;
  return normalizeKenyaPhone(raw) || raw;
}

// --- Kenya VAT classes (VAT Act 2013) ------------------------------------
//   STANDARD    — 16% (Third Schedule): the normal rate, charged via taxRate
//   ZERO_RATED  — 0% (Second Schedule): taxable, but no output tax; input tax
//                 on it IS deductible
//   EXEMPT      — 0% (First Schedule): outside the charge of VAT — no output
//                 tax AND no input tax to deduct, so it must be reported apart
//                 from zero-rated supplies
//   NONE        — not a VAT supply at all (e.g. items a shop sells that fall
//                 entirely outside the Act)
// The three non-standard classes all charge 0 at the till; they stay separate
// because a VAT return has to list them in different boxes.
const TAX_CLASSES = ['STANDARD', 'ZERO_RATED', 'EXEMPT', 'NONE'];
const isTaxClass = (v) => TAX_CLASSES.includes(v);

// The rate a product's line is actually charged at. The class wins over the
// stored rate: anything but STANDARD is 0, whatever taxRate says. India and
// Spain are untouched — every product there is STANDARD (the column default),
// so this reduces to the old `gstEnabled ? taxRate : 0`.
function taxRateFor(product, settings) {
  if (!settings?.gstEnabled) return 0;
  // Anything but STANDARD (including a class we don't recognise) charges 0 —
  // never invent tax on a supply the shop said carries none.
  if (product?.taxClass && product.taxClass !== 'STANDARD') return 0;
  return product?.taxRate || 0;
}

// --- KRA PIN -------------------------------------------------------------
// Structural shape only, never a checksum: an11-character PIN is one letter,
// nine digits and a check letter (e.g. P051234567X). KRA does not publish the
// check-letter algorithm and the authoritative test is KRA's own PIN checker,
// so — exactly like the GSTIN rule in the frontend — a format check that calls
// a real PIN "invalid" would be worse than not checking at all. Callers show
// a hint, not a hard block.
const KRA_PIN_RE = /^[A-Z]\d{9}[A-Z]$/;
const isValidKraPin = (pin) => KRA_PIN_RE.test(String(pin || '').trim().toUpperCase());

module.exports = {
  SPAIN_CURRENCY,
  INDIA_CURRENCY,
  KENYA_CURRENCY,
  usesSpanishInvoices,
  usesKenyanInvoices,
  supportsMpesa,
  verifactuActive,
  supportsUpi,
  supportsGstr1,
  taxWording,
  shopTaxId,
  withCountryPrefix,
  normalizeKenyaPhone,
  normalizePhone,
  TAX_CLASSES,
  isTaxClass,
  taxRateFor,
  KRA_PIN_RE,
  isValidKraPin,
};
