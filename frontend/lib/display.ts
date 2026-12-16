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

// The looks the customer screen can wear (and a timed banner can force). The
// ids are validated by the backend (lib/displayLooks.js) and styled in
// app/display/display.css. `group` only organises the picker in Settings.
export const DISPLAY_TEMPLATES = [
  { id: "classic", group: "flat", labelKey: "dspSettings.tmplClassic" },
  { id: "minimal", group: "flat", labelKey: "dspSettings.tmplMinimal" },
  { id: "glass", group: "glass", labelKey: "dspSettings.tmplGlass" },
  { id: "glass-sunset", group: "glass", labelKey: "dspSettings.tmplSunset" },
  { id: "glass-pearl", group: "glass", labelKey: "dspSettings.tmplPearl" },
  { id: "glass-brand", group: "glass", labelKey: "dspSettings.tmplBrand" },
  { id: "glass-festive", group: "glass", labelKey: "dspSettings.tmplFestive" },
  { id: "glass-blackfriday", group: "glass", labelKey: "dspSettings.tmplBf" },
  { id: "neumorphism", group: "soft", labelKey: "dspSettings.tmplNeu" },
  { id: "neumorphism-dark", group: "soft", labelKey: "dspSettings.tmplNeuDark" },
  { id: "neubrutalism", group: "bold", labelKey: "dspSettings.tmplBrutal" },
  { id: "fluent", group: "fluent", labelKey: "dspSettings.tmplFluent" },
  { id: "fluent-light", group: "fluent", labelKey: "dspSettings.tmplFluentLight" },
] as const;
export type DisplayTemplate = (typeof DISPLAY_TEMPLATES)[number]["id"];
export const isDisplayTemplate = (v: unknown): v is DisplayTemplate => DISPLAY_TEMPLATES.some((t) => t.id === v);

// How the product carousel on the idle and M-Pesa-waiting screens moves.
export const DISPLAY_CAROUSELS = [
  { id: "slide", labelKey: "dspSettings.carSlide", hintKey: "dspSettings.carSlideHint" },
  { id: "fade", labelKey: "dspSettings.carFade", hintKey: "dspSettings.carFadeHint" },
  { id: "coverflow", labelKey: "dspSettings.carCover", hintKey: "dspSettings.carCoverHint" },
  { id: "wall", labelKey: "dspSettings.carWall", hintKey: "dspSettings.carWallHint" },
] as const;
export type DisplayCarousel = (typeof DISPLAY_CAROUSELS)[number]["id"];
export const isDisplayCarousel = (v: unknown): v is DisplayCarousel => DISPLAY_CAROUSELS.some((c) => c.id === v);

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
