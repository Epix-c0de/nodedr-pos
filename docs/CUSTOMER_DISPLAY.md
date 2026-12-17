# Customer display — how it works (prompt)

A prompt describing the customer display: what it is, where its data comes
from, how it reacts to every POS action, and which files implement it.

## 1. What the customer display is

A fullscreen, customer-facing screen that shows what the cashier is selling
right now: the current cart (items, quantities, prices, totals), a live
banner ("Happy hour 5-7pm"), the shop's look (one of 8 full themes), the
shop logo/brand tint, a scrolling ticker, and — on the idle screen — a
rotating showcase of the shop's own product photos.

It is reachable two ways:

- **Same browser (the till's own machine).** The POS page (`frontend/app/(app)/pos/page.tsx`)
  mirrors the cart to the display with `postDisplay()` (`frontend/lib/display.ts`)
  over `BroadcastChannel` (`nodedr-pos-display`), so any open `/display` window
  in that browser updates instantly.
- **Any other device (phone, tablet, second PC).** The POS has a
  "Customer display" button → `frontend/components/pos/CustomerDisplayLink.tsx`
  opens a modal with a link like
  `http://<host>/display?key=<32-hex key>`. The backend mints/reads that key
  from `backend/data/display-key`; a window opened with the key polls
  `GET /api/display/state?key=…` once a second (with a `since` sequence
  number to get only changes).

The display page itself is `frontend/app/display/page.tsx` (route `/display`).
Without a `key` it is the same-browser window; with `?key=…` it is a keyed
viewer. `frontend/app/display/layout.tsx` gives the route its own font stack
(Syne / Poppins / Space Mono) and `noindex` metadata.

## 2. Where the data comes from

### 2a. Live cart mirror (from the POS)

The POS pushes a `DisplayState` (fields: `shopName`, `symbol`, `lines[]`,
`subtotal`, `discount`, `tax`, `vat?`, `total`, `mpesa?`, `thankYou?`,
`changeDue?`):

- `lines[]` items: `{ id, name, qty, unit, price, was, total, image }` where
  `price` is the unit price actually charged (wholesale/serial aware),
  `was` is the original selling price, `total = price * qty`.
- `mpesa` is `"waiting"` when an M-Pesa STK prompt is out and `"paid"` once
  the server has confirmed Safaricom's callback (never claimed by the client).
- `changeDue` shows the cash change owed the moment cash is entered.
- The push goes to `BroadcastChannel` immediately, and to the server
  `POST /api/display/state` (authenticated) after a 150 ms coalesce, so a
  burst of edits becomes one update (with a 2 s retry on failure).

Server side (`backend/src/routes/display.js`):

- `POST /api/display/state` (auth required) stores the state in memory with a
  sequence number.
- `GET /api/display/state?key=…` (key required) is the poll endpoint; the
  client passes `?since=<seq>` and gets `{seq, changed, state}` only when
  something changed.
- Product images are served by `GET /api/display/image/:name` (display key or
  session required; file names are validated by `readProductImage`).

### 2b. Idle-screen showcase (no cart)

When the display is idle (no cart lines and not "thank-you"), the page fetches
`GET /api/display/showcase` (keyed or session auth) and renders a rotating
showcase of the shop's own products: products with an image and stock > 0,
discounted items first, at most 12. The payload also carries:

- `symbol`, `brand: { color, logo }`, `whatsapp`, `receiptQr` (defaults from
  shop settings),
- `defaultTheme` (standing `displayTheme` setting; `null` = classic),
- `banner` (the timed banner that is live right now, or `null`),
- v2 display settings: `tagline`, `darkMode`, `tillNumber`,
  `tickerMessages[]`, `tickerSpeed`, `tickerPause`, `mpesaCarouselMode`
  (`showcase` | `pinned`), `mpesaProducts[]`, `mpesaHeading`,
  `thankYouMessage`, `seasonalAuto`.

The showcase is refetched every 30 seconds, so brand/logo/theme/setting
changes and timed-banner changes appear without a reload. JSON fields
(`displayTickerMessages`, `displayMpesaProducts`) are parsed defensively —
a corrupt value degrades to an empty list, never a 500.

### 2c. Timed banners

Banners are rows in `DisplayBanner` (created/edited in Settings →
Customer display → Timed banners; they have a time window, days, optional
date range and an optional theme). `backend/src/lib/banners.js`
(`liveBanner`) picks the active one using the server's clock (TZ matters for
"5pm"). A live banner shows a strip (title, subtitle) across the top of
the screen, and its `theme` (if it is still a known template id) overrides
the standing template while it runs.

