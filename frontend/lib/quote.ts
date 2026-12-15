import type { CartItem, Product, ShopSettings } from "./types";
import { round2 } from "./format.ts";
import { taxRateFor } from "./region.ts";

// A product's standing per-product discount (set in Inventory) is applied
// before anything else — this is the price actually charged for one unit.
// Mirrors backend/src/lib/pricing.js's `effectivePrice` exactly.
export function effectivePrice(product: Product): number {
  const { discountType, discountValue } = product;
  if (!discountType || !discountValue) return product.sellingPrice;
  if (discountType === "percent") {
    const pct = Math.min(100, Math.max(0, discountValue));
    return round2(product.sellingPrice * (1 - pct / 100));
  }
  const amt = Math.min(product.sellingPrice, Math.max(0, discountValue));
  return round2(product.sellingPrice - amt);
}

// Mirrors backend unitPrice(): the wholesale price applies to wholesale
// customers, or from wholesaleMinQty units, whenever it beats the retail price.
export function unitPrice(product: Product, quantity: number, wholesaleCustomer = false): number {
  const retail = effectivePrice(product);
  const { wholesalePrice, wholesaleMinQty } = product;
  if (wholesalePrice == null) return retail;
  const qualifies = wholesaleCustomer || ((wholesaleMinQty ?? 0) > 0 && quantity + 1e-9 >= wholesaleMinQty!);
  return qualifies ? Math.min(retail, wholesalePrice) : retail;
}

export interface QuoteInput {
  wholesaleCustomer?: boolean;
  cart: CartItem[];
  discountType: "percent" | "amount" | null;
  discountValue: number;
  pointsRedeemed: number;
  settings: ShopSettings | undefined;
}

export interface Quote {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  loyaltyDiscount: number;
  total: number;
  pointsEarned: number;
}

// Client-side preview of the sale totals. Mirrors the backend pricing engine
// (backend/src/lib/pricing.js) so the cashier sees accurate numbers before
// checkout — the server always recomputes authoritatively on submit.
//
// `sellingPrice` is the MRP — legally GST-inclusive in India (and Kenyan
// shelf prices are quoted VAT-inclusive too), not a pre-tax price tax gets
// added to — so the tax is backed OUT of the inclusive total for the
// on-screen breakup, never added on top of it. The rate per line comes from
// region.js's taxRateFor(), so Kenya's VAT classes (zero-rated / exempt /
// not-VAT) charge 0 exactly as the server will.
export function quoteSale({ cart, discountType, discountValue, pointsRedeemed, settings, wholesaleCustomer }: QuoteInput): Quote {
  const effectivePrices = cart.map((c) => unitPrice(c.product, c.quantity, wholesaleCustomer));
  const bases = cart.map((c, i) => round2(effectivePrices[i] * c.quantity));
  const subtotal = round2(bases.reduce((a, b) => a + b, 0));

  let discountAmount = 0;
  if (discountType === "percent") discountAmount = round2(subtotal * (Math.min(discountValue, 100) / 100));
  else if (discountType === "amount") discountAmount = round2(Math.min(discountValue, subtotal));
  discountAmount = Math.max(0, Math.min(discountAmount, subtotal));

  let taxAmount = 0;
  cart.forEach((c, i) => {
    const share = subtotal > 0 ? bases[i] / subtotal : 0;
    const discountedBase = round2(bases[i] - round2(discountAmount * share)); // still inclusive
    const rate = taxRateFor(c.product, settings);
    const lineTax = rate > 0 ? round2(discountedBase - discountedBase / (1 + rate / 100)) : 0;
    taxAmount = round2(taxAmount + lineTax);
  });

  const loyaltyEnabled = !!settings?.loyaltyEnabled;
  const pointValue = loyaltyEnabled ? settings!.pointValue || 0 : 0;
  const preLoyalty = round2(subtotal - discountAmount); // GST is already included, not added again
  let loyaltyDiscount = round2(Math.max(0, Math.floor(pointsRedeemed)) * pointValue);
  if (loyaltyDiscount > preLoyalty) loyaltyDiscount = preLoyalty;

  const total = round2(preLoyalty - loyaltyDiscount);
  const pointsPerUnit = loyaltyEnabled ? settings!.pointsPerUnit || 0 : 0;
  const pointsEarned = loyaltyEnabled ? Math.floor(total * pointsPerUnit) : 0;

  return { subtotal, discountAmount, taxAmount, loyaltyDiscount, total, pointsEarned };
}
