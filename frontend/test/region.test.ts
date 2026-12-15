import { test } from "node:test";
import assert from "node:assert/strict";
import {
  verifactuAvailable,
  usesKenyanInvoices,
  supportsUpi,
  supportsGstr1,
  taxWording,
  normalizeKenyaPhone,
  normalizePhone,
  taxRateFor,
  isValidKraPin,
} from "../lib/region.ts";
import { quoteSale, type CartItem } from "../lib/quote.ts";
import type { ShopSettings } from "../lib/types.ts";

test("VERI*FACTU is offered to euro shops only", () => {
  assert.equal(verifactuAvailable({ currencyCode: "EUR" }), true);
  assert.equal(verifactuAvailable({ currencyCode: "INR" }), false);
});

test("KES shops are Kenyan: VAT wording, no UPI, no GSTR-1", () => {
  assert.equal(usesKenyanInvoices({ currencyCode: "KES" }), true);
  assert.equal(usesKenyanInvoices({ currencyCode: "INR" }), false);
  assert.equal(usesKenyanInvoices(undefined), false);

  assert.equal(supportsUpi({ currencyCode: "KES" }), false);
  assert.equal(supportsUpi({ currencyCode: "INR" }), true);
  assert.equal(supportsUpi(undefined), false);
  assert.equal(supportsGstr1({ currencyCode: "KES" }), false);
  assert.equal(supportsGstr1({ currencyCode: "INR" }), true);

  const kes = taxWording({ currencyCode: "KES" });
  assert.equal(kes.line, "VAT");
  assert.equal(kes.split, false, "Kenya prints one VAT line, never CGST/SGST");
  assert.equal(taxWording({ currencyCode: "INR" }).split, true);
  assert.equal(taxWording({ currencyCode: "EUR", vfEnabled: true }).line, "IVA");
});

test("Kenyan phone numbers canonicalise to 254… for every spelling", () => {
  assert.equal(normalizeKenyaPhone("0712 345 678"), "254712345678");
  assert.equal(normalizeKenyaPhone("0712345678"), "254712345678");
  assert.equal(normalizeKenyaPhone("712345678"), "254712345678");
  assert.equal(normalizeKenyaPhone("+254712345678"), "254712345678");
  assert.equal(normalizeKenyaPhone("0110 123 456"), "254110123456");
  assert.equal(normalizeKenyaPhone("0202000000"), "", "a landline is not a mobile");
  assert.equal(normalizePhone("KES", "0712 345 678"), "254712345678");
  assert.equal(normalizePhone("INR", "9999900000"), "9999900000", "other regions keep the number as typed");
});

test("VAT classes decide the charged rate; the stored rate only applies to STANDARD", () => {
  const on = { gstEnabled: true };
  assert.equal(taxRateFor({ taxRate: 16, taxClass: "STANDARD" }, on), 16);
  assert.equal(taxRateFor({ taxRate: 16, taxClass: "ZERO_RATED" }, on), 0);
  assert.equal(taxRateFor({ taxRate: 16, taxClass: "EXEMPT" }, on), 0);
  assert.equal(taxRateFor({ taxRate: 16, taxClass: "NONE" }, on), 0);
  assert.equal(taxRateFor({ taxRate: 16, taxClass: "WHATEVER" }, on), 0, "unknown class charges nothing");
  assert.equal(taxRateFor({ taxRate: 16 }, on), 16, "no class = old behaviour");
  assert.equal(taxRateFor({ taxRate: 16 }, { gstEnabled: false }), 0);
});

test("KRA PIN format: letter + 9 digits + check letter, 11 characters", () => {
  assert.equal(isValidKraPin("P051234567X"), true);
  assert.equal(isValidKraPin("p051234567x"), true);
  assert.equal(isValidKraPin("P051234567"), false);
  assert.equal(isValidKraPin("051234567XX"), false);
  assert.equal(isValidKraPin(""), false);
  assert.equal(isValidKraPin(null), false);
});

// --- quote: the client preview must match the server's VAT maths ----------

const item = (taxRate: number, taxClass?: string, quantity = 1): CartItem =>
  ({
    product: { sellingPrice: 100, taxRate, taxClass: taxClass ?? null, discountType: null, discountValue: 0 },
    quantity,
  }) as unknown as CartItem;

const settings = (over: Partial<ShopSettings> = {}): ShopSettings =>
  ({ gstEnabled: true, loyaltyEnabled: false, ...over }) as ShopSettings;

test("quote backs VAT out of the inclusive price, per class", () => {
  // 16% of an inclusive 100 = 100 - 100/1.16 = 13.7931… → 13.79
  const std = quoteSale({ cart: [item(16, "STANDARD")], discountType: null, discountValue: 0, pointsRedeemed: 0, settings: settings() });
  assert.equal(std.taxAmount, 13.79);
  assert.equal(std.total, 100, "the tax is inside the total, never added on top");

  const zero = quoteSale({ cart: [item(16, "ZERO_RATED")], discountType: null, discountValue: 0, pointsRedeemed: 0, settings: settings() });
  assert.equal(zero.taxAmount, 0);
  assert.equal(zero.total, 100);

  const exempt = quoteSale({ cart: [item(16, "EXEMPT")], discountType: null, discountValue: 0, pointsRedeemed: 0, settings: settings() });
  assert.equal(exempt.taxAmount, 0);

  // Mixed cart: only the standard line contributes.
  const mixed = quoteSale({
    cart: [item(16, "STANDARD"), item(16, "ZERO_RATED")],
    discountType: null,
    discountValue: 0,
    pointsRedeemed: 0,
    settings: settings(),
  });
  assert.equal(mixed.taxAmount, 13.79);
  assert.equal(mixed.total, 200);

  // Tax off entirely (or no settings yet): nothing is charged.
  const off = quoteSale({ cart: [item(16, "STANDARD")], discountType: null, discountValue: 0, pointsRedeemed: 0, settings: settings({ gstEnabled: false }) });
  assert.equal(off.taxAmount, 0);
  const noSettings = quoteSale({ cart: [item(16, "STANDARD")], discountType: null, discountValue: 0, pointsRedeemed: 0, settings: undefined });
  assert.equal(noSettings.taxAmount, 0);
});