## 3. Which screen the display shows

`frontend/app/display/page.tsx` picks one of four state components from the
active theme module (`frontend/app/display/themes/<id>/`), in this order:

| Order | Condition | What is shown |
| --- | --- | --- |
| 1 | key rejected (`403`) | "invalid link" message |
| 2 | `state.thankYou` | `<theme.ThankYou>` — thank-you screen (optional receipt QR, WhatsApp, custom thank-you message) |
| 3 | `state.mpesa` is `"waiting"` or `"paid"` | `<theme.Mpesa>` — M-Pesa prompt status with countdown, the "While you wait…" product carousel and steps |
| 4 | cart has lines | `<theme.Checkout>` — item list with per-line totals and the totals footer (discount, savings, tax/VAT, total), change due |
| 5 | otherwise (idle) | `<theme.Idle>` — showcase rotating through the shop's products, ticker strip, banner, shop header |

Each theme module exports exactly `{ Idle, Checkout, ThankYou, Mpesa }`
(`ThemeModule` in `frontend/app/display/themes/types.ts`). 8 themes ×
4 states = 32 screens.

There is no UPI scan screen any more: the customer display is M-Pesa-first
(Kenya), and the cashier's own UPI QR stays in the POS payment panel.

## 4. How the display reacts to actions

All of these change the pushed `DisplayState` (or the showcase data), so
every open display updates:

- **Add / remove / re-quantity a product** (POS cart table, manual add,
  barcode/camera scan, serial units) → new `lines[]`, `subtotal`,
  `discount`, `tax`, `total`.
- **Change discount, returns, store credit, previous due** → new totals.
- **Pick M-Pesa with an amount due** → `mpesa: "waiting"` → the M-Pesa
  screen appears with the countdown; once Safaricom's callback is confirmed
  server-side (the verified payment id exists), `mpesa: "paid"` and the
  screen celebrates.
- **Enter cash ≥ the total** → `changeDue` set → Checkout shows the change.
- **Finalize a sale / reset the sale** → cart empties; after finalize,
  `thankYou: true` → thank-you screen.
- **Timed banner start/stop** → next showcase refresh (≤30 s).
- **Standing template / v2 setting change, brand color/logo change** →
  next showcase refresh (≤30 s).
- **Idle showcase** → the active theme's `Idle` rotates one product at a
  time every 6 s (each theme styles the transition itself).

## 5. Look (theme) resolution

The effective theme is resolved in `frontend/app/display/page.tsx`:

1. the **live banner's theme**, if a banner is live and its theme is still a
   known template id (stale ids from older versions fall through);
2. otherwise **seasonal auto-switch** (`displaySeasonalAuto` setting, on by
   default) via `resolveSeasonalTemplate()` in `frontend/lib/display.ts`:
   - Black Friday → `blackfriday`, Nov 24–30
   - Christmas → `christmas`, Dec 1–26
   - New Year → `newyear`, Dec 27–Jan 7
   - otherwise the standing template;
3. otherwise the **standing template** (`displayTheme` setting; `classic`
   when unset).

Each theme id maps to a module in `frontend/app/display/themes/` (lazy
registry in `themes/index.ts`; unknown ids fall back to `classic`). The
theme module renders its own markup; shared pieces live in
`frontend/app/display/components/` (`TickerStrip`, `ProductPhoto`,
`WhileYouWaitCarousel`, `CountdownRing`, `MpesaSteps`). Theme tokens and
per-theme colour schemes live in `frontend/app/display/display.css`.

Registering a new theme requires, in sync (ids must match on both sides):

