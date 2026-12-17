import type { DisplayState } from "@/lib/display";

/**
 * Status-pill prefix: "Till #02 · ". The setting is free text, so a leading
 * "#" the shop may have typed is stripped before re-adding it.
 */
export function tillLabel(tillNumber: string | null | undefined): string {
  const t = (tillNumber || "").trim().replace(/^#/, "");
  return t ? `Till #${t} · ` : "";
}

/**
 * Everything the customer saved on this sale: the basket discount plus the
 * gap between each line's shelf price and what it actually rang up at.
 * Mirrors the figure the till shows on the receipt.
 */
export function savingsTotal(state: DisplayState): number {
  return state.discount + state.lines.reduce((s, l) => s + Math.max(0, l.was - l.price) * l.qty, 0);
}

/** Total units in the basket ("7 units" in the reference). */
export function unitCount(state: DisplayState): number {
  return state.lines.reduce((s, l) => s + l.qty, 0);
}

/** "% OFF" for a line, or 0 when it is not discounted. */
export function discountPct(price: number, was: number): number {
  return was > price ? Math.round((1 - price / was) * 100) : 0;
}

/**
 * The reference masks the STK number as "0712 *** 678" — first four digits,
 * last three. Returns "" when there is no usable number to show.
 */
export function maskPhone(phone: string | null | undefined): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (digits.length < 7) return "";
  return `${digits.slice(0, 4)} *** ${digits.slice(-3)}`;
}
