"use client";

import { useEffect, useState } from "react";
import { BannerStrip } from "../../components/BannerStrip";
import { DisplayHeader } from "../../components/DisplayHeader";
import { Photo } from "../../components/Photo";
import { TickerStrip } from "../../components/TickerStrip";
import { tillLabel } from "../shared";
import type { DisplayProps } from "../types";

const ROTATE_MS = 6000;
const GRID = 5;

/**
 * Idle showcase — reference: customer_display_idle_showcase_carousel.
 *
 * Scrolling ticker, live banner, brand header, a hero product card
 * (photo left, editorial copy and price right) over a 5-card strip that
 * follows the hero, and the welcome footer.
 */
export function Idle({ showcase, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const count = showcase.length;
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (count <= 1) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), ROTATE_MS);
    return () => clearInterval(id);
  }, [count]);

  const i = count ? ((index % count) + count) % count : 0;
  const item = count ? showcase[i] : null;

  // The strip shows 5 cards and follows the hero, keeping the active one
  // roughly centred (the reference only ever had 5 products total).
  const start = count > GRID ? Math.min(Math.max(0, i - 2), count - GRID) : 0;
  const grid = showcase.slice(start, start + GRID);

  const go = (n: number) => count && setIndex(((n % count) + count) % count);

  const discount = item && item.was > item.price ? Math.round((1 - item.price / item.was) * 100) : 0;

  return (
    <main className="flex h-dvh flex-col gap-gutter-lg p-gutter-lg max-w-screen-2xl mx-auto overflow-hidden">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="rounded bg-light-surface-container-highest border border-light-outline-variant py-gutter-sm px-gutter-md"
      />

      {banner && <BannerStrip banner={banner} />}

      <DisplayHeader
        shopName={shopName}
        tagline={settings.tagline}
        status={`${tillLabel(settings.tillNumber)}Idle Showcase`}
        brand={brand}
        imageSrc={imageSrc}
      />

      <section
        className="flex flex-1 flex-col gap-gutter-lg overflow-hidden"
        aria-label="Featured store products carousel"
      >
        {item ? (
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-6 w-full overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container">
              <Photo
                src={imageSrc(item.image)}
                name={item.name}
                className="w-full h-96 object-cover"
                fallbackClassName="w-full h-96 bg-light-surface-container text-light-on-surface-variant font-display text-display-lg"
              />
            </div>

            <div className="lg:col-span-6 flex flex-col gap-gutter-lg justify-between">
              <div className="flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  {discount > 0 && (
                    <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-light-secondary-container text-light-on-secondary-container rounded-full">
                      <span className="material-symbols-outlined text-light-on-secondary-container" aria-hidden="true">
                        local_offer
                      </span>
                      <span className="font-label text-label-sm uppercase">Happy Hour -{discount}%</span>
                    </span>
                  )}
                  <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                    {item.category ? `${item.category} · In Stock` : "In Stock"}
                  </span>
                </div>

                <h3 className="font-display text-display-lg text-light-on-surface text-balance">
                  {item.name}
                </h3>
              </div>

              <div className="pt-gutter-lg border-t border-light-outline-variant flex items-end justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  {item.was > item.price && (
                    <span className="font-mono text-mono-md text-light-on-surface-variant line-through tabular-nums">
                      Was {money(item.was)}
                    </span>
                  )}
                  {item.unit && (
                    <span className="font-body text-body-md text-light-on-surface-variant">
                      Per {item.unit}
                    </span>
                  )}
                </div>
                <div className="text-right">
                  <span className="font-label text-label-sm text-light-on-surface-variant block uppercase">
                    Today&apos;s Price
                  </span>
                  <span className="font-mono text-display-lg text-light-primary tabular-nums">
                    {money(item.price)}
                  </span>
                </div>
              </div>
            </div>
          </article>
        ) : (
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl grid flex-1 grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-6 w-full overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container">
              <div className="flex h-96 w-full items-center justify-center font-display text-display-lg text-light-on-surface-variant">
                {shopName.trim().charAt(0).toUpperCase() || "·"}
              </div>
            </div>
            <div className="lg:col-span-6 flex flex-col gap-gutter-md">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                Nothing on showcase yet
              </span>
              <h3 className="font-display text-display-lg text-light-on-surface text-balance">
                Add a photo to a product and it appears here
              </h3>
            </div>
          </article>
        )}

        {/* Horizontal slide carousel strip + controls */}
        <div className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <h4 className="font-title text-title-lg text-light-on-surface">In Store Today</h4>
              <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant rounded-full">
                Slide Carousel · Hover to pause
              </span>
            </div>

            <div className="flex items-center gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs px-gutter-sm" role="tablist" aria-label="Product slides">
                {grid.map((_, k) => {
                  const gi = start + k;
                  const active = gi === i;
                  return (
                    <button
                      key={gi}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Slide ${gi + 1}`}
                      onClick={() => go(gi)}
                      className={
                        active
                          ? "w-6 h-2.5 rounded-full bg-light-primary transition-colors duration-state-change"
                          : "w-2.5 h-2.5 rounded-full bg-light-outline-variant hover:bg-light-outline transition-colors duration-state-change"
                      }
                    />
                  );
                })}
              </div>

              <button
                type="button"
                aria-label="Previous product"
                onClick={() => go(i - 1)}
                className="w-9 h-9 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-center text-light-on-surface hover:border-light-primary transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
              </button>
              <button
                type="button"
                aria-label="Next product"
                onClick={() => go(i + 1)}
                className="w-9 h-9 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-center text-light-on-surface hover:border-light-primary transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-md items-stretch">
            {grid.map((p, k) => {
              const gi = start + k;
              const active = gi === i;
              const off = p.was > p.price ? Math.round((1 - p.price / p.was) * 100) : 0;
              return (
                <button
                  key={`${p.name}-${gi}`}
                  type="button"
                  onClick={() => go(gi)}
                  className={`text-left bg-light-surface-container-lowest rounded p-gutter-md flex flex-col gap-gutter-sm h-full justify-between transition-colors duration-state-change ${
                    active
                      ? "border-2 border-light-primary"
                      : "border border-light-outline-variant hover:border-light-primary"
                  }`}
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <Photo
                      src={imageSrc(p.image)}
                      name={p.name}
                      className="w-full h-28 object-cover rounded-sm border border-light-outline-variant"
                      fallbackClassName="w-full h-28 rounded-sm border border-light-outline-variant bg-light-surface-container text-light-on-surface-variant font-title text-title-md"
                    />
                    <span
                      className={`font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full self-start ${
                        off > 0
                          ? "bg-light-secondary-container text-light-on-secondary-container"
                          : "bg-light-surface-container text-light-on-surface-variant"
                      }`}
                    >
                      {off > 0 ? `-${off}% OFF` : "IN STOCK"}
                    </span>
                    <span className="font-title text-title-md text-light-on-surface">{p.name}</span>
                  </div>
                  <div className="flex items-baseline gap-gutter-sm">
                    <span
                      className={`font-mono text-mono-md tabular-nums ${
                        active ? "text-light-primary" : "text-light-on-surface"
                      }`}
                    >
                      {money(p.price)}
                    </span>
                    {p.was > p.price && (
                      <span className="font-mono text-mono-sm text-light-on-surface-variant line-through tabular-nums">
                        {money(p.was)}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="px-gutter-lg py-gutter-md bg-light-surface-container-low border border-light-outline-variant rounded flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="material-symbols-outlined text-light-primary" aria-hidden="true">waving_hand</span>
          <span className="font-body text-body-md text-light-on-surface">
            Welcome to {shopName} — place your items on the counter whenever you&apos;re ready.
          </span>
        </div>
        {settings.whatsapp && (
          <span className="font-label text-label-sm text-light-on-surface-variant">
            WhatsApp Orders · {settings.whatsapp}
          </span>
        )}
      </footer>
    </main>
  );
}
