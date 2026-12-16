# POS checkout upgrades — build plan

**Status: PLAN ONLY — nothing below is implemented yet.**
Decisions recorded 2026-12-16. Read this before starting the work.

---

## Summary of features requested

| # | Feature | Priority | Area |
|---|---|---|---|
| 1 | Phone field: auto-format 07/01/7… → `0712 345 678` + Safaricom/Airtel badge | High | Checkout screen |
| 2 | M-Pesa prompt: show phone, countdown, Resend, clear failure reasons (PIN, cancelled, insufficient) | High | Checkout screen / MpesaPrompt |
| 3 | Split payment: part cash + part M-Pesa on one bill | High | Checkout logic + DB |
| 4 | Pay by M-Pesa code: type confirmation code (e.g. `QGH7XK2LMN`) | High | Checkout screen |
| 5 | Quick-cash buttons: 50, 100, 200, 500, 1000, Exact + large "Change: KSh 80" | High | Checkout screen |
| 6 | Hold & resume bills: park a sale, serve next, resume later | Medium | Checkout + DB |
| 7 | Customer search while typing: by name/phone, show debt balance | Medium | Checkout + API |
| 8 | Keyboard shortcuts + bigger Pay button (touch-friendly) | Medium | Checkout screen |
| 9 | Send receipt by WhatsApp: one tap after payment | Medium | Checkout + existing share |
| 10 | Minimise +254 entry (assume Kenya) | Low | Phone field |
| 11 | Credit feature: "park on credit" — items leave stock, customer owes, double-check on return | Medium | Customers + checkout |
| 12 | Finish customer display settings (carousel in idle, Christmas liquid-glass theme) | Low | Display screen |

---

## Ground rules (non-negotiable)

- **Additive migrations only.** Never edit an existing migration, never drop a column.
- **Money is computed server-side.** The checkout screen *displays* amounts from `settleBill` (which mirrors `backend/src/lib/checkout.js`); it never calculates and never trusts the browser.
- **Secrets never reach the browser.** `lib/secretBox.js` only.
- **KRA PIN structural check only:** `^[A-Z]\d{9}[A-Z]$`.
- Keep licence/copyright notices. Do not use Settings → Updates → "Update now".
- Region rules keyed on KES (`lib/region.js`, `frontend/lib/region.ts`) — don't break India/Spain.
- All new DB columns nullable (or have safe defaults) so existing shops upgrade without data loss.
- Test counts must stay: **116 backend**, **43 frontend**.

---

## Current state (what already exists)

| Feature | Where | Notes |
|---|---|---|
| M-Pesa STK push | `MpesaPrompt.tsx`, `backend/src/routes/mpesa.js` | Initiate → poll `/status/:id` → `paid` object carries `id, amount` |
| Phone field | `pos/page.tsx` lines 680-690 | Plain `<Field>`, no formatting, no operator badge |
| Customer search | `lookupCustomer()` in `pos/page.tsx` | Manual button only, no live search, no debt shown |
| Credit limit per customer | `CustomerTerms.tsx`, `customers.js` | `creditLimit` column, `totalDue` balance |
| Store credit in checkout | `settle.ts`, `checkout.js` | `useCredit` checkbox, spends credit before cash |
| WhatsApp receipt | `ShareActions.tsx` → `/api/payments/share/:id` | Opens WhatsApp with signed PDF link |
| Split payment | ❌ | Only one `paymentMethod` per sale today |
| M-Pesa confirmation code | ❌ | Not captured |
| Quick-cash buttons | ❌ | Cash amount typed manually |
| Hold/resume bills | ❌ | No parked-sale concept |
| Keyboard shortcuts | ❌ | Only modal-specific `Esc` / `Enter` |
| Carousel on display | ❌ | Showcase rotates products; no manual carousel |
| Christmas theme | ❌ | 7 themes exist; `glass-festive` is red/green but not "liquid glass" |

---

## Phase 1 — Phone field + M-Pesa prompt hardening (high)

### 1.1 Phone input component (`frontend/components/pos/PhoneField.tsx`)

- Accept: `07…`, `01…`, `7…` (9 digits after leading 0/7)
- Live format while typing: `0712 345 678` (groups of 4-3-3)
- On blur: normalise to **`07XXXXXXXXX`** (10 digits, leading 0) for the API
- Small badge next to field:
  - `070–079`, `010–019` → "Safaricom" (green)
  - `073–079` overlaps — treat `073/074/075` as Safaricom per current Kenyan ranges
  - `010–019` → "Airtel" (red)
  - Others → "Unknown" (grey)
