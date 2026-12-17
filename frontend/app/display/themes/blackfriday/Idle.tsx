"use client";

import { useEffect, useState } from "react";
import { BannerStrip } from "../../components/BannerStrip";
import { DisplayHeader } from "../../components/DisplayHeader";
import { Photo } from "../../components/Photo";
import { TickerStrip } from "../../components/TickerStrip";
import { tillLabel, discountPct } from "../shared";
import type { DisplayProps } from "../types";

const ROTATE_MS = 6000;
const BF_DURATION = 2 * 60 * 60 + 14 * 60 + 48; // 02:14:48

/**
 * Black Friday Idle Showcase — reference: customer_display_black_friday_idle_showcase_carousel.
 *
 * Dark mode by default, 5/7 split:
 * - Left 5: Obsidian editorial stack with countdown timer
 * - Right 7: Full-bleed cinema photography with Ken Burns animation
 * - Crimson/gold color scheme, Space Grotesk font
 * - Fast 18s ticker, chapter selector (01-05)
 */
export function Idle({ showcase, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const count = showcase.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [bfTimer, setBfTimer] = useState(BF_DURATION);

  useEffect(() => {
    if (count <= 1) return;
    const id = setInterval(() => {
      if (!paused) setIndex((i) => (i + 1) % count);
    }, ROTATE_MS);
    return () => clearInterval(id);
  }, [count, paused]);

  useEffect(() => {
    const id = setInterval(() => setBfTimer((s) => (s > 0 ? s - 1 : BF_DURATION)), 1000);
    return () => clearInterval(id);
  }, []);

  const i = count ? ((index % count) + count) % count : 0;
  const item = count ? showcase[i] : null;
  const discount = item && item.was > item.price ? Math.round((1 - item.price / item.was) * 100) : 0;

  const h = String(Math.floor(bfTimer / 3600)).padStart(2, "0");
  const m = String(Math.floor((bfTimer % 3600) / 60)).padStart(2, "0");
  const s = String(bfTimer % 60).padStart(2, "0");
  const timerStr = `${h}:${m}:${s}`;

  return (
    <main className="min-h-dvh bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface antialiased" id="carousel-stage">
      {/* Full-bleed slim crimson ticker */}
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container py-gutter-xs px-gutter-md shrink-0"
        itemClass="text-light-on-primary-container dark:text-dark-on-primary-container"
        itemVariantClass="text-light-on-primary-container dark:text-dark-on-primary-container"
      />

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left 5: Obsidian Editorial Stack */}
        <section className="lg:col-span-5 bg-light-surface dark:bg-dark-surface p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <header className="flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <div className="w-9 h-9 rounded bg-light-primary-container dark:bg-dark-primary-container flex items-center justify-center shrink-0" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 22 22" fill="none">
                  <polygon points="12,2 4,12 11,12 10,20 18,10 11,10" fill="#FFFFFF" />
                </svg>
              </div>
              <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">{shopName}</span>
            </div>
            <div className="px-gutter-sm py-gutter-xs bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container rounded flex items-center gap-gutter-xs">
              <span className="material-symbols-outlined" aria-hidden="true">timer</span>
              <span className="font-mono text-mono-sm tabular-nums">{timerStr}</span>
            </div>
          </header>

          <div className="bf-fade-swap flex flex-col gap-gutter-md my-auto">
            <div className="flex items-center gap-gutter-sm">
              <span className="font-label text-label-sm px-gutter-md py-gutter-xs bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container rounded-full uppercase">
                Black Friday -{discount > 0 ? discount : 15}%
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase">
                {item?.category ? `${item.category} · In Stock` : "In Stock"}
              </span>
            </div>
            <h1 className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">{item?.name || "Select a deal"}</h1>
            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty max-w-prose">
              A curated Black Friday selection for your pantry.
            </p>
            <div className="pt-gutter-md border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex items-baseline justify-between gap-gutter-md">
              <div>
                {item && item.was > item.price && (
                  <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant line-through tabular-nums block">Was {money(item.was)}</span>
                )}
                {item?.unit && <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Per {item.unit}</span>}
              </div>
              {item && (
                <span className="font-mono text-display-lg text-light-secondary dark:text-dark-secondary tabular-nums">{money(item.price)}</span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-gutter-md pt-gutter-md border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
            <div className="flex items-center gap-gutter-xs" role="tablist" aria-label="Product chapters">
              {showcase.slice(0, 5).map((_, k) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={k === index}
                  onClick={() => setIndex(k)}
                  className={`px-gutter-sm py-gutter-xs rounded font-mono text-mono-sm transition-all duration-300 ${
                    k === index
                      ? "bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container"
                      : "bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  }`}
                >
                  {String(k + 1).padStart(2, "0")}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-gutter-xs">
              <button type="button" aria-label="Previous product" onClick={() => setIndex((i) => (i - 1 + count) % count)} className="w-10 h-10 rounded bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface flex items-center justify-center transition-transform duration-300 hover:scale-105">
                <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
              </button>
              <button type="button" aria-label="Next product" onClick={() => setIndex((i) => (i + 1) % count)} className="w-10 h-10 rounded bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface flex items-center justify-center transition-transform duration-300 hover:scale-105">
                <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right 7: Full-Bleed Cinema Photography */}
        <section className="lg:col-span-7 relative overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-low min-h-96" aria-label="Product photography stage">
          <Photo
            src={item ? imageSrc(item.image) : null}
            name={item?.name || shopName}
            className="w-full h-full object-cover bf-ken-burns bf-fade-swap"
            fallbackClassName="w-full h-full bg-light-surface-container text-light-on-surface-variant font-display text-display-lg"
          />
        </section>
      </div>

      {banner && <BannerStrip banner={banner} className="bg-light-primary-container/90 dark:bg-dark-primary-container/90" />}

      <DisplayHeader
        shopName={shopName}
        tagline={settings.tagline}
        status={`${tillLabel(settings.tillNumber)}Idle Showcase`}
        dotLabel="Live showcase active"
        brand={brand}
        imageSrc={imageSrc}
        logoClassName="rounded bg-light-primary-container dark:bg-dark-primary-container flex items-center justify-center border border-light-primary"
      />
    </main>
  );
}