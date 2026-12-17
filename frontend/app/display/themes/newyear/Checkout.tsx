"use client";

import { BannerStrip } from "../../components/BannerStrip";
import { DisplayHeader } from "../../components/DisplayHeader";
import { Photo } from "../../components/Photo";
import { TickerStrip } from "../../components/TickerStrip";
import { discountPct, savingsTotal, tillLabel, unitCount } from "../shared";
import type { DisplayProps } from "../types";

/**
 * New Year Live Checkout — reference: customer_display_new_year_live_checkout_bill.
 *
 * Dark mesh background with nye-glass frosted cards:
 * - 5/7 split: Left 5 (Total + Just Scanned), Right 7 (Glass receipt)
 * - nye-reveal animations with delays
 * - Bottom-docked champagne ticker
 */
export function Checkout({ state, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const lines = state.lines;
  const latest = lines[lines.length - 1];
  const units = unitCount(state);
  const saved = savingsTotal(state);
  const taxRate = state.subtotal > 0 ? Math.round((state.tax / state.subtotal) * 1000) / 10 : 0;

  return (
    <main className="nye-mesh min-h-dvh flex flex-col justify-between gap-gutter-lg p-gutter-xl max-w-screen-2xl mx-auto">
      {/* Floating Glass Pill Header */}
      <header className="nye-glass rounded-full px-gutter-xl py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-md self-center w-full max-w-4xl nye-reveal">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-9 h-9 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0" aria-hidden="true">
            <svg className="sparkle" width="18" height="18" viewBox="0 0 22 22" fill="none">
              <path d="M11 2L13.2 8.8L20 11L13.2 13.2L11 20L8.8 13.2L2 11L8.8 8.8L11 2Z" fill="#0B1326" />
            </svg>
          </div>
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">{shopName} · 2027 Gala</h1>
          </div>
        </div>
        <div className="flex items-center gap-gutter-md">
          <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">{tillLabel(settings.tillNumber).replace("·", "").trim()}</span>
          <span className="font-label text-label-sm px-gutter-md py-gutter-xs bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary rounded-full">2× Loyalty Points</span>
        </div>
      </header>

      {/* Main Floating Glass Stage: 5/7 split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl flex-1 items-stretch">
        {/* Left 5: Champagne Total + Just Scanned */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-lg nye-reveal">
          <section className="nye-glass rounded-lg p-gutter-xl flex flex-col gap-gutter-md" aria-label="Order total">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm uppercase tracking-widest text-light-primary dark:text-dark-primary">Total Due</span>
              {saved > 0 && (
                <span className="font-label text-label-sm px-gutter-md py-gutter-xs bg-success-container text-on-success-container rounded-full">Saved {money(saved)}</span>
              )}
            </div>
            <span className="font-mono text-display-lg text-light-primary dark:text-dark-primary tabular-nums">{money(state.total)}</span>
            <div className="flex justify-between pt-gutter-sm border-t border-light-outline-variant/30 dark:border-dark-outline-variant/30 text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="font-body text-body-md">Sub {money(state.subtotal)} · Disc {state.discount > 0 ? `-${money(state.discount)}` : "0"}</span>
              <span className="font-body text-body-md">Tax {money(state.tax)}</span>
            </div>
          </section>

          <article className="nye-glass rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-md flex-1" aria-label="Featured scanned item">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm px-gutter-md py-gutter-xs bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container rounded-full uppercase">Just Added</span>
              <span className="font-mono text-mono-sm text-light-secondary dark:text-dark-secondary tabular-nums">QTY {latest.qty}</span>
            </div>
            <div className="overflow-hidden rounded">
              <Photo
                src={imageSrc(latest.image)}
                name={latest.name}
                className="w-full h-52 object-cover"
                fallbackClassName="w-full h-52 bg-light-surface-container text-light-on-surface-variant font-display text-display-md"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">{latest.name}</h2>
              <div className="flex items-baseline justify-between pt-gutter-xs">
                <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {latest.qty} × {money(latest.price)}{latest.was > latest.price ? ` (was ${money(latest.was)})` : ""}
                </span>
                <span className="font-mono text-mono-lg text-light-primary dark:text-dark-primary tabular-nums">{money(latest.total)}</span>
              </div>
            </div>
          </article>
        </div>

        {/* Right 7: Translucent Glass Receipt Pane */}
        <section className="lg:col-span-7 nye-glass rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-md nye-reveal nye-delay-1" aria-label="Itemized checkout bill">
          <div className="flex items-center justify-between pb-gutter-md border-b border-light-outline-variant/30 dark:border-dark-outline-variant/30">
            <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">Celebration Basket</h3>
            <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary uppercase tabular-nums">{lines.length} items · {units} units</span>
          </div>

          <ul className="divide-y divide-light-outline-variant/25 dark:divide-dark-outline-variant/25 flex-1 flex flex-col justify-center">
            {lines.map((l) => {
              const off = discountPct(l.price, l.was);
              return (
                <li key={l.id} className="py-gutter-md flex items-center justify-between gap-gutter-md">
                  <div className="flex items-center gap-gutter-md">
                    <Photo
                      src={imageSrc(l.image)}
                      name={l.name}
                      className="w-14 h-14 shrink-0 object-cover rounded"
                      fallbackClassName="w-14 h-14 shrink-0 rounded bg-light-surface-container text-light-on-surface-variant font-title text-title-lg"
                    />
                    <div>
                      <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface block">{l.name}</span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">{l.qty} × {money(l.price)}</span>
                    </div>
                  </div>
                  <span className={`font-mono text-mono-lg tabular-nums ${off > 0 ? "text-light-primary dark:text-dark-primary" : ""}`}>{money(l.total)}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Bottom-Docked Champagne Ticker */}
      <footer className="bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-primary-container/40 dark:border-dark-primary-container/40 overflow-hidden rounded-full py-gutter-xs px-gutter-md text-light-primary dark:text-dark-primary" role="region" aria-label="New Year celebration promotions">
        <TickerStrip
          messages={settings.tickerMessages}
          speed={settings.tickerSpeed}
          pauseOnHover={settings.tickerPause}
          className="nye-ticker-track items-center gap-gutter-xl"
          itemClass="text-light-primary dark:text-dark-primary"
          itemVariantClass="text-light-primary dark:text-dark-primary"
        />
      </footer>
    </main>
  );
}