- **Minimise +254:** never ask for country code; assume Kenya for KES shops (region check)

### 1.2 M-Pesa prompt (`MpesaPrompt.tsx` — replace)

New UI states:

| State | Shows |
|---|---|
| Idle | **Send to 0712 345 678** (formatted) — primary button |
| Waiting | **Sent to 0712 345 678** · ⏳ `01:47` countdown (from `Ttl` / 60s default) · **Resend** button (disabled first 30s) |
| Failed | **Failed: Wrong PIN** / **Cancelled by customer** / **Insufficient funds** · **Resend** · **Pay cash instead** |

Backend already returns `resultCode` + `resultDesc` in the callback (see `mpesa.js` lines 42, 54). Map Safaricom codes to human text:

| ResultCode | Meaning | Display |
|---|---|---|
| 1 | Wrong PIN | "Wrong PIN — please try again" |
| 1032 | Cancelled | "Cancelled by customer" |
| 1037 / 1001 | Insufficient funds | "Not enough money in M-Pesa" |
| 1022 / 1023 / 1024 | Timeout/Expired | "Request expired — tap Resend" |
| other | Generic | `resultDesc` or "M-Pesa failed" |

---

## Phase 2 — Split payment + M-Pesa code + quick-cash (high)

### 2.1 Data model (additive migration)

```sql
-- One row per tender on a sale. Replaces single paymentMethod on Invoice.
CREATE TABLE "InvoicePayment" (
  "id"         INTEGER PRIMARY KEY AUTOINCREMENT,
  "invoiceId"  INTEGER NOT NULL REFERENCES "Invoice"("id") ON DELETE CASCADE,
  "method"     TEXT NOT NULL,              -- 'CASH' | 'MPESA' | 'CARD' | 'UPI' | 'CREDIT' | 'MPESA_CODE'
  "amount"     REAL NOT NULL,              -- positive
  "reference"  TEXT,                       -- mpesaReceipt, mpesaCode, cardAuthCode, etc.
  "createdAt"  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- On Invoice: keep paymentMethod for backward compat (last method used),
-- but compute totals from InvoicePayment in checkout.js.
```

- Backward-compatible: existing invoices get one `InvoicePayment` row on first read.
- `checkoutSchema` accepts `payments: { method, amount, reference? }[]` (sum must = `collectTotal`).
- `settleBill` (frontend & backend) allocates the *pool* across methods: goods → old due → change.

### 2.2 Checkout screen — payment builder

Below the total, a **Payment methods** card:

```
┌────────────────────────────────────────┐
│ Payment methods          Total KSh 1,350│
├────────────────────────────────────────┤
│  CASH       [ 500 ]  [ 1000 ]  [ Exact ]│
│  MPESA      [ 350 ]  [ Send STK ]       │
│  MPESA CODE [ ___________ ]  [ Add ]    │
├────────────────────────────────────────┤
│  Change: KSh 150  (large, green)       │
└────────────────────────────────────────┘
```

- **Quick-cash buttons**: 50, 100, 200, 500, 1000, **Exact** (fills remaining).
- Each method shows its *allocated* amount; sum updates live.
- **Change** = cash tendered − cash portion of `collectTotal` (never negative).
- "Pay" button enabled when sum ≥ `collectTotal` AND all STK prompts are `paid` (or code entered).
- **M-Pesa code flow**: method = `MPESA_CODE`, amount = typed, reference = code (e.g. `QGH7XK2LMN`). Backend verifies the code exists in `MpesaPayment` with status `PAID` and unused, then marks it `USED_ON_INVOICE`.

### 2.3 Backend changes

- `checkoutSchema` → `payments: z.array(z.object({ method: z.enum([...]), amount: z.number().positive(), reference: z.string().optional() })).min(1)`
- `performCheckout`: iterate `payments`, create `InvoicePayment` rows, validate each:
  - `MPESA`: `mpesaPaymentId` must exist, status `PAID`, amount exact, not already used
  - `MPESA_CODE`: lookup by `mpesaReceipt` (the code), status `PAID`, amount exact, mark used
  - `CASH`: no extra validation
- `settleBill` logic unchanged — pool = sum of all tendered amounts.

---

## Phase 3 — Hold & resume bills (medium)

### 3.1 Data model (additive migration)

