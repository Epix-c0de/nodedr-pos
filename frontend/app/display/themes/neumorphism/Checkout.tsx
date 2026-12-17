"use client";

import { BannerStrip } from "../../components/BannerStrip";
import { DisplayHeader } from "../../components/DisplayHeader";
import { Photo } from "../../components/Photo";
import { TickerStrip } from "../../components/TickerStrip";
import { discountPct, savingsTotal, tillLabel, unitCount } from "../shared";
import type { DisplayProps } from "../types";

/**
 * Neumorphism Live Checkout — reference: customer_display_neumorphism_live_checkout_bill.
 *
 * Layout: Horizontal "Just Added" spotlight bar on top, then 7/5 split:
 * - Left 7: Itemized basket with neu-raised/neu-raised-sm alternating rows
 * - Right 5: Tactile totals well (neu-raised) + payment well (neu-inset)
 */
export function Checkout({ state, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const lines = state.lines;
  const latest = lines[lines.length - 1];
  const units = unitCount(state);
  const saved = savingsTotal(state);
  const taxRate = state.subtotal > 0 ? Math.round((state.tax / state.subtotal) * 1000) / 10 : 0;

  return (
    <main className="min-h-dvh bg-light-surface text-light-on-surface antialiased flex flex-col gap-gutter-lg p-gutter-lg max-w-screen-2xl mx-auto">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="top-ticker-wrap overflow-hidden rounded-full bg-light-primary-container text-light-on-primary-container py-gutter-sm px-gutter-md neu-raised-sm"
        itemClass="text-light-on-primary"
        itemVariantClass="text-light-on-primary-container"
      />

      <header className="flex items-center justify-between gap-gutter-md px-gutter-xs">
        <div className="flex items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-md bg-light-surface neu-raised-sm flex items-center justify-center" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="3" y="3" width="8" height="8" rx="2" fill="var(--color-light-primary)" />
              <rect x="13" y="3" width="8" height="8" rx="4" fill="var(--color-light-secondary)" />
              <rect x="3" y="13" width="18" height="8" rx="2" fill="var(--color-light-primary-container)" />
            </svg>
          </div>
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">{shopName}</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">Neighborhood Pantry &amp; Goods</p>
          </div>
        </div>

        <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm bg-light-surface neu-inset rounded-full">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-success" role="status" aria-label="Live sync active" />
          <span className="font-label text-label-sm text-light-on-surface-variant">{tillLabel(settings.tillNumber).replace("·", "").trim()}Live Checkout</span>
        </div>
      </header>

      {/* Horizontal "Just Added" Spotlight Hero Bar */}
      <section aria-label="Just added item spotlight">
        <article className="bg-light-surface neu-raised rounded-xl p-gutter-lg flex flex-col lg:flex-row items-center justify-between gap-gutter-lg">
          <div className="flex items-center gap-gutter-lg">
            <div className="p-gutter-xs rounded-md bg-light-surface neu-inset shrink-0">
              <Photo
                src={imageSrc(latest.image)}
                name={latest.name}
                className="w-28 h-28 object-cover rounded-sm"
                fallbackClassName="w-28 h-28 rounded-sm bg-light-surface text-light-on-surface-variant font-display text-display-md"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center gap-gutter-sm">
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-light-secondary-container text-light-on-secondary-container rounded-full">
                  <span className="material-symbols-outlined text-light-on-secondary-container" aria-hidden="true">bolt</span>
                  <span className="font-label text-label-sm uppercase">Just Added</span>
                </span>
                {discountPct(latest.price, latest.was) > 0 && (
                  <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-success-container text-on-success-container rounded-full">
                    Happy Hour -{discountPct(latest.price, latest.was)}%
                  </span>
                )}
              </div>
              <h3 className="font-display text-display-md text-light-on-surface">{latest.name}</h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {latest.unit ? `Per ${latest.unit}` : "Item"} · {latest.qty} × {money(latest.price)} each
                {latest.was > latest.price && ` (Was ${money(latest.was)})`}
              </p>
            </div>
          </div>

          <div className="px-gutter-lg py-gutter-md rounded-lg bg-light-surface neu-inset text-right shrink-0">
            <span className="font-label text-label-sm text-light-on-surface-variant block uppercase">Line Total</span>
            <span className="font-mono text-display-md text-light-primary tabular-nums">{money(latest.total)}</span>
          </div>
        </article>
      </section>

      {/* Dual-Pane Below: Left 7 cols Basket, Right 5 cols Inset Totals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg flex-1 items-stretch">
        {/* Left 7 cols: Itemized Basket */}
        <section className="lg:col-span-7 flex flex-col" aria-label="Itemized checkout bill">
          <article className="bg-light-surface neu-raised rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-md flex-1">
            <header className="flex items-center justify-between gap-gutter-md pb-gutter-sm">
              <h3 className="font-headline text-headline-md text-light-on-surface">Your Basket</h3>
              <span className="font-mono text-label-sm px-gutter-md py-gutter-xs bg-light-surface neu-inset rounded-full text-light-primary tabular-nums">
                {lines.length} items · {units} units
              </span>
            </header>

            <ul className="flex flex-col gap-gutter-sm flex-1">
              {lines.map((l, idx) => {
                const off = discountPct(l.price, l.was);
                const isLatest = idx === lines.length - 1;
                return (
                  <li
                    key={l.id}
                    className={`px-gutter-md py-gutter-sm rounded-md flex items-center justify-between gap-gutter-md ${
                      isLatest ? "bg-light-surface neu-inset" : "bg-light-surface neu-raised-sm"
                    }`}
                  >
                    <div className="flex items-center gap-gutter-md">
                      <Photo
                        src={imageSrc(l.image)}
                        name={l.name}
                        className="w-12 h-12 shrink-0 object-cover rounded-sm"
                        fallbackClassName="w-12 h-12 shrink-0 rounded-sm bg-light-surface text-light-on-surface-variant font-title text-title-md"
                      />
                      <div>
                        <span className="font-title text-title-md text-light-on-surface block">{l.name}</span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {l.qty} × {money(l.price)}{off > 0 ? ` (Was ${money(l.was)})` : ""}
                        </span>
                      </div>
                    </div>
                    <span className={`font-mono text-mono-md tabular-nums ${off > 0 ? "text-light-primary" : "text-light-on-surface"}`}>
                      {money(l.total)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </article>
        </section>

        {/* Right 5 cols: Tactile Totals & Payment Well */}
        <section className="lg:col-span-5 flex flex-col gap-gutter-lg" aria-label="Totals and payment summary">
          <div className="bg-light-surface neu-raised rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-lg flex-1">
            <div className="p-gutter-lg rounded-lg bg-light-surface neu-inset flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-light-on-surface-variant">Subtotal</span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">{money(state.subtotal)}</span>
              </div>
              {state.discount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-light-on-surface-variant">Basket Discount</span>
                  <span className="font-mono text-mono-md text-on-success-container tabular-nums">-{money(state.discount)}</span>
                </div>
              )}
              {state.tax > 0 && (
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-light-on-surface-variant">Tax {taxRate > 0 ? `(${taxRate}%)` : ""}</span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">{money(state.tax)}</span>
                </div>
              )}
            </div>

            <div className="flex items-end justify-between gap-gutter-md px-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-headline text-headline-lg text-light-on-surface">Total Due</span>
                {saved > 0 && (
                  <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-success-container text-on-success-container rounded-full self-start">
                    You save {money(saved)}
                  </span>
                )}
              </div>
              <span className="font-mono text-display-lg text-light-primary tabular-nums">{money(state.total)}</span>
            </div>

            <div className="p-gutter-md rounded-lg bg-light-surface neu-inset flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-light-primary" aria-hidden="true">contactless</span>
                <span className="font-body text-body-md text-light-on-surface-variant">Card, Tap, UPI &amp; M-Pesa accepted</span>
              </div>
              <span className="material-symbols-outlined text-light-on-surface-variant" aria-hidden="true">qr_code_2</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}