"use client";

import { useEffect, useState } from "react";
import { BannerStrip } from "../../components/BannerStrip";
import { DisplayHeader } from "../../components/DisplayHeader";
import { Photo } from "../../components/Photo";
import { TickerStrip } from "../../components/TickerStrip";
import { tillLabel, discountPct } from "../shared";
import { useCarousel } from "../useCarousel";
import type { DisplayProps } from "../types";

const GRID = 5;

/**
 * Glass Idle Showcase — reference: customer_display_glass_idle_showcase_carousel.
 *
 * Key differences from classic:
 * - Gradient background with ambient glass orbs
 * - RTL marquee (right-to-left continuous scroll) instead of click-to-advance grid
 * - Glassmorphism throughout (backdrop-blur, semi-transparent surfaces)
 * - Hero spotlight card with product image on RIGHT (lg:col-span-5), copy on LEFT
 * - Rounded-lg cards with glassy borders
 */
export function Idle({ showcase, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const count = showcase.length;
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (count <= 1) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), 6000);
    return () => clearInterval(id);
  }, [count]);

  const i = count ? ((index % count) + count) % count : 0;
  const item = count ? showcase[i] : null;

  // The RTL marquee shows all products duplicated for seamless loop
  const doubled = [...showcase, ...showcase];

  const discount = item && item.was > item.price ? Math.round((1 - item.price / item.was) * 100) : 0;

  return (
    <main className="relative min-h-dvh overflow-hidden bg-gradient-to-br from-light-surface via-light-surface-container-low to-light-secondary-container/30">
      {/* Ambient glass orbs — teal + coral */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-light-primary/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-light-secondary/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 w-96 h-96 rounded-full bg-light-primary-container/15 blur-3xl" aria-hidden="true" />

      <div className="relative z-10 flex h-dvh flex-col gap-gutter-lg p-gutter-lg max-w-screen-2xl mx-auto">
        {/* Top ticker — glassmorphism */}
        <TickerStrip
          messages={settings.tickerMessages}
          speed={settings.tickerSpeed}
          pauseOnHover={settings.tickerPause}
          className="rounded-full bg-light-surface-container-lowest/75 backdrop-blur-xl border border-light-surface-bright/80 py-gutter-sm px-gutter-md shadow-sm"
          itemClass="text-light-on-surface"
          itemVariantClass="text-light-on-surface-variant"
        />

        {banner && <BannerStrip banner={banner} className="bg-light-primary-container/90 backdrop-blur-xl text-light-on-primary-container rounded-lg border border-light-surface-bright/30 shadow-lg" />}

        <DisplayHeader
          shopName={shopName}
          tagline={settings.tagline}
          status={`${tillLabel(settings.tillNumber)}Idle Showcase`}
          dotLabel="Live showcase active"
          brand={brand}
          imageSrc={imageSrc}
          logoClassName="rounded-md bg-light-primary/90 backdrop-blur-md border border-light-surface-bright/40 shadow-md"
        />

        {/* RTL Marquee — continuous right-to-left scroll */}
        <section className="flex flex-col gap-gutter-md" aria-label="Right-to-left scrolling product carousel">
          <div className="flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <h3 className="font-headline text-headline-md text-light-on-surface">In Store Today</h3>
              <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-light-surface-container-lowest/75 backdrop-blur-md text-light-on-surface-variant border border-light-surface-bright/80 rounded-full">
                Scrolling Right → Left · Hover to pause
              </span>
            </div>
            {/* Dots + nav — kept for accessibility, but the marquee is autonomous */}
            <div className="flex items-center gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs px-gutter-sm" role="tablist" aria-label="Product slides">
                {showcase.slice(0, GRID).map((_, k) => (
                  <button
                    key={k}
                    type="button"
                    role="tab"
                    aria-selected={k === 0}
                    aria-label={`Slide ${k + 1}`}
                    className={`transition-colors duration-state-change ${
                      k === 0 ? "w-6 h-2.5 rounded-full bg-light-primary" : "w-2.5 h-2.5 rounded-full bg-light-outline-variant hover:bg-light-outline"
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                aria-label="Previous product"
                className="w-9 h-9 rounded-sm bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-surface-bright/80 flex items-center justify-center text-light-on-surface hover:border-light-primary transition-colors duration-state-change shadow-sm"
              >
                <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
              </button>
              <button
                type="button"
                aria-label="Next product"
                className="w-9 h-9 rounded-sm bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-surface-bright/80 flex items-center justify-center text-light-on-surface hover:border-light-primary transition-colors duration-state-change shadow-sm"
              >
                <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
              </button>
            </div>
          </div>

          <div className="rtl-marquee-wrap overflow-hidden rounded-xl border border-light-surface-bright/70 bg-light-surface-container-lowest/40 backdrop-blur-md p-gutter-md shadow-md">
            <div className="rtl-marquee-track gap-gutter-md">
              {doubled.map((p, idx) => {
                const off = p.was > p.price ? Math.round((1 - p.price / p.was) * 100) : 0;
                const isFirstSet = idx < count;
                return (
                  <button
                    key={`${p.name}-${idx}`}
                    type="button"
                    className={`w-64 shrink-0 text-left backdrop-blur-xl border border-light-surface-bright/80 rounded-lg p-gutter-md flex flex-col gap-gutter-sm justify-between shadow-sm ${
                      isFirstSet ? "bg-light-surface-container-lowest/85" : "bg-light-surface-container-lowest/75"
                    }`}
                    aria-hidden={!isFirstSet}
                  >
                    <div className="flex flex-col gap-gutter-sm">
                      <Photo
                        src={imageSrc(p.image)}
                        name={p.name}
                        className="w-full h-36 object-cover rounded-sm border border-light-surface-bright/80"
                        fallbackClassName="w-full h-36 rounded-sm border border-light-surface-bright/80 bg-light-surface-container text-light-on-surface-variant font-title text-title-md"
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
                      <span className="font-mono text-mono-md text-light-primary tabular-nums">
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

        {/* Spotlight hero card — copy LEFT (7), image RIGHT (5) */}
        <section className="flex-1 flex flex-col" aria-label="Active featured product">
          {item ? (
            <article className="bg-light-surface-container-lowest/75 backdrop-blur-xl border border-light-surface-bright/80 rounded-xl p-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center flex-1 shadow-lg">
              <div className="lg:col-span-7 flex flex-col gap-gutter-md justify-between h-full">
                <div className="flex flex-col gap-gutter-sm">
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

                  <h3 className="font-display text-display-md text-light-on-surface text-balance">{item.name}</h3>
                  <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
                    A curated selection for our neighbors.
                  </p>
                </div>

                <div className="pt-gutter-md border-t border-light-outline-variant/60 flex items-end justify-between gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    {item.was > item.price && (
                      <span className="font-mono text-mono-md text-light-on-surface-variant line-through tabular-nums">
                        Was {money(item.was)}
                      </span>
                    )}
                    {item.unit && (
                      <span className="font-body text-body-md text-light-on-surface-variant">Per {item.unit}</span>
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

              <div className="lg:col-span-5 w-full overflow-hidden rounded-md border border-light-surface-bright/70 bg-light-surface-container/60">
                <Photo
                  src={imageSrc(item.image)}
                  name={item.name}
                  className="w-full h-72 object-cover transition-opacity duration-surface-enter"
                  fallbackClassName="w-full h-72 bg-light-surface-container text-light-on-surface-variant font-display text-display-lg"
                />
              </div>
            </article>
          ) : (
            <article className="bg-light-surface-container-lowest/75 backdrop-blur-xl border border-light-surface-bright/80 rounded-xl p-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center flex-1 shadow-lg">
              <div className="lg:col-span-7 flex flex-col gap-gutter-md justify-between h-full">
                <div className="flex flex-col gap-gutter-sm">
                  <span className="font-label text-label-sm text-light-on-surface-variant uppercase">Nothing on showcase yet</span>
                  <h3 className="font-display text-display-md text-light-on-surface text-balance">
                    Add a photo to a product and it appears here
                  </h3>
                </div>
              </div>
              <div className="lg:col-span-5 w-full overflow-hidden rounded-md border border-light-surface-bright/70 bg-light-surface-container/60">
                <div className="flex h-72 w-full items-center justify-center font-display text-display-lg text-light-on-surface-variant">
                  {shopName.trim().charAt(0).toUpperCase() || "·"}
                </div>
              </div>
            </article>
          )}
        </section>

        {/* Welcome footer — glassmorphism */}
        <footer className="px-gutter-lg py-gutter-md bg-light-surface-container-lowest/70 backdrop-blur-xl border border-light-surface-bright/80 rounded-lg flex flex-wrap items-center justify-between gap-gutter-md shadow-sm">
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
      </div>
    </main>
  );
}