```sql
CREATE TABLE "HeldSale" (
  "id"           INTEGER PRIMARY KEY AUTOINCREMENT,
  "userId"       INTEGER NOT NULL REFERENCES "User"("id"),
  "shopId"       INTEGER NOT NULL,
  "cart"         TEXT NOT NULL,          -- JSON: lines[], customerId?, customerName?, customerPhone?, notes?
  "holdName"     TEXT,                   -- optional label: "table 3", "lady in red"
  "createdAt"    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt"    DATETIME                -- optional auto-cleanup (e.g. 24h)
);
```

### 3.2 UI

- **Hold** button (bottom-left, next to Pay): saves cart + customer + notes → `HeldSale`, clears screen.
- **Held bills** badge (top bar) shows count; tap → modal list with `holdName`, time, subtotal, customer.
- Tap a held bill → **Resume** (loads cart, customer, scroll position) or **Delete**.
- Keyboard shortcut: `Ctrl+H` = hold, `Ctrl+Shift+H` = open held list.

---

## Phase 4 — Live customer search + debt badge (medium)

### 4.1 New endpoint

`GET /api/customers/search?q=...&limit=8` → `{ id, name, phone, totalDue, creditLimit, priceLevel }[]`

- Debounced 200ms, min 2 chars.
- Shows in a dropdown under the phone field while typing.
- Each row: `Name  •  0712 345 678  •  Due: KSh 1,200 / Limit: 5,000` (red if over limit).

### 4.2 Checkout integration

- Phone field on focus/keyup → search.
- Click row → fills phone, name, loads credit limit, sets `dueToClear = min(totalDue, collectTotal)`.
- If customer has `creditLimit` and `useCredit` checkbox appears (existing logic).

---

## Phase 5 — Keyboard shortcuts + touch pay button (medium)

| Shortcut | Action |
|---|---|
| `F1` / `Ctrl+1` | Focus product search |
| `F2` / `Ctrl+2` | Focus phone field |
| `F3` | Focus cash amount / quick-cash |
| `F4` | Open M-Pesa prompt |
| `F5` | Open held bills |
| `F8` | Pay (if enabled) |
| `Esc` | Close modal / clear search |
| `Enter` on last line | Jump to payment |

- **Pay button**: `min-height: 64px`, `font-size: 1.125rem`, full-width on mobile, bottom-fixed on desktop.
- All shortcuts disabled while any `<input>`/`<textarea>` focused (except `Esc`).

---

## Phase 6 — WhatsApp receipt one-tap (medium)

- Already have `ShareActions.tsx` → `/api/payments/share/:invoiceId?phone=...`
- After successful checkout (`completedSale` state), show a **green toast** with **WhatsApp** button:
  - Pre-fills `phone` from `customerPhone` (normalised to `2547…`)
  - Opens `whatsappUrl` in new tab
  - Auto-dismisses after 10s

---

## Phase 7 — "Park on credit" workflow (medium)

**Use case:** Customer takes items now, promises to pay later. Shopkeeper wants stock reduced immediately, but the sale is *not finalised* — it's a **draft credit sale** that can be reviewed/confirmed when the customer returns.

### 7.1 Data model (additive migration)

```sql
CREATE TABLE "CreditDraft" (
  "id"           INTEGER PRIMARY KEY AUTOINCREMENT,
  "customerId"   INTEGER NOT NULL REFERENCES "Customer"("id"),
  "userId"       INTEGER NOT NULL REFERENCES "User"("id"),
  "lines"        TEXT NOT NULL,          -- JSON: [{ productId, qty, price, was, image }]
  "subtotal"     REAL NOT NULL,
  "discount"     REAL NOT NULL DEFAULT 0,
  "tax"          REAL NOT NULL DEFAULT 0,
  "total"        REAL NOT NULL,
  "notes"        TEXT,
  "status"       TEXT NOT NULL DEFAULT 'OPEN',  -- OPEN | CONFIRMED | CANCELLED
  "confirmedAt"  DATETIME,
  "invoiceId"    INTEGER REFERENCES "Invoice"("id"), -- set on CONFIRMED
  "createdAt"    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

- Stock is **reserved** (not deducted) while `OPEN` — use existing batch allocation with a `reservedQty` column on `ProductBatch` (additive) or a separate `StockReservation` table.
- When customer returns: **Credit drafts** list in Customers page → open → **Confirm** (runs normal checkout with `paymentMethod: CREDIT`, creates `Invoice`, deducts stock) or **Cancel** (releases reservation).

### 7.2 UI

- Checkout screen: **Park on credit** button (next to Hold) — only enabled if a customer with `creditLimit > 0` is selected.
- Customers page: new "Credit drafts" tab/badge showing open drafts for that customer.
- Double-check screen: shows items, prices, customer limit/balance — one click **Confirm & print**.

---

## Phase 8 — Display screen: carousel + Christmas liquid-glass (low)

### 8.1 Carousel in idle mode

- New `DisplayCarousel` block (for the CMS, Phase 1 of `DISPLAY_CMS.md`):
  - Admin uploads N images (product promos, banner ads) in Settings → Customer display.
  - Each slide: image + optional headline + subtext + CTA ("Ask about this!").
  - Auto-advance every 8s, pause on hover, dots indicator.
  - Shown **only when cart is empty** (idle), full-screen behind the product showcase.

### 8.2 Christmas liquid-glass theme

- New theme id: `glass-christmas` (add to `DISPLAY_THEMES` + `DISPLAY_TEMPLATES`).
- CSS: animated aurora gradient (`@keyframes aurora`) + `backdrop-filter: blur(24px)` + subtle snow particles (CSS-only, no JS).
- Palette: deep emerald `#064e3b` → crimson `#7f1d1d` → gold `#92400e`.
- Selectable in **standing template** picker and **banner** template dropdown.
- Auto-enable: if `displayTheme === 'glass-christmas'` AND date in `[Dec 1, Dec 26]`, display uses it even if standing is `classic` (opt-out in settings).

