"use client";

import { useEffect, useState } from "react";
import { BannerStrip } from "../../components/BannerStrip";
import { DisplayHeader } from "../../components/DisplayHeader";
import { Photo } from "../../components/Photo";
import { TickerStrip } from "../../components/TickerStrip";
import { tillLabel, discountPct } from "../shared";
import type { DisplayProps } from "../types";

const ROTATE_MS = 6000;

/**
 * New Year Idle Showcase — reference: customer_display_new_year_idle_showcase_carousel.
 *
 * Dark mesh background with gold/cyan radial gradients.
 * Centered frosted glass (nye-glass) layout:
 * - Floating pill header with sparkle
 * - Centered hero card (6/6 split) with nye-fade transitions
 * - Floating glass pill selector dock (5 pills with images)
 * - Bottom-docked champagne ticker with sparkle animations
 */
export function Idle({ showcase, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const count = showcase.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (count <= 1) return;
    const id = setInterval(() => {
      if (!paused) setIndex((i) => (i + 1) % count);
    }, ROTATE_MS);
    return () => clearInterval(id);
  }, [count, paused]);

  const i = count ? ((index % count) + count) % count : 0;
  const item = count ? showcase[i] : null;
  const discount = item && item.was > item.price ? Math.round((1 - item.price / item.was) * 100) : 0;

  return (
    <main className="nye-mesh min-h-dvh flex flex-col justify-between gap-gutter-lg p-gutter-xl max-w-screen-2xl mx-auto">
      {/* Floating Glass Pill Header */}
      <header className="nye-glass rounded-full px-gutter-xl py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-md self-center w-full max-w-4xl">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-9 h-9 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0" aria-hidden="true">
            <svg className="sparkle" width="18" height="18" viewBox="0 0 22 22" fill="none">
              <path d="M11 2L13.2 8.8L20 11L13.2 13.2L11 20L8.8 13.2L2 11L8.8 8.8L11 2Z" fill="#0B1326" />
            </svg>
          </div>
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">{shopName} · 2027 Gala</h1>
        </div>
        <div className="flex items-center gap-gutter-xs">
          <button type="button" aria-label="Previous product" onClick={() => setIndex((i) => (i - 1 + count) % count)} className="w-9 h-9 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high flex items-center justify-center transition-transform duration-300 hover:scale-105">
            <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
          </button>
          <button type="button" aria-label="Next product" onClick={() => setIndex((i) => (i + 1) % count)} className="w-9 h-9 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high flex items-center justify-center transition-transform duration-300 hover:scale-105">
            <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
          </button>
        </div>
      </header>

      {/* Centered Frosted Glass Hero Stage */}
      <div className="flex-1 flex flex-col justify-center gap-gutter-lg">
        <article className="nye-glass rounded-lg p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center max-w-5xl mx-auto w-full">
          <div className="lg:col-span-6 overflow-hidden rounded">
            <Photo
              src={item ? imageSrc(item.image) : null}
              name={item?.name || shopName}
              className="w-full h-80 object-cover nye-fade"
              fallbackClassName="w-full h-80 bg-light-surface-container text-light-on-surface-variant font-display text-display-lg"
            />
          </div>

          <div className="lg:col-span-6 flex flex-col gap-gutter-md nye-fade">
            <div className="flex items-center gap-gutter-sm">
              <span className="font-label text-label-sm px-gutter-md py-gutter-xs bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container rounded-full uppercase">
                New Year -{discount > 0 ? discount : 15}%
              </span>
              <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary uppercase">
                {item?.category ? `${item.category} · In Stock` : "In Stock"}
              </span>
            </div>

            <h2 className="font-display text-display-md text-light-on-surface dark:text-dark-on-surface text-balance">{item?.name || "Select a product"}</h2>
            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              A curated selection for your New Year celebrations.
            </p>
            <div className="pt-gutter-md border-t border-light-outline-variant/30 dark:border-dark-outline-variant/30 flex items-baseline justify-between gap-gutter-md">
              <div>
                {item && item.was > item.price && (
                  <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant line-through tabular-nums block">Was {money(item.was)}</span>
                )}
                {item?.unit && <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Per {item.unit}</span>}
              </div>
              {item && (
                <span className="font-mono text-display-lg text-light-primary dark:text-dark-primary tabular-nums">{money(item.price)}</span>
              )}
            </div>
          </div>
        </article>

        {/* Floating Glass Pill Selector Dock */}
        <div className="flex flex-wrap items-center justify-center gap-gutter-md">
          {showcase.slice(0, 5).map((p, k) => {
            const active = k === index;
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => setIndex(k)}
                className={`nye-glass rounded-full px-gutter-lg py-gutter-sm flex items-center gap-gutter-sm ${active ? "ring-2 ring-light-primary dark:ring-dark-primary" : ""}`}
              >
                <Photo
                  src={imageSrc(p.image)}
                  name={p.name}
                  className="w-8 h-8 object-cover rounded-full"
                  fallbackClassName="w-8 h-8 rounded-full bg-light-surface-container text-light-on-surface-variant font-title text-title-md"
                />
                <span className="font-label text-label-sm">{p.name} · {money(p.price)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom-Docked Champagne Ticker */}
      <footer className="nye-glass overflow-hidden rounded-full py-gutter-xs px-gutter-md text-light-primary dark:text-dark-primary" role="region" aria-label="New Year celebration promotions">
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