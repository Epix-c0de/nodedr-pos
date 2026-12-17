"use client";

import { BannerStrip } from "../../components/BannerStrip";
import { DisplayHeader } from "../../components/DisplayHeader";
import { Photo } from "../../components/Photo";
import { TickerStrip } from "../../components/TickerStrip";
import { discountPct, savingsTotal, tillLabel, unitCount } from "../shared";
import type { DisplayProps } from "../types";

/**
 * Neubrutalism Live Checkout — reference: customer_display_neubrutalism_live_checkout_bill.
 *
 * 7/5 split poster grid:
 * - Left 7: Itemized basket with yellow header, NEW badges
 * - Right 5: Just Added spotlight + Electric Cobalt Total Due block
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
        className="top-ticker-wrap overflow-hidden rounded bg-light-secondary-container text-light-on-secondary-container nb-box-sm py-gutter-sm px-gutter-md"
        itemClass="text-light-on-secondary-container"
        itemVariantClass="text-light-on-secondary-container"
      />

      <header className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <div className="w-12 h-12 rounded bg-light-primary nb-box-sm flex items-center justify-center" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="9" height="9" fill="var(--color-light-secondary-container)" />
              <rect x="13" y="2" width="9" height="9" fill="var(--color-light-on-primary)" />
              <rect x="2" y="13" width="20" height="9" fill="var(--color-light-on-primary)" />
            </svg>
          </div>
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface uppercase">{shopName}</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">Neighborhood Pantry &amp; Goods</p>
          </div>
        </div>

        <div className="flex items-center gap-gutter-md">
          {banner && (
            <div role="region" aria-label="Live promotional banner" className="px-gutter-md py-gutter-sm bg-light-primary text-light-on-primary rounded nb-box-sm flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined" aria-hidden="true">campaign</span>
              <span className="font-label text-label-sm uppercase">{banner.title} · -15% Juices</span>
            </div>
          )}
          <div className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest rounded nb-box-sm flex items-center gap-gutter-sm">
            <span className="inline-block w-3 h-3 rounded-full bg-success border border-light-outline" role="status" aria-label="Live sync active" />
            <span className="font-label text-label-sm uppercase">{tillLabel(settings.tillNumber).replace("·", "").trim()}Live</span>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg flex-1 items-stretch">
        {/* Left 7: Itemized Basket */}
        <section className="lg:col-span-7 flex flex-col" aria-label="Itemized checkout bill">
          <article className="bg-light-surface-container-lowest rounded nb-box overflow-hidden flex flex-col flex-1 justify-between">
            <header className="px-gutter-lg py-gutter-md bg-light-secondary-container text-light-on-secondary-container border-b-2 border-light-outline flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <h2 className="font-headline text-headline-md uppercase">Your Basket</h2>
                <span className="px-gutter-sm py-gutter-xs bg-light-surface-bright text-light-on-surface border-2 border-light-outline rounded-full font-mono text-label-sm tabular-nums">{units} units</span>
              </div>
              <span className="font-label text-label-sm uppercase">{lines.length} items</span>
            </header>

            <ul className="divide-y-2 divide-light-outline flex-1">
              {lines.map((l) => {
                const off = discountPct(l.price, l.was);
                const isLatest = l.id === latest.id;
                return (
                  <li key={l.id} className={`px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md ${isLatest ? "bg-light-surface-container-low" : ""}`}>
                    <div className="flex items-center gap-gutter-md">
                      <Photo
                        src={imageSrc(l.image)}
                        name={l.name}
                        className="w-14 h-14 shrink-0 object-cover rounded border-2 border-light-outline"
                        fallbackClassName="w-14 h-14 shrink-0 rounded border-2 border-light-outline bg-light-surface-container text-light-on-surface-variant font-title text-title-lg"
                      />
                      <div>
                        <div className="flex items-center gap-gutter-sm">
                          <span className="font-title text-title-lg text-light-on-surface">{l.name}</span>
                          {isLatest && (
                            <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-light-secondary-container text-light-on-secondary-container border border-light-outline rounded-full">NEW</span>
                          )}
                        </div>
                        <div className="flex items-center gap-gutter-sm">
                          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">{l.qty} × {money(l.price)}</span>
                          {off > 0 && (
                            <span className="font-mono text-mono-sm text-light-on-surface-variant line-through tabular-nums">{money(l.was)}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className={`font-mono text-mono-lg tabular-nums ${off > 0 ? "text-light-primary" : "text-light-on-surface"}`}>{money(l.total)}</span>
                  </li>
                );
              })}
            </ul>

            <footer className="px-gutter-lg py-gutter-md bg-light-surface-container border-t-2 border-light-outline grid grid-cols-3 gap-gutter-md">
              <div>
                <span className="font-label text-label-sm uppercase text-light-on-surface-variant block">Subtotal</span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">{money(state.subtotal)}</span>
              </div>
              {state.discount > 0 && (
                <div>
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant block">Discount</span>
                  <span className="font-mono text-mono-md text-on-success-container tabular-nums">-{money(state.discount)}</span>
                </div>
              )}
              <div className="text-right">
                <span className="font-label text-label-sm uppercase text-light-on-surface-variant block">Tax {taxRate > 0 ? `(${taxRate}%)` : ""}</span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">{money(state.tax)}</span>
              </div>
            </footer>
          </article>
        </section>

        {/* Right 5: Just Added Spotlight + Total Due */}
        <section className="lg:col-span-5 flex flex-col gap-gutter-lg" aria-label="Featured scanned item and total">
          <article className="bg-light-surface-container-lowest rounded nb-box p-gutter-lg flex flex-col gap-gutter-md flex-1 justify-between">
            <div className="flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between gap-gutter-md">
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-light-secondary-container text-light-on-secondary-container border-2 border-light-outline rounded-full">
                  <span className="material-symbols-outlined" aria-hidden="true">bolt</span>
                  <span className="font-label text-label-sm uppercase">Just Added</span>
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">QTY {latest.qty}</span>
              </header>

              <div className="overflow-hidden rounded border-2 border-light-outline">
                <Photo
                  src={imageSrc(latest.image)}
                  name={latest.name}
                  className="w-full h-56 object-cover"
                  fallbackClassName="w-full h-56 bg-light-surface-container text-light-on-surface-variant font-display text-display-md"
                />
              </div>

              <div>
                <h3 className="font-display text-display-md text-light-on-surface text-balance">{latest.name}</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {latest.unit ? `Per ${latest.unit}` : "Item"}
                  {discountPct(latest.price, latest.was) > 0 && ` · Happy Hour -${discountPct(latest.price, latest.was)}%`}
                </p>
              </div>
            </div>

            <div className="pt-gutter-md border-t-2 border-light-outline flex items-end justify-between gap-gutter-md">
              {discountPct(latest.price, latest.was) > 0 && (
                <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-success-container text-on-success-container border border-light-outline rounded-full">
                  HAPPY HOUR -{discountPct(latest.price, latest.was)}%
                </span>
              )}
              <span className="font-mono text-display-md text-light-primary tabular-nums">{money(latest.total)}</span>
            </div>
          </article>

          <div className="bg-light-primary text-light-on-primary rounded nb-box p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm uppercase">Total Due</span>
              {saved > 0 && (
                <span className="px-gutter-sm py-gutter-xs bg-light-secondary-container text-light-on-secondary-container border-2 border-light-outline rounded-full font-label text-label-sm">
                  YOU SAVE {money(saved)}
                </span>
              )}
            </div>
            <div className="flex items-baseline justify-between gap-gutter-md">
              <span className="font-body text-body-md">Card, Tap, UPI &amp; M-Pesa</span>
              <span className="font-mono text-display-lg tabular-nums">{money(state.total)}</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}