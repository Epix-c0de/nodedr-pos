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
    timer.current = setInterval(() => setIndex((i) => (i + 1) % showcase.length), 5000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [showcase.length]);

  const item = showcase.length > 0 ? showcase[index] : null;

  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-dark-surface text-dark-on-surface">
      {/* Full-bleed crimson ticker */}
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed === "normal" ? "fast" : settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="bg-[#DC2626] py-1.5"
        innerClassName="text-[#FFEDD5]"
      />

      {banner && (
        <div className="bf-reveal flex items-center justify-between gap-4 bg-dark-primary-container px-6 py-2 text-dark-on-primary-container">
          <p className="font-title text-title-md font-bold text-dark-primary">{banner.title}</p>
          {banner.subtitle && <p className="font-body text-body-md">{banner.subtitle}</p>}
          <span className="rounded-full bg-[#FEA619] px-3 py-0.5 font-label text-label-sm font-bold text-[#231E26]">LIVE NOW</span>
        </div>
      )}

      {/* Header with flash countdown badge */}
      <header className="flex items-center justify-between gap-4 px-6 py-3">
        <div className="flex items-center gap-3">
          {brand.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="h-9 w-9 rounded bg-white object-contain p-0.5" onError={(e) => (e.currentTarget.style.display = "none")} />
          )}
          <div>
            <h1 className="font-headline text-headline-md uppercase text-dark-on-surface">{shopName}</h1>
            {settings.tagline && <p className="font-body text-body-md text-dark-on-surface-variant">{settings.tagline}</p>}
          </div>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-dark-surface-container-high px-3 py-1.5 font-mono text-mono-sm font-bold text-[#FEA619]">
          <span className="material-symbols-outlined text-base" aria-hidden="true">timer</span>
          Doorbusters Live
        </span>
      </header>

      {/* 5+7 editorial split */}
      <div className="grid min-h-0 flex-1 grid-cols-12 overflow-hidden">
        {/* Left editorial stack */}
        <section className="col-span-5 flex flex-col justify-center gap-4 px-8">
          {item ? (
            <>
              {item.was > item.price && (
                <span className="bf-reveal inline-flex w-fit items-center gap-1.5 rounded-full bg-[#DC2626] px-3 py-1 font-label text-label-sm font-bold text-white">
                  <span className="material-symbols-outlined text-base" aria-hidden="true">bolt</span>
                  Black Friday −{Math.round(((item.was - item.price) / item.was) * 100)}%
                </span>
              )}
              <h2 className="bf-reveal bf-delay-1 font-display text-display-lg text-dark-on-surface">{item.name}</h2>
              <div className="flex items-baseline gap-3">
                {item.was > item.price && <s className="font-mono text-mono-md text-dark-on-surface-variant">{money(item.was)}</s>}
                <span className="font-mono text-display-md font-bold text-[#FEA619]">{money(item.price)}</span>
              </div>
              {/* Chapter selector */}
              {showcase.length > 1 && (
                <div className="mt-2 flex gap-2">
                  {showcase.slice(0, 5).map((_, i) => (
                    <button key={i} onClick={() => setIndex(i)} className={`font-mono text-mono-sm px-2 py-1 border transition-all ${i === index ? "border-[#FEA619] text-[#FEA619] font-bold" : "border-dark-outline-variant text-dark-on-surface-variant"}`}>
                      {String(i + 1).padStart(2, "0")}
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="font-display text-display-md text-dark-on-surface-variant">Welcome</p>
          )}
        </section>

        {/* Right full-bleed photography with Ken Burns zoom */}
        <div className="col-span-7 overflow-hidden border-l border-dark-outline-variant">
          {item ? (
            <ProductPhoto
              src={imageSrc(item.image)}
              name={item.name}
              className="h-full w-full object-cover ken-burns"
              fallbackClassName="h-full w-full bg-dark-surface-container text-dark-on-surface-variant"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-dark-surface-container" />
          )}
        </div>
      </div>
    </main>
  );
}
