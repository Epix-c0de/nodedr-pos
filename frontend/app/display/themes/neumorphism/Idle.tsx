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
 * Neumorphism Idle Showcase — reference: customer_display_neumorphism_idle_showcase_carousel.
 *
 * 6/6 split with soft extruded/inset shadows:
 * - Left 6: neu-raised hero card with neu-inset image well
 * - Right 6: 2x2 gallery with neu-raised-sm / neu-inset cards
 * - Olive/amber color scheme, Alatsi / Instrument Sans fonts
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
        className="top-ticker-wrap overflow-hidden rounded-full bg-light-primary-container text-light-on-primary-container py-gutter-sm px-gutter-md neu-raised-sm"
        itemClass="text-light-on-primary"
        itemVariantClass="text-light-on-primary-container"
      />

      <header className="flex items-center justify-between gap-gutter-md px-gutter-xs">
        <div className="flex items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-md bg-light-surface neu-raised-sm flex items-center justify-center" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="3" y="3" width="8" height="8" rx="2" fill="var(--color-light-primary)" />
              <rect x="13" y="3" width="8" height="8" rx="4" fill="var(--color-light-secondary)" />
              <rect x="3" y="13" width="18" height="8" rx="2" fill="var(--color-light-primary-container)" />
            </svg>
          </div>
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">{shopName}</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">Neighborhood Pantry &amp; Goods</p>
          </div>
        </div>

        <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm bg-light-surface neu-inset rounded-full">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-success" role="status" aria-label="Live showcase active" />
          <span className="font-label text-label-sm text-light-on-surface-variant">{tillLabel(settings.tillNumber).replace("·", "").trim()}Idle Showcase</span>
        </div>
      </header>

      <section id="carousel-stage" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg flex-1 items-stretch" aria-label="Featured store products">
        {/* Left 6: Extruded Hero Product Card */}
        <article className="lg:col-span-6 bg-light-surface neu-raised rounded-xl p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-md">
              <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-light-secondary-container text-light-on-secondary-container rounded-full">
                <span className="material-symbols-outlined text-light-on-secondary-container" aria-hidden="true">local_offer</span>
                <span className="font-label text-label-sm uppercase">Happy Hour -{discount > 0 ? discount : 15}%</span>
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                {item?.category ? `${item.category} · In Stock` : "In Stock"}
              </span>
            </div>

            <div className="p-gutter-sm rounded-lg bg-light-surface neu-inset">
              <Photo
                src={item ? imageSrc(item.image) : null}
                name={item?.name || shopName}
                className="w-full h-80 object-cover rounded-sm"
                fallbackClassName="w-full h-80 bg-light-surface text-light-on-surface-variant font-display text-display-lg"
              />
            </div>

            <h3 className="font-display text-display-md text-light-on-surface text-balance">{item?.name || "Select a product"}</h3>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
              A curated selection for our neighbors.
            </p>
          </div>

          <div className="p-gutter-md rounded-lg bg-light-surface neu-inset flex items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              {item && item.was > item.price && (
                <span className="font-mono text-mono-md text-light-on-surface-variant line-through tabular-nums">Was {money(item.was)}</span>
              )}
              {item?.unit && <span className="font-body text-body-md text-light-on-surface-variant">Per {item.unit}</span>}
            </div>
            <div className="text-right">
              <span className="font-label text-label-sm text-light-on-surface-variant block uppercase">Today&apos;s Price</span>
              {item && <span className="font-mono text-display-lg text-light-primary tabular-nums">{money(item.price)}</span>}
            </div>
          </div>
        </article>

        {/* Right 6: Tactile Gallery Grid + Controls */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-md justify-between">
          <div className="flex items-center justify-between gap-gutter-md">
            <h4 className="font-headline text-headline-md text-light-on-surface">In Store Today</h4>
            <div className="flex items-center gap-gutter-sm">
              <button type="button" aria-label="Previous product" onClick={() => setIndex((i) => (i - 1 + count) % count)} className="w-10 h-10 rounded-full bg-light-surface neu-raised-sm flex items-center justify-center text-light-on-surface hover:text-light-primary transition-colors duration-state-change">
                <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
              </button>
              <button type="button" aria-label="Next product" onClick={() => setIndex((i) => (i + 1) % count)} className="w-10 h-10 rounded-full bg-light-surface neu-raised-sm flex items-center justify-center text-light-on-surface hover:text-light-primary transition-colors duration-state-change">
                <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md flex-1">
            {showcase.slice(0, 4).map((p, k) => {
              const active = k === index;
              const off = p.was > p.price ? Math.round((1 - p.price / p.was) * 100) : 0;
              return (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => setIndex(k)}
                  className={`text-left rounded-lg p-gutter-md flex flex-col gap-gutter-sm justify-between ${
                    active ? "bg-light-surface neu-inset" : "bg-light-surface neu-raised-sm"
                  }`}
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <Photo
                      src={imageSrc(p.image)}
                      name={p.name}
                      className="w-full h-36 object-cover rounded-sm"
                      fallbackClassName="w-full h-36 rounded-sm bg-light-surface text-light-on-surface-variant font-title text-title-md"
                    />
                    <span className="font-title text-title-md text-light-on-surface">{p.name}</span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className={`font-mono text-mono-md tabular-nums ${active ? "text-light-primary" : "text-light-on-surface"}`}>{money(p.price)}</span>
                    {off > 0 && (
                      <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-light-secondary-container text-light-on-secondary-container rounded-full">-{off}%</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <footer className="px-gutter-lg py-gutter-md bg-light-surface neu-inset rounded-lg flex items-center justify-between gap-gutter-md">
            <span className="font-body text-body-md text-light-on-surface">Hover to pause · Tap any item to preview</span>
            {settings.whatsapp && (
              <span className="font-label text-label-sm text-light-on-surface-variant">{settings.whatsapp}</span>
            )}
          </footer>
        </div>
      </section>
    </main>
  );
}