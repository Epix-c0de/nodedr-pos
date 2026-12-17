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
 * Fluent Idle Showcase — reference: customer_display_fluent_idle_showcase_carousel.
 *
 * 4/8 split (Mica navigation rail + Featured stage):
 * - Left 4: Vertical "In Store Today" queue with active item highlighted
 * - Right 8: Hero image, badge/category, dots navigation, price
 * - Azure/amber color scheme, Plus Jakarta Sans / Inter fonts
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
    <main className="min-h-dvh bg-light-surface text-light-on-surface antialiased flex flex-col gap-gutter-md p-gutter-lg max-w-screen-2xl mx-auto">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="top-ticker-wrap overflow-hidden rounded bg-light-surface-container-lowest border border-light-outline-variant py-gutter-sm px-gutter-md shadow-sm"
        itemClass="text-light-on-surface"
        itemVariantClass="text-light-on-surface-variant"
      />

      <div id="carousel-stage" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg flex-1 items-stretch">
        {/* Left 4: Mica Navigation Rail + Vertical Queue */}
        <aside className="lg:col-span-4 bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-lg flex flex-col justify-between gap-gutter-md shadow-sm">
          <div className="flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <div className="w-11 h-11 rounded bg-light-primary flex items-center justify-center shadow-sm shrink-0" aria-hidden="true">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect x="3" y="3" width="8" height="8" rx="1.5" fill="var(--color-light-on-primary)" />
                    <rect x="13" y="3" width="8" height="8" rx="4" fill="var(--color-light-secondary)" />
                    <rect x="3" y="13" width="18" height="8" rx="1.5" fill="var(--color-light-on-primary-container)" />
                  </svg>
                </div>
                <div>
                  <h1 className="font-headline text-headline-md text-light-on-surface">{shopName}</h1>
                  <p className="font-body text-body-md text-light-on-surface-variant">{tillLabel(settings.tillNumber).replace("·", "").trim()} · Idle Showcase</p>
                </div>
              </div>
              <span className="inline-block w-3 h-3 rounded-full bg-success shrink-0" role="status" aria-label="Live showcase active" />
            </header>

            {banner && (
              <div role="region" aria-label="Live promotional banner" className="p-gutter-md bg-light-primary-container text-light-on-primary-container rounded border border-light-primary shadow-sm flex items-center justify-between gap-gutter-sm">
                <div>
                  <h2 className="font-title text-title-md text-light-on-primary">{banner.title}</h2>
                  {banner.subtitle && <p className="font-body text-body-md text-light-on-primary-container">{banner.subtitle}</p>}
                </div>
                <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-light-primary text-light-on-primary rounded-full">LIVE</span>
              </div>
            )}

            {/* Vertical In-Store Today Queue */}
            <div className="flex flex-col gap-gutter-sm flex-1 justify-center" aria-label="In store today queue">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h3 className="font-title text-title-md text-light-on-surface">In Store Today</h3>
                <span className="font-label text-label-sm text-light-on-surface-variant">{Math.min(5, showcase.length)} featured</span>
              </div>

              {showcase.slice(0, 5).map((p, k) => {
                const active = k === index;
                const off = p.was > p.price ? Math.round((1 - p.price / p.was) * 100) : 0;
                return (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => setIndex(k)}
                    className={`w-full text-left p-gutter-sm bg-light-surface-container-lowest rounded-sm flex items-center justify-between gap-gutter-sm shadow-sm ${
                      active ? "border-2 border-light-primary" : "border border-light-outline-variant hover:border-light-primary"
                    }`}
                  >
                    <div className="flex items-center gap-gutter-sm">
                      <Photo
                        src={imageSrc(p.image)}
                        name={p.name}
                        className="w-12 h-12 shrink-0 object-cover rounded-sm border border-light-outline-variant"
                        fallbackClassName="w-12 h-12 shrink-0 rounded-sm border border-light-outline-variant bg-light-surface-container text-light-on-surface-variant font-title text-title-md"
                      />
                      <div>
                        <span className="font-title text-title-md text-light-on-surface block">{p.name}</span>
                        <span className={`font-label text-label-sm ${off > 0 ? "text-light-secondary" : "text-light-on-surface-variant"}`}>
                          {off > 0 ? `Happy Hour -${off}%` : p.category || "In Stock"}
                        </span>
                      </div>
                    </div>
                    <span className={`font-mono text-mono-md tabular-nums ${active ? "text-light-primary" : "text-light-on-surface"}`}>{money(p.price)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right 8: Featured Product Stage */}
        <section className="lg:col-span-8 flex flex-col gap-gutter-lg" aria-label="Featured store products carousel">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col justify-between gap-gutter-lg flex-1 shadow-md">
            <div className="w-full overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container">
              <Photo
                src={item ? imageSrc(item.image) : null}
                name={item?.name || shopName}
                className="w-full h-96 object-cover"
                fallbackClassName="w-full h-96 bg-light-surface-container text-light-on-surface-variant font-display text-display-lg"
              />
            </div>

            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm">
                  <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-light-secondary-container text-light-on-secondary-container rounded-full">
                    <span className="material-symbols-outlined text-light-on-secondary-container" aria-hidden="true">local_offer</span>
                    <span className="font-label text-label-sm uppercase">Happy Hour -{discount > 0 ? discount : 15}%</span>
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                    {item?.category ? `${item.category} · In Stock` : "In Stock"}
                  </span>
                </div>

                <div className="flex items-center gap-gutter-sm">
                  <div className="flex items-center gap-gutter-xs px-gutter-sm" role="tablist" aria-label="Product slides">
                    {showcase.slice(0, 5).map((_, k) => (
                      <button
                        key={k}
                        type="button"
                        role="tab"
                        aria-selected={k === index}
                        aria-label={`Slide ${k + 1}`}
                        onClick={() => setIndex(k)}
                        className={`transition-colors duration-state-change ${
                          k === index ? "w-6 h-2.5 rounded-full bg-light-primary" : "w-2.5 h-2.5 rounded-full bg-light-outline-variant hover:bg-light-outline"
                        }`}
                      />
                    ))}
                  </div>
                  <button type="button" aria-label="Previous product" onClick={() => setIndex((i) => (i - 1 + count) % count)} className="w-9 h-9 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center text-light-on-surface hover:border-light-primary">
                    <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
                  </button>
                  <button type="button" aria-label="Next product" onClick={() => setIndex((i) => (i + 1) % count)} className="w-9 h-9 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center text-light-on-surface hover:border-light-primary">
                    <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-end pt-gutter-sm border-t border-light-outline-variant">
                <div className="md:col-span-8 flex flex-col gap-gutter-xs">
                  <h3 className="font-display text-display-lg text-light-on-surface text-balance">{item?.name || "Select a product"}</h3>
                  <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
                    A curated selection for our neighbors.
                  </p>
                </div>
                <div className="md:col-span-4 text-right flex flex-col items-end gap-gutter-xs">
                  {item && item.was > item.price && (
                    <span className="font-mono text-mono-md text-light-on-surface-variant line-through tabular-nums">Was {money(item.was)}</span>
                  )}
                  {item && (
                    <span className="font-mono text-display-lg text-light-primary tabular-nums">{money(item.price)}</span>
                  )}
                  {item?.unit && <span className="font-body text-body-md text-light-on-surface-variant">Per {item.unit}</span>}
                </div>
              </div>
            </div>
          </article>

          <footer className="px-gutter-lg py-gutter-md bg-light-surface-container-lowest border border-light-outline-variant rounded flex flex-wrap items-center justify-between gap-gutter-md shadow-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-light-primary" aria-hidden="true">waving_hand</span>
              <span className="font-body text-body-md text-light-on-surface">Welcome to {shopName} — place your items on the counter whenever you&apos;re ready.</span>
            </div>
            {settings.whatsapp && (
              <span className="font-label text-label-sm text-light-on-surface-variant">WhatsApp Orders · {settings.whatsapp}</span>
            )}
          </footer>
        </section>
      </div>
    </main>
  );
}