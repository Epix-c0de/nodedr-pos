"use client";

import { useEffect, useState } from "react";
import { BannerStrip } from "../../components/BannerStrip";
import { DisplayHeader } from "../../components/DisplayHeader";
import { Photo } from "../../components/Photo";
import { TickerStrip } from "../../components/TickerStrip";
import { discountPct, savingsTotal, tillLabel, unitCount } from "../shared";
import type { DisplayProps } from "../types";

const BF_DURATION = 2 * 60 * 60 + 14 * 60 + 48; // 02:14:48

/**
 * Black Friday Live Checkout — reference: customer_display_black_friday_live_checkout_bill.
 *
 * Asymmetric 65/35 split (8/4 cols):
 * - Left 8: Borderless obsidian receipt with docked totals strip
 * - Right 4: Full-height crimson-lit spotlight stage with Just Scanned item
 * - Countdown timer (Flash Ends)
 */
export function Checkout({ state, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const lines = state.lines;
  const latest = lines[lines.length - 1];
  const units = unitCount(state);
  const saved = savingsTotal(state);
  const taxRate = state.subtotal > 0 ? Math.round((state.tax / state.subtotal) * 1000) / 10 : 0;
  const [bfTimer, setBfTimer] = useState(BF_DURATION);

  useEffect(() => {
    const id = setInterval(() => setBfTimer((s) => (s > 0 ? s - 1 : BF_DURATION)), 1000);
    return () => clearInterval(id);
  }, []);

  const h = String(Math.floor(bfTimer / 3600)).padStart(2, "0");
  const m = String(Math.floor((bfTimer % 3600) / 60)).padStart(2, "0");
  const s = String(bfTimer % 60).padStart(2, "0");
  const timerStr = `${h}:${m}:${s}`;

  return (
    <main className="min-h-dvh bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface antialiased">
      {/* Full-bleed slim crimson ticker */}
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="bf-ticker-wrap overflow-hidden bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container py-gutter-xs px-gutter-md shrink-0"
        itemClass="text-light-on-primary-container dark:text-dark-on-primary-container"
        itemVariantClass="text-light-on-primary-container dark:text-dark-on-primary-container"
      />

      {/* Asymmetric 65/35 split */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left 8: Borderless obsidian receipt */}
        <section className="lg:col-span-8 flex flex-col justify-between bg-light-surface dark:bg-dark-surface p-gutter-xl gap-gutter-lg" aria-label="Itemized checkout bill">
          <header className="flex flex-wrap items-center justify-between gap-gutter-md bf-reveal">
            <div className="flex items-center gap-gutter-md">
              <div className="w-10 h-10 rounded bg-light-primary-container dark:bg-dark-primary-container flex items-center justify-center shrink-0" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 22 22" fill="none">
                  <polygon points="12,2 4,12 11,12 10,20 18,10 11,10" fill="#FFFFFF" />
                </svg>
              </div>
              <div>
                <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">{shopName}</h1>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Black Friday · {tillLabel(settings.tillNumber).replace("·", "").trim()} · {units} units scanned</p>
              </div>
            </div>
            <div className="px-gutter-md py-gutter-xs bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container rounded flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined" aria-hidden="true">timer</span>
              <span className="font-label text-label-sm uppercase">Flash Ends</span>
              <span className="font-mono text-mono-md tabular-nums">{timerStr}</span>
            </div>
          </header>

          <ul className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40 flex-1 flex flex-col justify-center bf-reveal bf-delay-1">
            {lines.map((l) => {
              const off = discountPct(l.price, l.was);
              const isLatest = l.id === latest.id;
              return (
                <li
                  key={l.id}
                  className={`bf-row py-gutter-md px-gutter-md flex items-center justify-between gap-gutter-md ${
                    isLatest ? "bg-light-surface-container dark:bg-dark-surface-container border-l-4 border-light-primary-container dark:border-dark-primary-container rounded-r" : ""
                  }`}
                >
                  <div className="flex items-center gap-gutter-md">
                    <Photo
                      src={imageSrc(l.image)}
                      name={l.name}
                      className="w-14 h-14 shrink-0 object-cover rounded-sm"
                      fallbackClassName="w-14 h-14 shrink-0 rounded-sm bg-light-surface-container text-light-on-surface-variant font-title text-title-lg"
                    />
                    <div>
                      <div className="flex items-center gap-gutter-sm flex-wrap">
                        <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">{l.name}</span>
                        {isLatest && off > 0 && (
                          <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container rounded-full">FLASH -{off}%</span>
                        )}
                      </div>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {l.qty} × {money(l.price)}{l.was > l.price ? ` (was ${money(l.was)})` : ""}
                      </span>
                    </div>
                  </div>
                  <span className={`font-mono text-mono-lg tabular-nums ${off > 0 ? "text-light-secondary dark:text-dark-secondary" : "text-light-on-surface dark:text-dark-on-surface"}`}>
                    {money(l.total)}
                  </span>
                </li>
              );
            })}
          </ul>

          <footer className="pt-gutter-lg border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-wrap items-center justify-between gap-gutter-lg bf-reveal bf-delay-2">
            <div className="flex items-center gap-gutter-xl">
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase block">Subtotal</span>
                <span className="font-mono text-mono-lg tabular-nums">{money(state.subtotal)}</span>
              </div>
              {state.discount > 0 && (
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase block">Discount</span>
                  <span className="font-mono text-mono-lg text-on-success-container tabular-nums">-{money(state.discount)}</span>
                </div>
              )}
              {state.tax > 0 && (
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase block">Tax {taxRate > 0 ? `(${taxRate}%)` : ""}</span>
                  <span className="font-mono text-mono-lg tabular-nums">{money(state.tax)}</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-gutter-lg">
              {saved > 0 && (
                <span className="font-label text-label-sm px-gutter-md py-gutter-xs bg-success-container text-on-success-container rounded-full">Saved {money(saved)}</span>
              )}
              <div className="text-right">
                <span className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant block">Total Due</span>
                <span className="font-mono text-display-lg text-light-secondary dark:text-dark-secondary tabular-nums">{money(state.total)}</span>
              </div>
            </div>
          </footer>
        </section>

        {/* Right 4: Full-height crimson-lit spotlight */}
        <aside className="lg:col-span-4 bf-spotlight-glow border-l border-light-outline-variant/40 dark:border-dark-outline-variant/40 p-gutter-xl flex flex-col justify-between gap-gutter-lg bf-reveal bf-delay-1" aria-label="Featured scanned item">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-sm px-gutter-md py-gutter-xs bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container rounded-full uppercase">Just Scanned</span>
            <span className="font-mono text-mono-sm text-light-secondary dark:text-dark-secondary tabular-nums">QTY {latest.qty}</span>
          </div>

          <div className="flex flex-col gap-gutter-lg my-auto">
            <div className="overflow-hidden rounded shadow-2xl">
              <Photo
                src={imageSrc(latest.image)}
                name={latest.name}
                className="w-full h-80 object-cover"
                fallbackClassName="w-full h-80 bg-light-surface-container text-light-on-surface-variant font-display text-display-md"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-display text-display-md text-light-on-surface dark:text-dark-on-surface text-balance">{latest.name}</h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {latest.unit ? `Per ${latest.unit}` : "Item"}
                {discountPct(latest.price, latest.was) > 0 && ` · FLASH -${discountPct(latest.price, latest.was)}%`}
              </p>
            </div>
          </div>

          <div className="pt-gutter-lg border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex items-baseline justify-between gap-gutter-sm">
            {latest.was > latest.price && (
              <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant line-through tabular-nums">Was {money(latest.was)}</span>
            )}
            <span className="font-mono text-display-lg text-light-secondary dark:text-dark-secondary tabular-nums">{money(latest.total)}</span>
          </div>
        </aside>
      </div>

      {banner && <BannerStrip banner={banner} className="bg-light-primary-container/90 dark:bg-dark-primary-container/90" />}

      <DisplayHeader
        shopName={shopName}
        tagline={settings.tagline}
        status={`${tillLabel(settings.tillNumber)}Live Checkout`}
        dotLabel="Live sync active"
        brand={brand}
        imageSrc={imageSrc}
        logoClassName="rounded bg-light-primary-container dark:bg-dark-primary-container flex items-center justify-center border border-light-primary"
      />
    </main>
  );
}