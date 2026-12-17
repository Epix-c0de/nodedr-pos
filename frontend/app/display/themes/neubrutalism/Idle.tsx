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
 * Neubrutalism Idle Showcase — reference: customer_display_neubrutalism_idle_showcase_carousel.
 *
 * Brutalist aesthetic: 3px borders, 6px drop shadows, ink (#0D0D0D) outlines
 * Cobalt/yellow/coral color scheme, Red Hat Display / Commissioner fonts
 * nb-box / nb-box-sm utility classes from display.css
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
            <span className="inline-block w-3 h-3 rounded-full bg-success border border-light-outline" role="status" aria-label="Live showcase active" />
            <span className="font-label text-label-sm uppercase">{tillLabel(settings.tillNumber).replace("·", "").trim()}Idle</span>
          </div>
        </div>
      </header>

      <section id="carousel-stage" className="flex-1 flex flex-col gap-gutter-lg" aria-label="Featured store products carousel">
        <article className="bg-light-surface-container-lowest rounded nb-box p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-6 overflow-hidden rounded border-2 border-light-outline">
            <Photo
              src={item ? imageSrc(item.image) : null}
              name={item?.name || shopName}
              className="w-full h-80 object-cover"
              fallbackClassName="w-full h-80 bg-light-surface-container text-light-on-surface-variant font-display text-display-lg"
            />
          </div>

          <div className="lg:col-span-6 flex flex-col gap-gutter-lg justify-between">
            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-light-secondary-container text-light-on-secondary-container border-2 border-light-outline rounded-full">
                  <span className="material-symbols-outlined" aria-hidden="true">local_offer</span>
                  <span className="font-label text-label-sm uppercase">Happy Hour -{discount > 0 ? discount : 15}%</span>
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                  {item?.category ? `${item.category} · In Stock` : "In Stock"}
                </span>
              </div>

              <h3 className="font-display text-display-lg text-light-on-surface text-balance">{item?.name || "Select a product"}</h3>
              <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
                A curated selection for our neighbors.
              </p>
            </div>

            <div className="pt-gutter-lg border-t-2 border-light-outline flex items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                {item && item.was > item.price && (
                  <span className="font-mono text-mono-md text-light-on-surface-variant line-through tabular-nums">Was {money(item.was)}</span>
                )}
                {item?.unit && <span className="font-body text-body-md text-light-on-surface-variant">Per {item.unit}</span>}
              </div>
              <div className="px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded nb-box-sm text-right">
                <span className="font-label text-label-sm block uppercase">Today&apos;s Price</span>
                {item && <span className="font-mono text-display-lg tabular-nums">{money(item.price)}</span>}
              </div>
            </div>
          </div>
        </article>

        <div className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <h4 className="font-headline text-headline-md text-light-on-surface uppercase">In Store Today</h4>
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
                    className={`transition-all duration-state-change ${
                      k === index ? "w-6 h-3 rounded-full bg-light-primary border border-light-outline" : "w-3 h-3 rounded-full bg-light-surface-container-high border border-light-outline"
                    }`}
                  />
                ))}
              </div>
              <button type="button" aria-label="Previous product" onClick={() => setIndex((i) => (i - 1 + count) % count)} className="w-10 h-10 rounded bg-light-surface-container-lowest nb-box-sm flex items-center justify-center">
                <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
              </button>
              <button type="button" aria-label="Next product" onClick={() => setIndex((i) => (i + 1) % count)} className="w-10 h-10 rounded bg-light-surface-container-lowest nb-box-sm flex items-center justify-center">
                <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-md items-stretch">
            {showcase.slice(0, 5).map((p, k) => {
              const active = k === index;
              const off = p.was > p.price ? Math.round((1 - p.price / p.was) * 100) : 0;
              return (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => setIndex(k)}
                  className={`text-left rounded nb-box-sm p-gutter-md flex flex-col gap-gutter-sm h-full justify-between ${
                    active
                      ? "bg-light-secondary-container text-light-on-secondary-container"
                      : "bg-light-surface-container-lowest"
                  }`}
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <Photo
                      src={imageSrc(p.image)}
                      name={p.name}
                      className="w-full h-24 object-cover rounded border-2 border-light-outline"
                      fallbackClassName="w-full h-24 rounded border-2 border-light-outline bg-light-surface-container text-light-on-surface-variant font-title text-title-md"
                    />
                    <span className="font-title text-title-md text-balance">{p.name}</span>
                  </div>
                  <span className="font-mono text-mono-md tabular-nums">{money(p.price)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="px-gutter-lg py-gutter-md bg-light-surface-container-lowest rounded nb-box-sm flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="material-symbols-outlined text-light-primary" aria-hidden="true">waving_hand</span>
          <span className="font-body text-body-md text-light-on-surface">Welcome to {shopName} — place your items on the counter whenever you&apos;re ready.</span>
        </div>
        {settings.whatsapp && (
          <span className="font-label text-label-sm uppercase">WhatsApp Orders · {settings.whatsapp}</span>
        )}
      </footer>
    </main>
  );
}