---

## Migration order (all additive)

| # | Migration name | Tables/columns |
|---|---|---|
| 1 | `2026xxxx_invoice_payments` | `InvoicePayment` table |
| 2 | `2026xxxx_held_sales` | `HeldSale` table |
| 3 | `2026xxxx_credit_drafts` | `CreditDraft` + `StockReservation` (or `ProductBatch.reservedQty`) |
| 4 | `2026xxxx_display_carousel` | `DisplayCarouselSlide` (images, order, headline, subtext, cta, active) |
| 5 | `2026xxxx_theme_christmas` | Add `glass-christmas` to `DISPLAY_THEMES` (code only, no DB) |

> Each migration gets a unique timestamp > `20261216120000`. Run `prisma migrate dev` locally, commit the folder, `prisma migrate deploy` on server.

---

## API endpoints to add/change

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/customers/search` | `requireAuth` | Live customer search (q, limit) |
| POST | `/api/held-sales` | `requireAuth` | Hold current cart |
| GET | `/api/held-sales` | `requireAuth` | List held sales for user |
| POST | `/api/held-sales/:id/resume` | `requireAuth` | Load held sale into cart |
| DELETE | `/api/held-sales/:id` | `requireAuth` | Discard held sale |
| POST | `/api/credit-drafts` | `requireAuth` | Park on credit |
| GET | `/api/credit-drafts` | `requireAuth` | List open drafts (filter by customer) |
| POST | `/api/credit-drafts/:id/confirm` | `requireAuth` + `requirePerm('customers')` | Finalise → Invoice |
| DELETE | `/api/credit-drafts/:id` | `requireAuth` | Cancel draft |
| GET/POST | `/api/display/carousel` | keyOrAuth / admin | CRUD carousel slides |

---

## Frontend files to create/modify (high-level)

| File | Change |
|---|---|
| `components/pos/PhoneField.tsx` | **New** — formatted input + operator badge |
| `components/pos/MpesaPrompt.tsx` | **Replace** — countdown, resend, failure reasons |
| `components/pos/PaymentBuilder.tsx` | **New** — split payment UI, quick-cash, M-Pesa code |
| `components/pos/HeldBillsModal.tsx` | **New** — list/resume/delete held sales |
| `components/pos/CreditDraftModal.tsx` | **New** — park on credit + confirm screen |
| `app/(app)/pos/page.tsx` | Integrate above, keyboard shortcuts, bigger Pay button |
| `lib/settle.ts` | Extend for multi-tender `payments[]` array |
| `hooks/useHeldSales.ts` | **New** — CRUD held sales |
| `hooks/useCreditDrafts.ts` | **New** — CRUD credit drafts |
| `lib/displayBlocks.tsx` (CMS Phase 2) | Add `Carousel`, `ChristmasTheme` blocks |
| `lib/displayThemes.ts` | Add `glass-christmas` + auto-date logic |
| `backend/src/routes/invoices.js` | Accept `payments[]`, create `InvoicePayment` rows |
| `backend/src/routes/mpesa.js` | Add `verifyCode(receipt)` for M-Pesa code flow |
| `backend/src/routes/customers.js` | Add `/search` endpoint |
| `backend/src/routes/heldSales.js` | **New** — hold/resume CRUD |
| `backend/src/routes/creditDrafts.js` | **New** — park/confirm/cancel |
| `backend/src/routes/display.js` | Add `/carousel` endpoint |

---

## Test scenarios to cover

| Area | Cases |
|---|---|
| Phone field | `712345678` → `0712 345 678` (Safaricom), `0112345678` → `0112 345 678` (Airtel), invalid length rejects |
| M-Pesa prompt | Shows formatted phone; countdown ticks; Resend disabled 30s; failure maps codes to text |
| Split payment | Cash 500 + M-Pesa 850 = 1350; change = 150; Pay disabled until STK paid |
| M-Pesa code | Typing `QGH7XK2LMN` adds `MPESA_CODE` tender; backend verifies unused PAID payment |
| Quick-cash | Buttons add to cash tender; Exact fills remainder; Change updates live |
| Hold/resume | Hold saves cart+customer; Resume restores exact state; multiple held bills work |
| Customer search | Debounced, shows due/limit, click fills fields, `dueToClear` set |
| Keyboard shortcuts | All mapped keys work; disabled in inputs; Pay button triggers checkout |
| WhatsApp receipt | Toast appears after sale; button opens correct URL with phone |
| Credit draft | Park reserves stock; Confirm creates Invoice + deducts stock; Cancel releases |
| Carousel | Images upload, order, show in idle display; pause on hover |
| Christmas theme | Auto-activates Dec 1–26; liquid glass CSS renders; selectable manually year-round |

---

## Risks / watch-outs

- **Split payment + M-Pesa:** STK prompt is per-amount. If customer pays part cash, the M-Pesa prompt amount = M-Pesa portion only. The prompt component must receive `amount` prop (already does).
- **M-Pesa code reuse:** a confirmation code can only be used once. Backend must mark `MpesaPayment.usedOnInvoiceId` atomically.
- **Stock reservation for credit drafts:** must not double-count with real sales. Use a separate `reservedQty` on batches, or a `StockReservation` table with `expiresAt` (cleanup job).
- **Held sales on logout:** `HeldSale.userId` ties to cashier; on login, show *their* held bills only.
- **Keyboard shortcuts on touch:** only apply when a hardware keyboard is detected (`window.matchMedia("(pointer: fine)")`).
- **Display carousel + CMS:** the carousel block will be the first real CMS block — build it after `DISPLAY_CMS.md` Phase 1 (layout table) lands.
- **Christmas theme performance:** CSS-only snow/aurora — no `requestAnimationFrame`, no particles library. `prefers-reduced-motion` must disable animation.

---

## First steps when starting

1. **Phase 1 (Phone + M-Pesa prompt)** — isolated, no DB changes, safe to ship first.
   - `PhoneField.tsx` + swap into `pos/page.tsx`
   - Rewrite `MpesaPrompt.tsx` with countdown/resend/failure map
   - Test on device (touch keyboard, formatting)

2. **Phase 2 (Split payment + quick-cash + M-Pesa code)** — needs `InvoicePayment` migration.
   - Migration + `prisma migrate dev`
   - `PaymentBuilder.tsx` + integrate into checkout
   - Backend `invoices.js` + `mpesa.js` (verify code)

3. **Phase 3 (Hold/resume)** — `HeldSale` migration + modal + shortcuts.

4. **Phase 4 (Customer search)** — `/api/customers/search` + dropdown.

5. **Phase 5 (WhatsApp toast + keyboard + big Pay)** — small wins.

6. **Phase 6 (Credit drafts)** — `CreditDraft` + stock reservation + confirm flow.

7. **Phase 7 (Display carousel + Christmas)** — after `DISPLAY_CMS.md` Phase 1, add `Carousel` block and `glass-christmas` theme.

---

## Related docs

- `docs/DISPLAY_CMS.md` — visual builder for the display screen (carousel is a block)
- `docs/SHOP_UPGRADES.md` — existing credit limit, wholesale, break-bulk, expenses
- `backend/src/lib/checkout.js` — server-side settlement (source of truth for `settle.ts`)
- `backend/src/routes/mpesa.js` — STK push, callback, status polling
- `frontend/lib/settle.ts` — client mirror of checkout math (must stay in sync)
- `frontend/components/pos/ShareActions.tsx` — WhatsApp receipt (reuse for toast)

---

## Out of scope (for now)

- M-Pesa B2C (payouts to customer) — different API, different use case.
- Loyalty points redemption in split payment — points are a *discount*, not a tender.
- Multi-currency tills — region is per-shop (KES/INR/EUR).
- Offline-first POS — requires service worker + IndexedDB sync (major architecture change).
