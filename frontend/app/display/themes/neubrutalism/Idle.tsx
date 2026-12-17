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
        className="nb-box-sm bg-light-secondary-container py-2 px-4"
        innerClassName="text-light-on-secondary-container"
      />

      {/* Header with inline banner */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {brand.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="nb-box-sm h-10 w-10 bg-white object-contain p-1" onError={(e) => (e.currentTarget.style.display = "none")} />
          )}
          <div>
            <h1 className="font-headline text-headline-md uppercase text-light-on-surface">{shopName}</h1>
            {settings.tagline && <p className="font-body text-body-md text-light-on-surface-variant">{settings.tagline}</p>}
          </div>
        </div>
        <span className="nb-box-sm flex items-center gap-1.5 bg-white px-3 py-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-success" />
          <span className="font-label text-label-sm font-bold text-light-on-surface">{settings.tillNumber ? `${settings.tillNumber} · ` : ""}Idle</span>
        </span>
      </header>

      {banner && (
        <div className="nb-box-sm flex items-center justify-between gap-3 bg-[#0037B0] px-4 py-2 text-white">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined" aria-hidden="true">campaign</span>
            <p className="font-title text-title-md font-bold">{banner.title}</p>
            {banner.subtitle && <p className="font-body text-body-md">{banner.subtitle}</p>}
          </div>
          <span className="nb-box-sm bg-[#FED01B] px-2 py-0.5 font-label text-label-sm font-bold text-[#0D0D0D]">LIVE</span>
        </div>
      )}

      {/* Hero card — 6+6 inside nb-box */}
      <div className="nb-box grid min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden bg-white p-6">
        {item ? (
          <>
            <div className="col-span-6 flex flex-col justify-center gap-4">
              {item.was > item.price && (
                <span className="nb-box-sm inline-flex w-fit items-center gap-1.5 bg-[#B71422] px-3 py-1 font-label text-label-sm font-bold text-white">
                  <span className="material-symbols-outlined text-base" aria-hidden="true">local_offer</span>
                  SAVE {money(item.was - item.price)}
                </span>
              )}
              <h2 className="font-display text-display-md text-light-on-surface">{item.name}</h2>
              <div className="flex items-baseline gap-3">
                {item.was > item.price && <s className="font-mono text-mono-md text-light-on-surface-variant">{money(item.was)}</s>}
                <span className="font-mono text-display-md font-bold text-[#0037B0]">{money(item.price)}</span>
              </div>
              {showcase.length > 1 && (
                <div className="flex gap-2">
                  {showcase.slice(0, 5).map((_, i) => (
                    <button key={i} onClick={() => setIndex(i)} className={`nb-box-sm h-8 w-8 font-mono text-mono-sm font-bold ${i === index ? "bg-[#FED01B] text-[#0D0D0D]" : "bg-white text-light-on-surface"}`}>{i + 1}</button>
                  ))}
                </div>
              )}
            </div>
            <div className="col-span-6 overflow-hidden border-2 border-light-outline">
              <ProductPhoto src={imageSrc(item.image)} name={item.name} className="h-full w-full object-cover" fallbackClassName="h-full w-full text-light-on-surface-variant" />
            </div>
          </>
        ) : (
          <div className="col-span-12 flex items-center justify-center">
            <p className="font-display text-display-md text-light-on-surface-variant uppercase">Welcome</p>
          </div>
        )}
      </div>
    </main>
  );
}