- `frontend/lib/display.ts` → `DISPLAY_TEMPLATES` (+ locale label keys
  `dspSettings.tmpl*` in `frontend/lib/locales/en.ts` and `es.ts`),
- `backend/src/lib/displayThemes.js` → `DISPLAY_THEMES`,
- a module directory `frontend/app/display/themes/<id>/` exporting
  `{ Idle, Checkout, ThankYou, Mpesa }` registered in `themes/index.ts`.

## 6. Files

Frontend:

- `frontend/app/display/page.tsx` — the customer display screen: state
  (BroadcastChannel / keyed poll), showcase fetch (every 30 s), theme
  resolution (banner → seasonal → standing), the four state branches.
- `frontend/app/display/layout.tsx` — route layout: fonts, metadata.
- `frontend/app/display/themes/` — 8 theme modules
  (`classic`, `glass`, `blackfriday`, `christmas`, `fluent`,
  `neubrutalism`, `neumorphism`, `newyear`), each with
  `Idle/Checkout/Mpesa/ThankYou.tsx`.
- `frontend/app/display/themes/index.ts` — registry (`getTheme`), unknown id
  → `classic`.
- `frontend/app/display/themes/types.ts` — `DisplayProps`, `ThemeModule`,
  `ShowcaseItem`, `BannerInfo`, `DisplaySettings`.
- `frontend/app/display/components/` — shared display widgets: `TickerStrip`,
  `ProductPhoto`, `WhileYouWaitCarousel`, `CountdownRing`, `MpesaSteps`.
- `frontend/app/display/display.css` — theme tokens/colour schemes.
- `frontend/lib/display.ts` — `DisplayState`, `DISPLAY_CHANNEL`,
  `postDisplay()` (BroadcastChannel + server push), `DISPLAY_TEMPLATES`,
  `resolveSeasonalTemplate()`, `isDisplayTemplate`, `TICKER_SPEEDS`.
- `frontend/lib/locales/en.ts`, `frontend/lib/locales/es.ts` — `dspSettings`
  template (`tmpl*`), v2 settings, ticker and M-Pesa carousel labels.
- `frontend/app/(app)/pos/page.tsx` — the POS side: the effect that pushes
  the display state on every cart/total/payment change.
- `frontend/app/(app)/settings/DisplayTab.tsx` — Settings → Customer
  display: theme picker with previews, tagline, till number, dark mode,
  seasonal auto, ticker messages, thank-you message, M-Pesa waiting
  carousel, brand colour, logo, receipt QR, WhatsApp, Save
  (PUT /api/settings), timed banners CRUD.
- `frontend/components/pos/CustomerDisplayLink.tsx` — modal with the
  `/display?key=…` link (from `GET /api/display/link`) and viewer count.
- `frontend/test/seasonal.test.ts` — date-window tests for
  `resolveSeasonalTemplate`.

Backend:

- `backend/src/routes/display.js` — display key handling, `POST /state`
  (auth), `GET /state` (key poll), `GET /image/:name`, `GET /showcase`
  (returns the v2 settings), `GET /link`.
- `backend/src/routes/settings.js` — `PUT /settings` (zod schema:
  `displayTheme` from `DISPLAY_THEMES`, plus the v2 display fields).
- `backend/src/routes/banners.js` — banner CRUD; banner theme validated
  against the theme list.
- `backend/src/lib/displayThemes.js` — `DISPLAY_THEMES` whitelist (must
  stay in sync with the frontend list).
- `backend/src/lib/banners.js` — `liveBanner()` time/day/date logic.
- `backend/src/lib/settings.js` — shop settings read for the showcase.
- `backend/src/lib/productImages.js` — product image validation/serving.
- `backend/prisma/schema.prisma` — `ShopSettings.displayTheme` + the v2
  display columns (`displayTagline`, `displayDarkMode`,
  `displayTillNumber`, `displayTicker*`, `displayMpesa*`,
  `displayThankYouMessage`, `displaySeasonalAuto`), `DisplayBanner`.
- `backend/data/display-key` — runtime display key (32 hex; generated if
  missing).

Related docs: `docs/POS_CHECKOUT_UPGRADES.md`, `docs/DISPLAY_CMS.md`.
