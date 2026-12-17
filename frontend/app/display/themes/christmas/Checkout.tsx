"use client";

import { BannerStrip } from "../../components/BannerStrip";
import { DisplayHeader } from "../../components/DisplayHeader";
import { Photo } from "../../components/Photo";
import { TickerStrip } from "../../components/TickerStrip";
import { discountPct, savingsTotal, tillLabel, unitCount } from "../shared";
import type { DisplayProps } from "../types";

/**
 * Christmas Live Checkout — reference: customer_display_christmas_live_checkout_bill.
 *
 * 4/8 split with pine sidebar (left) + ivory gallery (right):
 * - Left 4: Totals anchored in pine column + holiday gift note
 * - Right 8: Garland ticker + Just Added card + open borderless receipt rows
 * - Snowfall animation via CSS
 */
export function Checkout({ state, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const lines = state.lines;
  const latest = lines[lines.length - 1];
  const units = unitCount(state);
  const saved = savingsTotal(state);
  const taxRate = state.subtotal > 0 ? Math.round((state.tax / state.subtotal) * 1000) / 10 : 0;

  return (
    <main className="min-h-dvh bg-light-surface text-light-on-surface antialiased">
      {/* Snowfall animation is in display.css (.snowflake, .snowflake-delay) */}

      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch h-dvh">
        {/* Left 4: Tall Forest Pine Atelier Sidebar */}
        <aside className="lg:col-span-4 bg-light-primary text-light-on-primary p-gutter-xl flex flex-col justify-between gap-gutter-xl relative overflow-hidden" aria-label="Order summary and market header">
          <div className="flex items-start justify-between gap-gutter-md">
            <div>
              <span className="font-label text-label-sm uppercase tracking-widest text-light-tertiary-container block mb-gutter-xs">
                Holiday Atelier · {tillLabel(settings.tillNumber).replace("·", "").trim()}
              </span>
              <h1 className="font-headline text-headline-lg text-light-on-primary">{shopName}</h1>
            </div>
            <svg className="snowflake shrink-0" width="22" height="22" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M10 2V18M2 10H18M4.5 4.5L15.5 15.5M15.5 4.5L4.5 15.5" stroke="#FEF3C7" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>

          <div className="p-gutter-lg rounded-lg bg-light-secondary text-light-on-secondary flex flex-col gap-gutter-xs shadow-lg">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined" aria-hidden="true">featured_seasonal_and_gifts</span>
              <span className="font-title text-title-md">Happy Hour 5–7pm</span>
            </div>
            <p className="font-body text-body-md">15% off festive juices &amp; complimentary gift wrapping over $40.</p>
          </div>

          <div className="flex flex-col gap-gutter-md pt-gutter-lg border-t border-light-on-primary/20">
            <div className="flex justify-between items-baseline">
              <span className="font-body text-body-md text-light-on-primary/80">Subtotal ({units} units)</span>
              <span className="font-mono text-mono-md tabular-nums">{money(state.subtotal)}</span>
            </div>
            {state.discount > 0 && (
              <div className="flex justify-between items-baseline">
                <span className="font-body text-body-md text-light-on-primary/80">Holiday Discount</span>
                <span className="font-mono text-mono-md text-light-tertiary-container tabular-nums">-{money(state.discount)}</span>
              </div>
            )}
            {state.tax > 0 && (
              <div className="flex justify-between items-baseline">
                <span className="font-body text-body-md text-light-on-primary/80">Tax {taxRate > 0 ? `(${taxRate}%)` : ""}</span>
                <span className="font-mono text-mono-md tabular-nums">{money(state.tax)}</span>
              </div>
            )}

            <div className="pt-gutter-md border-t border-light-on-primary/20 flex items-end justify-between gap-gutter-md">
              <div>
                <span className="font-label text-label-sm uppercase text-light-tertiary-container block">Total Due</span>
                <span className="font-mono text-display-lg text-light-on-primary tabular-nums">{money(state.total)}</span>
              </div>
              {saved > 0 && (
                <span className="font-label text-label-sm px-gutter-md py-gutter-xs bg-light-tertiary-container text-light-on-tertiary-container rounded-full">
                  You save {money(saved)}
                </span>
              )}
            </div>
          </div>
        </aside>

        {/* Right 8: Warm Ivory Open Gallery */}
        <div className="lg:col-span-8 p-gutter-xl flex flex-col justify-between gap-gutter-lg bg-light-surface">
          <TickerStrip
            messages={settings.tickerMessages}
            speed={settings.tickerSpeed}
            pauseOnHover={settings.tickerPause}
            className="overflow-hidden rounded-full bg-light-surface-container-lowest px-gutter-md py-gutter-xs xmas-card"
            itemClass="text-light-primary"
            itemVariantClass="text-light-primary"
          />

          <section className="xmas-card bg-light-surface-container-lowest rounded-lg p-gutter-lg grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-center xmas-reveal" aria-label="Featured scanned item">
            <div className="md:col-span-5 overflow-hidden rounded">
              <Photo
                src={imageSrc(latest.image)}
                name={latest.name}
                className="w-full h-48 object-cover"
                fallbackClassName="w-full h-48 bg-light-surface-container text-light-on-surface-variant font-display text-display-md"
              />
            </div>
            <div className="md:col-span-7 flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-sm px-gutter-md py-gutter-xs bg-light-tertiary-container text-light-on-tertiary-container rounded-full uppercase">Just Added</span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">QTY {latest.qty}</span>
              </div>
              <h2 className="font-display text-display-md text-light-on-surface text-balance">{latest.name}</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {latest.unit ? `Per ${latest.unit}` : "Item"}
                {discountPct(latest.price, latest.was) > 0 && ` · Holiday -${discountPct(latest.price, latest.was)}%`}
              </p>
              <div className="pt-gutter-sm border-t border-light-outline-variant/40 flex items-baseline justify-between">
                {latest.was > latest.price && (
                  <span className="font-mono text-mono-sm text-light-on-surface-variant line-through tabular-nums">Was {money(latest.was)}</span>
                )}
                <span className="font-mono text-headline-lg text-light-primary tabular-nums">{money(latest.total)}</span>
              </div>
            </div>
          </section>

          <section className="xmas-card bg-light-surface-container-lowest rounded-lg p-gutter-lg flex-1 flex flex-col justify-between xmas-reveal xmas-delay-1" aria-label="Itemized checkout bill">
            <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant/40">
              <h3 className="font-headline text-headline-md text-light-primary">Your Holiday Basket</h3>
              <span className="font-label text-label-sm text-light-on-surface-variant">{lines.length} items · {units} units</span>
            </div>

            <ul className="divide-y divide-light-outline-variant/30 flex-1 flex flex-col justify-center">
              {lines.map((l) => {
                const off = discountPct(l.price, l.was);
                return (
                  <li key={l.id} className="py-gutter-sm flex items-center justify-between gap-gutter-md">
                    <div className="flex items-center gap-gutter-md">
                      <Photo
                        src={imageSrc(l.image)}
                        name={l.name}
                        className="w-12 h-12 shrink-0 object-cover rounded"
                        fallbackClassName="w-12 h-12 shrink-0 rounded bg-light-surface-container text-light-on-surface-variant font-title text-title-md"
                      />
                      <div>
                        <span className="font-title text-title-md block">{l.name}</span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">{l.qty} × {money(l.price)}</span>
                      </div>
                    </div>
                    <span className={`font-mono text-mono-md tabular-nums ${off > 0 ? "text-light-primary" : ""}`}>{money(l.total)}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}