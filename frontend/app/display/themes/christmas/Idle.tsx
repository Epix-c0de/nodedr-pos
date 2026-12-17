"use client";

import { useEffect, useState } from "react";
import { BannerStrip } from "../../components/BannerStrip";
import { DisplayHeader } from "../../components/DisplayHeader";
import { Photo } from "../../components/Photo";
import { TickerStrip } from "../../components/TickerStrip";
import { tillLabel, discountPct } from "../shared";
import type { DisplayProps } from "../types";

const GRID = 5;
const ROTATE_MS = 6000;

/**
 * Christmas Idle Showcase — reference: customer_display_christmas_idle_showcase_carousel.
 *
 * Unique 4/8 split layout:
 * - Left 4: Forest pine sidebar with hero copy (badge, title, desc, price)
 * - Right 8: Hero image + ticker + 5 gift thumbnail grid
 * - Snowfall animation via CSS (xmas-ticker-track, .snowflake)
 * - Fonts: Fraunces (display/headline), Plus Jakarta Sans (body/title/label), JetBrains Mono (mono)
 * - Colors: brand-pine (#166534), brand-cranberry (#B02D29), brand-gold (#D97706)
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
    <main className="min-h-dvh bg-light-surface text-light-on-surface antialiased" id="carousel-stage">
      {/* Snowfall animation is in display.css (.snowflake) */}

      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch h-dvh">
        {/* Left 4: Forest Pine Editorial Sidebar */}
        <aside className="lg:col-span-4 bg-light-primary text-light-on-primary p-gutter-xl flex flex-col justify-between gap-gutter-xl">
          <div className="flex items-start justify-between gap-gutter-md">
            <div>
              <span className="font-label text-label-sm uppercase tracking-widest text-light-tertiary-container block mb-gutter-xs">Holiday Lookbook</span>
              <h1 className="font-headline text-headline-lg text-light-on-primary">{shopName}</h1>
            </div>
            <svg className="snowflake shrink-0" width="22" height="22" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M10 2V18M2 10H18M4.5 4.5L15.5 15.5M15.5 4.5L4.5 15.5" stroke="#FEF3C7" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>

          <div className="xmas-fade flex flex-col gap-gutter-md my-auto">
            <div className="flex items-center gap-gutter-sm">
              <span className="font-label text-label-sm px-gutter-md py-gutter-xs bg-light-secondary text-light-on-secondary rounded-full uppercase">
                Holiday -{discount > 0 ? discount : 15}%
              </span>
              <span className="font-label text-label-sm text-light-tertiary-container uppercase">
                {item?.category ? `${item.category} · In Stock` : "In Stock"}
              </span>
            </div>
            <h2 className="font-display text-display-md text-light-on-primary text-balance">{item?.name || "Select a gift"}</h2>
            <p className="font-body text-body-lg text-light-on-primary/85 text-pretty">
              A curated holiday selection for your celebrations.
            </p>
            <div className="pt-gutter-md border-t border-light-on-primary/20 flex items-baseline justify-between gap-gutter-md">
              <div>
                {item && item.was > item.price && (
                  <span className="font-mono text-mono-md text-light-on-primary/70 line-through tabular-nums block">Was {money(item.was)}</span>
                )}
                {item?.unit && <span className="font-body text-body-md text-light-on-primary/80">Per {item.unit}</span>}
              </div>
              {item && (
                <span className="font-mono text-display-lg text-light-tertiary-container tabular-nums">{money(item.price)}</span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-gutter-md pt-gutter-md border-t border-light-on-primary/20">
            <span className="font-label text-label-sm uppercase text-light-tertiary-container">Tap a gift to preview</span>
            <div className="flex items-center gap-gutter-xs">
              <button type="button" aria-label="Previous product" onClick={() => setIndex((i) => (i - 1 + count) % count)} className="w-9 h-9 rounded-full bg-light-on-primary/15 text-light-on-primary flex items-center justify-center transition-transform duration-300 hover:scale-105">
                <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
              </button>
              <button type="button" aria-label="Next product" onClick={() => setIndex((i) => (i + 1) % count)} className="w-9 h-9 rounded-full bg-light-on-primary/15 text-light-on-primary flex items-center justify-center transition-transform duration-300 hover:scale-105">
                <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Right 8: Warm Ivory Lookbook Gallery */}
        <div className="lg:col-span-8 p-gutter-xl flex flex-col justify-between gap-gutter-lg bg-light-surface">
          <TickerStrip
            messages={settings.tickerMessages}
            speed={settings.tickerSpeed}
            pauseOnHover={settings.tickerPause}
            className="overflow-hidden rounded-full bg-light-surface-container-lowest px-gutter-md py-gutter-xs xmas-card"
            itemClass="text-light-primary"
            itemVariantClass="text-light-primary"
          />

          <div className="xmas-card bg-light-surface-container-lowest rounded-lg overflow-hidden flex-1 min-h-80">
            <Photo
              src={item ? imageSrc(item.image) : null}
              name={item?.name || shopName}
              className="w-full h-96 object-cover xmas-fade"
              fallbackClassName="w-full h-96 bg-light-surface-container text-light-on-surface-variant font-display text-display-lg"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-gutter-md items-stretch">
            {showcase.slice(0, GRID).map((p, k) => {
              const active = k === index;
              const off = p.was > p.price ? Math.round((1 - p.price / p.was) * 100) : 0;
              return (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => setIndex(k)}
                  className={`xmas-card text-left rounded-lg p-gutter-md flex flex-col gap-gutter-sm justify-between ${
                    active ? "bg-light-surface-container-lowest ring-2 ring-light-primary" : "bg-light-surface-container-lowest"
                  }`}
                >
                  <div>
                    <Photo
                      src={imageSrc(p.image)}
                      name={p.name}
                      className="w-full h-20 object-cover rounded mb-gutter-sm"
                      fallbackClassName="w-full h-20 rounded bg-light-surface-container text-light-on-surface-variant font-title text-title-md"
                    />
                    <span className="font-title text-title-md block text-balance">{p.name}</span>
                  </div>
                  <span className={`font-mono text-mono-md tabular-nums ${active ? "text-light-primary" : ""}`}>{money(p.price)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {banner && (
        <BannerStrip
          banner={banner}
          className="bg-light-primary-container/90 backdrop-blur-xl text-light-on-primary-container rounded-lg border border-light-surface-bright/30 shadow-lg"
        />
      )}

      <DisplayHeader
        shopName={shopName}
        tagline={settings.tagline}
        status={`${tillLabel(settings.tillNumber)}Idle Showcase`}
        dotLabel="Live showcase active"
        brand={brand}
        imageSrc={imageSrc}
        logoClassName="rounded-md bg-light-primary/90 backdrop-blur-md border border-light-surface-bright/40 shadow-md"
      />
    </main>
  );
}