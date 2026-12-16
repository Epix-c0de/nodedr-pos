# Customer display CMS — build plan (Puck)

**Status: PLAN ONLY — nothing below is implemented yet.**
Decisions agreed 2026-12-16. Read this before starting the work.

A visual, drag-and-drop builder for the customer display screen (`/display`): the shop
owner lays out the screen from ready-made blocks, and the display renders the saved layout.

---

## Decisions (agreed)

| Question | Decision |
|---|---|
| Editor library | **Puck** — `@puckeditor/core` (MIT, ~13.9k stars) |
| Where the builder lives | **Fullscreen route `/display/builder`**, admin only, linked from Settings → Customer display |
| What happens with no saved layout | **Keep today's built-in screen as the fallback** (and as "Reset to default") |

### Why Puck and not Craft.js

| | Puck (`puckeditor/puck`) | Craft.js (`prevwaa/craft.js`) |
|---|---|---|
| License / stars | MIT · ~13.9k | MIT · ~3.2k |
| What you get | A complete visual editor component | A state library only |
| Drag & drop UI | Built in — palette, canvas, inspector, undo/redo | You build the entire editing UI |
| Integration | `<Puck>` to edit, `<Render>` to show | `useNode` / `useEditor` + your own chrome |
| React 19 / Next 16 | Supports React 18/19 | React 18.2 baseline |

Craft.js would mean hand-writing the expensive part (drag handles, palette, inspector,
undo history). Puck ships it. Puck's optional "Puck Cloud" backend is irrelevant here —
we keep our own SQLite + Express API.

Install: `npm i @puckeditor/core` (frontend only).

---

## Ground rules (non-negotiable)

- **Additive migrations only.** Never edit an existing migration, never drop a column.
  Existing naming: `backend/prisma/migrations/<timestamp>_<name>/migration.sql`
  (later timestamps than `20261216120000_display_theme`).
- **Money is computed server-side.** Blocks *display* prices from
  `/api/display/showcase`; they never calculate, never trust anything from the browser.
- **The stored layout JSON can only select components from our whitelist.** No raw
  HTML, no `eval`, no arbitrary remote URLs inside the JSON — otherwise the database
  becomes a script-injection vector for anyone who can write to it.
- **Secrets never reach the display page.** Only what `/api/display/showcase` already
  returns, plus the layout.
- Keep the licence/copyright notices. Do not use Settings → Updates → "Update now"
  (it installs the upstream images and wipes these changes).
- Region rules stay keyed on KES for this shop (`lib/region.js` / `frontend/lib/region.ts`).

---

## Phase 1 — Foundation (no visible change)

Backend, additive:

- Migration `2026xxxx_display_layout` creating one table, e.g.

  ```sql
  CREATE TABLE "DisplayLayout" (
    "id" INTEGER PRIMARY KEY DEFAULT 1,
    "name" TEXT,
    "layout" TEXT NOT NULL,      -- Puck data JSON
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  ```

  Single row (id = 1), same idea as `ShopSettings`. Mirror it in `prisma/schema.prisma`
  and run `npx prisma validate`.

- API:
  - `GET /api/display/layout` — public, `keyOrAuth` like `/api/display/showcase`
  - `PUT /api/display/layout` — `requireAuth` + `requireAdmin`, body = Puck JSON,
    size-capped (e.g. 256 KB), stored as-is
  - `DELETE /api/display/layout` — resets to the built-in screen
  - `showcase` gains `layout: <json or null>`

- Frontend: `ShopSettings`/types untouched; only the showcase response type grows.

Nothing renders differently yet — safe to ship on its own.

## Phase 2 — Block library + renderer

New `frontend/lib/displayBlocks.tsx` (name flexible) holding the **Puck config**:

| Block | Reads | Notes |
|---|---|---|
| `Heading`, `Text` | props | static copy, editable in the inspector |
| `BrandHeader` | showcase `brand`, shop name, date | logo + name + clock |
| `BannerStrip` | showcase `banner` | title/subtitle while `lib/banners.js` says it is live |
| `ProductShowcase` | showcase `items` | rotating offers, current price + struck-through `was` |
| `PriceBoard` | showcase `symbol` | big number + currency |
| `CartSummary` | live display state (BroadcastChannel) | subtotal/discount/total/lines |
| `LastSale` | `completedSale` state | invoice no. + amount after a sale |
| `ThankYou` | `receiptQr` | post-sale screen + receipt QR |
| `WhatsAppCta` | showcase `whatsapp` | hidden when null |
| `Countdown` | props + clock | happy-hour style timer |
| `Columns`, `Spacer`, `Divider` | — | layout only |

- Blocks take their data from a `DisplayDataProvider` context that wraps the page —
  the same state `/display` already holds. **Blocks are pure renderers.**
- `/display` logic: `layout ? <Render config={...} data={layout} /> : <current screen/>`.
  The current screen stays in the tree as the fallback (also what "Reset" restores).
- Theme/background: the standing template (`ShopSettings.displayTheme`) or a live
  banner's theme paints the canvas; blocks sit on top of it.

## Phase 3 — The builder

- Route `frontend/app/display/builder/page.tsx` (admin-only gate — the existing
  `AuthGate` allows `/display`, so the builder needs an explicit role check).
- `<Puck config data onPublish={save}>` with:
  - **left** — palette of the blocks above
  - **centre** — canvas, preview framed at 1920×1080
  - **right** — inspector (Puck's own fields: text, colour, select, boolean, number)
  - **top** — Save (`PUT /api/display/layout`), Preview, Reset to default (`DELETE`)
- Load with `next/dynamic` so Puck never enters the POS bundle.
- Entry point: a button on Settings → Customer display ("Open screen builder").

## Phase 4 — Polish (optional)

- Starter presets: *classic*, *promotional*, *minimal* (seed the editor, not the DB).
- Per-block visibility rules: "only while the cart is empty" / "only after a sale".
- Standing template becomes the canvas background picker inside the builder.
- Duplicate layout, layout name, last-updated stamp in the UI.

---

## Risks / watch-outs

- **Bundle size** — Puck is heavy; keep it off `/display` and off the POS via dynamic import.
- **Display is read-only** — never add a block that writes or that renders unsanitised HTML.
- **Layout drift** — if a block is removed later, saved layouts referencing it must
  degrade to "unknown block skipped", not crash the screen.
- **Auth** — `/display` is public by key; `/display/builder` must not be.
- **Tests** — add coverage for the layout routes (GET/PUT/DELETE, size cap, admin-only)
  alongside the existing 116 backend tests; frontend keeps its 43.

## Current state at time of writing (for whoever picks this up)

- Standing template (`displayTheme`) work was written and validated locally but was
  **still awaiting the backend test run** before commit/deploy — check `git log` first.
- Live shop: `epix`, Nyeri, KES/KSh; server `epix@192.168.1.30`, repo `~/nodedr-pos`,
  frontend `:1994`, backend internal only (reached through the frontend `/api` proxy).
- Banner themes are defined twice and must stay in sync:
  `backend/src/lib/displayThemes.js` ↔ `frontend/lib/display.ts` (`DISPLAY_TEMPLATES`).
- Known open items unrelated to this plan: Cloudflare deploy token, public HTTPS for the
  M-Pesa callback, stale `FRONTEND_ORIGIN` in the server `.env`, Phase 4 eTIMS (plan-only
  until approved).

## First steps when starting

1. `git log --oneline -3` — confirm the standing-template work is committed/deployed.
2. `npm i @puckeditor/core` in `frontend/`.
3. Write migration + schema + the three layout routes (Phase 1) and ship it alone.
4. Then the block library, then the builder route.
