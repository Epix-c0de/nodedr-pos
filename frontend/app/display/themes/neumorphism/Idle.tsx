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
    <main className="flex h-dvh flex-col gap-5 overflow-hidden bg-[#EAECE5] p-6 text-[#1F1A22]">
      {/* Raised pill ticker */}
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="neu-raised-sm rounded-full bg-light-primary-container py-2 px-5"
        innerClassName="text-light-on-primary"
      />

      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {brand.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="neu-raised-sm h-11 w-11 rounded-xl bg-[#EAECE5] object-contain p-1" onError={(e) => (e.currentTarget.style.display = "none")} />
          )}
          <div>
            <h1 className="font-headline text-headline-lg text-[#1F1A22]">{shopName}</h1>
            {settings.tagline && <p className="font-body text-body-md text-[#6c6f66]">{settings.tagline}</p>}
          </div>
        </div>
        <span className="neu-inset flex items-center gap-2 rounded-full bg-[#EAECE5] px-4 py-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#15803D]" />
          <span className="font-label text-label-sm text-[#6c6f66]">{settings.tillNumber ? `${settings.tillNumber} · ` : ""}Idle Showcase</span>
        </span>
      </header>

      {banner && (
        <div className="neu-raised-sm flex items-center justify-between gap-3 rounded-xl bg-[#EAECE5] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#154212]" aria-hidden="true">campaign</span>
            <p className="font-title text-title-md font-semibold text-[#1F1A22]">{banner.title}</p>
            {banner.subtitle && <p className="font-body text-body-md text-[#6c6f66]">{banner.subtitle}</p>}
          </div>
          <span className="rounded-full bg-[#BCF0AE] px-3 py-0.5 font-label text-label-sm font-bold text-[#154212]">LIVE NOW</span>
        </div>
      )}

      {/* 6+6: extruded hero card + 2×2 gallery */}
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden">
        {item ? (
          <>
            {/* Hero card */}
            <section className="neu-raised col-span-6 flex flex-col gap-4 overflow-hidden rounded-2xl bg-[#EAECE5] p-6">
              {item.was > item.price && (
                <span className="neu-raised-sm inline-flex w-fit items-center gap-1.5 rounded-full bg-[#EAECE5] px-3 py-1">
                  <span className="material-symbols-outlined text-base text-[#9B4500]" aria-hidden="true">local_offer</span>
                  <span className="font-label text-label-sm text-[#9B4500]">Save {money(item.was - item.price)}</span>
                </span>
              )}
              <h2 className="font-display text-display-lg font-normal text-[#1F1A22]">{item.name}</h2>
              <div className="neu-inset rounded-xl bg-[#EAECE5] px-4 py-3">
                <div className="flex items-baseline gap-3">
                  {item.was > item.price && <s className="font-mono text-mono-md text-[#6c6f66]">{money(item.was)}</s>}
                  <span className="font-mono text-display-md font-bold text-[#154212]">{money(item.price)}</span>
                </div>
              </div>
              {showcase.length > 1 && (
                <div className="mt-auto flex gap-2">
                  {showcase.slice(0, 5).map((_, i) => (
                    <button key={i} onClick={() => setIndex(i)} className={`h-2 rounded-full transition-all ${i === index ? "neu-inset w-6 bg-[#BCF0AE]" : "w-2 bg-[#c8cbc1]"}`} aria-label={`Product ${i + 1}`} />
                  ))}
                </div>
              )}
            </section>

            {/* 2×2 gallery */}
            <section className="col-span-6 grid grid-cols-2 grid-rows-2 gap-4 overflow-hidden">
              {showcase.slice(0, 4).map((g, gi) => (
                <button
                  key={gi}
                  type="button"
                  onClick={() => setIndex(gi)}
                  className={`neu-raised-sm flex flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl bg-[#EAECE5] p-3 ${gi === index ? "neu-inset" : ""}`}
                >
                  <ProductPhoto src={imageSrc(g.image)} name={g.name} className="h-3/4 w-full object-contain" fallbackClassName="h-3/4 w-full text-[#6c6f66]" />
                  <p className="line-clamp-1 font-title text-title-md text-[#1F1A22]">{g.name}</p>
                  <p className="font-mono text-mono-sm font-bold text-[#154212]">{money(g.price)}</p>
                </button>
              ))}
            </section>
          </>
        ) : (
          <div className="col-span-12 neu-raised flex items-center justify-center rounded-2xl bg-[#EAECE5]">
            <p className="font-display text-display-md text-[#6c6f66]">Welcome 👋</p>
          </div>
        )}
      </div>
    </main>
  );
}
