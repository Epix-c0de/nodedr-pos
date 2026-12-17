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
    <main className="flex h-dvh flex-col gap-4 overflow-hidden bg-light-surface p-6 text-light-on-surface">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="rounded border border-light-outline-variant bg-white py-2 px-4 shadow-sm"
        innerClassName="text-light-on-surface"
      />

      {/* 4+8: mica rail + workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden">

        {/* Left 4-col mica rail */}
        <aside className="col-span-4 flex flex-col gap-4 overflow-hidden rounded border border-light-outline-variant bg-light-surface-container-low p-4 shadow-sm">
          <div className="flex items-center gap-3">
            {brand.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="h-10 w-10 rounded bg-white object-contain p-0.5" onError={(e) => (e.currentTarget.style.display = "none")} />
            )}
            <div>
              <h1 className="font-headline text-headline-md text-light-on-surface">{shopName}</h1>
              {settings.tagline && <p className="font-body text-body-md text-light-on-surface-variant">{settings.tagline}</p>}
            </div>
          </div>

          {/* Banner card in rail */}
          {banner && (
            <div className="rounded border border-light-primary bg-light-primary-container px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-base text-light-on-primary" aria-hidden="true">campaign</span>
                <p className="font-title text-title-md font-semibold text-light-on-primary">{banner.title}</p>
              </div>
              {banner.subtitle && <p className="mt-0.5 font-body text-body-md text-light-on-primary-container">{banner.subtitle}</p>}
              <span className="mt-1 inline-block rounded-full bg-light-primary px-2 py-0.5 font-label text-label-sm text-light-on-primary">LIVE</span>
            </div>
          )}

          {/* Status */}
          <span className="flex items-center gap-2 rounded border border-light-outline-variant bg-white px-3 py-1.5 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-success" />
            <span className="font-label text-label-sm text-light-on-surface-variant">{settings.tillNumber ? `${settings.tillNumber} · ` : ""}Idle</span>
          </span>

          {/* Vertical "In Store Today" queue */}
          <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto">
            <p className="font-label text-label-sm font-semibold uppercase tracking-wider text-light-on-surface-variant">In Store Today</p>
            {showcase.slice(0, 5).map((p, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                className={`flex items-center gap-2.5 rounded border px-2.5 py-1.5 text-left transition-colors ${i === index ? "border-2 border-light-primary bg-white" : "border-transparent bg-white/60 hover:bg-white"}`}
              >
                <ProductPhoto src={imageSrc(p.image)} name={p.name} className="h-9 w-9 shrink-0 rounded" fallbackClassName="h-9 w-9 shrink-0 rounded bg-light-surface-container text-light-on-surface-variant" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-title text-title-md text-light-on-surface">{p.name}</span>
                </span>
                <span className="font-mono text-mono-sm font-bold text-light-primary">{money(p.price)}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Right 8-col featured stage */}
        <section className="col-span-8 flex flex-col gap-4 overflow-hidden">
          {item ? (
            <div className="grid min-h-0 flex-1 grid-cols-12 gap-4 rounded border border-light-outline-variant bg-white p-4 shadow-sm">
              <div className="col-span-7 flex flex-col justify-center gap-4">
                {item.was > item.price && (
                  <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-light-secondary-container px-3 py-1 font-label text-label-sm text-light-on-secondary-container">
                    <span className="material-symbols-outlined text-base" aria-hidden="true">local_offer</span>
                    Save {money(item.was - item.price)}
                  </span>
                )}
                <h2 className="font-display text-display-md text-light-on-surface">{item.name}</h2>
                <div className="flex items-baseline gap-3">
                  {item.was > item.price && <s className="font-mono text-mono-md text-light-on-surface-variant">{money(item.was)}</s>}
                  <span className="font-mono text-display-md font-bold text-light-primary">{money(item.price)}</span>
                </div>
              </div>
              <div className="col-span-5 overflow-hidden rounded border border-light-outline-variant bg-light-surface-container">
                <ProductPhoto src={imageSrc(item.image)} name={item.name} className="h-full w-full object-contain" fallbackClassName="h-full w-full text-light-on-surface-variant" />
              </div>
            </div>
          ) : (
            <div className="flex flex-1 items-center justify-center rounded border border-light-outline-variant bg-white shadow-sm">
              <p className="font-display text-display-md text-light-on-surface-variant">Welcome 👋</p>
            </div>
          )}
          {/* Prev/next */}
          {showcase.length > 1 && (
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setIndex((i) => (i - 1 + showcase.length) % showcase.length)} className="flex h-9 w-9 items-center justify-center rounded border border-light-outline-variant bg-white shadow-sm hover:bg-light-surface-container" aria-label="Previous">‹</button>
              <button type="button" onClick={() => setIndex((i) => (i + 1) % showcase.length)} className="flex h-9 w-9 items-center justify-center rounded border border-light-outline-variant bg-white shadow-sm hover:bg-light-surface-container" aria-label="Next">›</button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
