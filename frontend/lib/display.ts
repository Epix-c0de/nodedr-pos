// Customer-facing display. The till publishes what the customer should see two
// ways: BroadcastChannel (instant, for a window in the same browser) and the
// server (/api/display/state) so ANY other device — a phone, a tablet, a second
// monitor on another PC — that opens /display?key=… follows it over the LAN.
export interface DisplayState {
  shopName: string;
  symbol: string;
  lines: {
    id: number;
    name: string;
    qty: number;
    unit: string | null;
    price: number;
    // Shelf price before the product's standing discount.
    was: number;
    total: number;
    // Product.imageFile, served to the display by /api/display/image.
    image: string | null;
  }[];
  subtotal: number;
  discount: number;
  tax: number;
  // Kenyan shops label the tax VAT rather than GST.
  vat?: boolean;
  total: number;
  // M-Pesa STK push: "waiting" tells the customer to check their phone,
  // "paid" celebrates the confirmed payment, "failed" means Safaricom
  // rejected or expired the prompt (see MpesaPrompt's onFail).
  mpesa?: "waiting" | "paid" | "failed" | null;
  // Number the STK prompt was sent to. The display masks it the way the
  // reference does ("0712 *** 678"); null when the cashier never entered one.
  mpesaPhone?: string | null;
  // Safaricom receipt code for the confirmed payment ("QK84M2X9LP").
  mpesaCode?: string | null;
  thankYou?: boolean;
  // Cash change owed to the customer.
  changeDue?: number | null;
  // Invoice number of the completed sale ("INV-2026-00481") — printed on the
  // thank-you screen as the receipt reference.
  receiptNo?: string | null;
  // Signed public receipt link (see backend lib/publicLink.receiptUrl). The
  // thank-you screen turns it into the QR the customer can scan.
  receiptUrl?: string | null;
}

export const DISPLAY_CHANNEL = "nodedr-pos-display";

// 8 templates — each maps to a full Stitch layout (4 states × 8 themes = 32 screens).
// The old 14-entry list is replaced; backend lib/displayThemes.js must stay in sync.
export const DISPLAY_TEMPLATES = [
  { id: "classic",      group: "default",   labelKey: "dspSettings.tmplClassic",    previewBg: "#F9F7FB" },
  { id: "glass",        group: "glass",     labelKey: "dspSettings.tmplGlass",       previewBg: "#E8F4F8" },
  { id: "blackfriday",  group: "seasonal",  labelKey: "dspSettings.tmplBf",          previewBg: "#1A1A1A" },
  { id: "christmas",    group: "seasonal",  labelKey: "dspSettings.tmplChristmas",   previewBg: "#004C22" },
  { id: "fluent",       group: "fluent",    labelKey: "dspSettings.tmplFluent",      previewBg: "#F3F3F3" },
  { id: "neubrutalism", group: "bold",      labelKey: "dspSettings.tmplBrutal",      previewBg: "#FFFFFF" },
  { id: "neumorphism",  group: "soft",      labelKey: "dspSettings.tmplNeu",         previewBg: "#EAECE5" },
  { id: "newyear",      group: "seasonal",  labelKey: "dspSettings.tmplNye",         previewBg: "#0B1326" },
] as const;
export type DisplayTemplate = (typeof DISPLAY_TEMPLATES)[number]["id"];
export const isDisplayTemplate = (v: unknown): v is DisplayTemplate =>
  DISPLAY_TEMPLATES.some((t) => t.id === v);

// Seasonal auto-switch: returns which template should be active today given the
// base template and whether the shop has seasonal auto-switching on.
// `now` is injectable for tests; the display page passes nothing (real clock).
export function resolveSeasonalTemplate(
  base: DisplayTemplate,
  seasonalAuto: boolean,
  now: Date = new Date(),
): DisplayTemplate {
  if (!seasonalAuto) return base;
  const m = now.getMonth() + 1; // 1-based
  const d = now.getDate();
  if (m === 11 && d >= 24) return "blackfriday"; // Nov 24–30 (Nov has 30 days)
  if (m === 12 && d >= 1 && d <= 26) return "christmas"; // Dec 1–26
  if ((m === 12 && d >= 27) || (m === 1 && d <= 7)) return "newyear"; // Dec 27–Jan 7
  return base;
}

// Ticker speed → CSS animation duration in seconds.
export const TICKER_SPEEDS: Record<string, number> = {
  slow: 36,
  normal: 24,
  fast: 14,
};

let lastSent = "";
let timer: ReturnType<typeof setTimeout> | undefined;

export function postDisplay(state: DisplayState) {
  // BroadcastChannel is a browser API — only run on the client side.
  if (typeof window !== "undefined") {
    try {
      const ch = new BroadcastChannel(DISPLAY_CHANNEL);
      ch.postMessage(state);
      ch.close();
    } catch {
      // BroadcastChannel unsupported — same-browser mirroring is simply off.
    }
  }
  // Server copy for other devices: skip unchanged states, coalesce bursts.
  const body = JSON.stringify(state);
  if (body === lastSent) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    lastSent = body;
    fetch("/api/display/state", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body,
    }).catch(() => {
      lastSent = "";
      timer = setTimeout(() => {
        fetch("/api/display/state", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body,
        })
          .then(() => { lastSent = body; })
          .catch(() => {});
      }, 2000);
    });
  }, 150);
}
