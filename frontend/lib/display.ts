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
  // When set the display shows this payment QR instead of the item list.
  upiUri?: string | null;
  // M-Pesa STK push: "waiting" tells the customer to check their phone,
  // "paid" celebrates the confirmed payment (see MpesaPrompt / pos/page.tsx).
  mpesa?: "waiting" | "paid" | null;
  thankYou?: boolean;
}

export const DISPLAY_CHANNEL = "nodedr-pos-display";

// Look a timed banner can force on the customer screen (backend validates the
// same ids in routes/banners.js). "classic" is the till's own green screen.
export const DISPLAY_TEMPLATES = [
  { id: "classic", labelKey: "dspSettings.tmplClassic" },
  { id: "glass", labelKey: "dspSettings.tmplGlass" },
  { id: "glass-sunset", labelKey: "dspSettings.tmplSunset" },
  { id: "glass-pearl", labelKey: "dspSettings.tmplPearl" },
  { id: "glass-brand", labelKey: "dspSettings.tmplBrand" },
  { id: "glass-festive", labelKey: "dspSettings.tmplFestive" },
  { id: "glass-blackfriday", labelKey: "dspSettings.tmplBf" },
] as const;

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
    fetch("/api/display/state", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body }).catch(() => {
      lastSent = ""; // retry on the next change
    });
  }, 150);
}
