"use client";

import { useEffect, useRef, useState } from "react";
import { TickerStrip } from "../../components/TickerStrip";
import { ProductPhoto } from "../../components/ProductPhoto";
import type { DisplayProps } from "../types";

export function Idle({ showcase, banner, brand, money, imageSrc, shopName, settings, keyQuery }: DisplayProps) {
  const [index, setIndex] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (showcase.length <= 1) return;
    timer.current = setInterval(() => setIndex((i) => (i + 1) % showcase.length), 6000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [showcase.length]);

  const item = showcase.length > 0 ? showcase[index] : null;

  return (
    <main className="dsp-classic flex h-dvh flex-col overflow-hidden bg-light-surface text-light-on-surface">
      {/* Ticker */}
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="border-b border-light-outline-variant bg-light-surface-container-highest py-2 px-4"
        innerClassName="text-light-on-surface"
      />

      {/* Banner */}
      {banner && (
        <div className="flex items-center justify-between gap-4 border-b border-light-primary bg-light-primary-container px-6 py-3 text-light-on-primary-container">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-light-on-primary text-xl" aria-hidden="true">campaign</span>
            <div>
              <p className="font-title text-title-md font-semibold text-light-on-primary">{banner.title}</p>
              {banner.subtitle && <p className="font-body text-body-md">{banner.subtitle}</p>}
            </div>
          </div>
          <span className="rounded-full bg-light-primary px-3 py-1 font-label text-label-sm text-light-on-primary">LIVE NOW</span>
        </div>
      )}

      {/* Header */}
      <header className="flex items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-3">
          {brand.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="h-10 w-10 rounded-lg bg-white object-contain p-0.5" onError={(e) => (e.currentTarget.style.display = "none")} />
          )}
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">{shopName}</h1>
            {settings.tagline && <p className="font-body text-body-md text-light-on-surface-variant">{settings.tagline}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-4 py-2">
          <span className="h-2.5 w-2.5 rounded-full bg-success" role="status" aria-label="Idle showcase active" />
          <span className="font-label text-label-sm text-light-on-surface-variant">
            {settings.tillNumber ? `${settings.tillNumber} · ` : ""}Idle Showcase
          </span>
        </div>
      </header>

      {/* Featured product stage */}
      <div className="grid flex-1 grid-cols-12 gap-6 overflow-hidden px-6 pb-6">
        {item ? (
          <>
            {/* Left — editorial copy */}
            <section className="col-span-6 flex flex-col justify-center gap-4" aria-label="Featured product">
              {item.was > item.price && (
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-light-secondary-container px-3 py-1 font-label text-label-sm text-light-on-secondary-container">
                  <span className="material-symbols-outlined text-base" aria-hidden="true">local_offer</span>
                  Save {money(item.was - item.price)}
                </span>
              )}
              <h2 className="font-display text-display-md text-light-on-surface leading-tight">{item.name}</h2>
              <div className="flex items-baseline gap-3">
                {item.was > item.price && (
                  <s className="font-mono text-mono-md text-light-on-surface-variant">{money(item.was)}</s>
                )}
                <span className="font-mono text-display-md text-light-primary font-bold">{money(item.price)}</span>
              </div>
              {/* Dot navigation */}
              {showcase.length > 1 && (
                <div className="flex gap-2 mt-2" role="tablist">
                  {showcase.map((_, i) => (
                    <button
                      key={i}
                      role="tab"
                      aria-selected={i === index}
                      onClick={() => setIndex(i)}
                      className={`h-2 rounded-full transition-all ${i === index ? "w-6 bg-light-primary" : "w-2 bg-light-outline-variant"}`}
                      aria-label={`Product ${i + 1}`}
                    />
                  ))}
                </div>
              )}
            </section>
            {/* Right — product image */}
            <div className="col-span-6 flex items-center justify-center overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface-container">
              <ProductPhoto
                src={imageSrc(item.image)}
                name={item.name}
                className="h-full w-full object-contain"
                fallbackClassName="h-full w-full text-light-on-surface-variant"
              />
            </div>
          </>
        ) : (
          <div className="col-span-12 flex items-center justify-center">
            <p className="font-display text-display-md text-light-on-surface-variant">Welcome 👋</p>
          </div>
        )}
      </div>
    </main>
  );
}
