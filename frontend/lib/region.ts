// Where the shop trades decides which local features exist. Mirrors
// backend/src/lib/region.js — keep the two in step.
export const SPAIN_CURRENCY = "EUR";
export const INDIA_CURRENCY = "INR";
export const KENYA_CURRENCY = "KES";

// VERI*FACTU (Spanish tax-authority invoicing) applies to shops that invoice in euros.
export const verifactuAvailable = (shop: { currencyCode: string }): boolean => shop.currencyCode === SPAIN_CURRENCY;

// Kenya: KRA-registered shops invoice in shillings, print VAT as ONE line
// (no CGST/SGST split exists there) and identify themselves with a KRA PIN.
export const usesKenyanInvoices = (shop: { currencyCode: string } | undefined | null): boolean =>
  !!shop && shop.currencyCode === KENYA_CURRENCY;

// UPI is India's NPCI rail — only rupee shops can receive it.
export const supportsUpi = (shop: { currencyCode: string } | undefined): boolean =>
  !!shop && shop.currencyCode === INDIA_CURRENCY;

// GSTR-1 is India's GST return export; every other market files its own.
export const supportsGstr1 = (shop: { currencyCode: string } | undefined): boolean =>
  !!shop && shop.currencyCode === INDIA_CURRENCY;

// M-Pesa STK push is Safaricom's Kenyan rail — only shilling shops offer it
// (the server refuses every other region; see backend routes/mpesa.js).
export const supportsMpesa = (shop: { currencyCode: string } | undefined | null): boolean =>
  usesKenyanInvoices(shop);

// What tax is called on this shop's UI: India GST (split CGST/SGST),
// Spain IVA (one line), Kenya VAT (one line).
export function taxWording(shop: { currencyCode: string; vfEnabled?: boolean } | undefined): {
  line: string;
  total: string;
  split: boolean;
  idLabel: string;
} {
  if (shop?.vfEnabled) return { line: "IVA", total: "IVA (incl.)", split: false, idLabel: "NIF" };
  if (shop && usesKenyanInvoices(shop)) return { line: "VAT", total: "VAT (incl.)", split: false, idLabel: "KRA PIN" };
  return { line: "GST", total: "GST (incl.)", split: true, idLabel: "GSTIN" };
}

// --- Kenya phone numbers -------------------------------------------------
// Stored canonically as 2547XXXXXXXX / 2541XXXXXXXX (12 digits, no +), so
// "0712 345 678", "712345678" and "+254712345678" are one person. Returns ''
// for anything that isn't a Kenyan mobile, so callers keep the raw input.
export function normalizeKenyaPhone(raw: string | null | undefined): string {
  if (raw == null) return "";
  const digits = String(raw).replace(/\D/g, "");
  if (!digits) return "";
  let n = digits;
  if (n.startsWith("254")) n = n.slice(3);
  if (n.startsWith("0")) n = n.slice(1);
  if (!/^[17]\d{8}$/.test(n)) return "";
  return `254${n}`;
}

export function normalizePhone(currencyCode: string | undefined, raw: string | null | undefined): string {
  if (currencyCode !== KENYA_CURRENCY) return raw ?? "";
  return normalizeKenyaPhone(raw) || raw || "";
}

// --- Kenya VAT classes (VAT Act 2013) ------------------------------------
// STANDARD = 16%, ZERO_RATED = 0% (Second Schedule), EXEMPT = 0% (First
// Schedule), NONE = not a VAT supply. The three non-standard classes all
// charge 0 at the till but stay distinct for the VAT return.
export const TAX_CLASSES = ["STANDARD", "ZERO_RATED", "EXEMPT", "NONE"] as const;
export type TaxClass = (typeof TAX_CLASSES)[number];
export const isTaxClass = (v: unknown): v is TaxClass =>
  typeof v === "string" && (TAX_CLASSES as readonly string[]).includes(v);

// The rate a line is actually charged at — mirrors backend region.js
// taxRateFor(): the class wins over the stored rate, and a class we don't
// recognise charges 0 rather than inventing tax.
export function taxRateFor(
  product: { taxRate?: number; taxClass?: string | null } | undefined,
  settings: { gstEnabled?: boolean } | undefined
): number {
  if (!settings?.gstEnabled) return 0;
  if (product?.taxClass && product.taxClass !== "STANDARD") return 0;
  return product?.taxRate || 0;
}

// --- KRA PIN -------------------------------------------------------------
// Structural shape only (letter + 9 digits + check letter, 11 chars). KRA
// doesn't publish the check-letter algorithm, so — like the GSTIN rule in
// masters.ts — a format check that rejects a real PIN would be worse than
// no check at all. Hint, not a hard block.
const KRA_PIN_RE = /^[A-Z]\d{9}[A-Z]$/;
export const isValidKraPin = (pin: string | null | undefined): boolean =>
  KRA_PIN_RE.test(String(pin || "").trim().toUpperCase());
