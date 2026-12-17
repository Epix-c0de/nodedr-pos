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
    <div className="relative min-h-dvh overflow-hidden bg-gradient-to-br from-light-surface via-light-surface-container-low to-light-secondary-container/30">
      {/* Ambient orbs */}
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-teal-200/20 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 right-0 h-80 w-80 rounded-full bg-orange-200/20 blur-3xl" />

      <main className="relative z-10 flex h-dvh flex-col overflow-hidden text-light-on-surface">
        {/* Pill ticker */}
        <TickerStrip
          messages={settings.tickerMessages}
          speed={settings.tickerSpeed}
          pauseOnHover={settings.tickerPause}
          className="mx-4 mt-3 rounded-full border border-light-surface-bright/80 bg-light-surface-container-lowest/75 py-2 px-4 backdrop-blur-xl"
          innerClassName="text-light-on-surface"
        />

        {banner && (
          <div className="mx-4 mt-3 flex items-center justify-between gap-4 rounded-xl border border-light-primary bg-light-primary-container/90 px-5 py-2.5 backdrop-blur-xl">
            <p className="font-title text-title-md font-semibold text-light-on-primary">{banner.title}</p>
            {banner.subtitle && <p className="font-body text-body-md text-light-on-primary-container">{banner.subtitle}</p>}
            <span className="rounded-full bg-light-primary px-3 py-1 font-label text-label-sm text-light-on-primary">LIVE NOW</span>
          </div>
        )}

        <header className="flex items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            {brand.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="h-10 w-10 rounded-xl bg-white object-contain p-0.5" onError={(e) => (e.currentTarget.style.display = "none")} />
            )}
            <div>
              <h1 className="font-headline text-headline-lg text-light-on-surface">{shopName}</h1>
              {settings.tagline && <p className="font-body text-body-md text-light-on-surface-variant">{settings.tagline}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-light-surface-bright/80 bg-light-surface-container-lowest/75 px-4 py-2 backdrop-blur-xl">
            <span className="h-2.5 w-2.5 rounded-full bg-success" />
            <span className="font-label text-label-sm text-light-on-surface-variant">
              {settings.tillNumber ? `${settings.tillNumber} · ` : ""}Idle Showcase
            </span>
          </div>
        </header>

        <div className="grid flex-1 grid-cols-12 gap-6 overflow-hidden px-6 pb-6">
          {item ? (
            <>
              <section className="col-span-6 flex flex-col justify-center gap-5">
                {item.was > item.price && (
                  <span className="inline-flex w-fit rounded-full bg-light-secondary-container px-3 py-1 font-label text-label-sm text-light-on-secondary-container">
                    Save {money(item.was - item.price)}
                  </span>
                )}
                <h2 className="font-display text-display-md text-light-on-surface leading-tight">{item.name}</h2>
                <div className="flex items-baseline gap-3">
                  {item.was > item.price && <s className="font-mono text-mono-md text-light-on-surface-variant">{money(item.was)}</s>}
                  <span className="font-mono text-display-md font-bold text-light-primary">{money(item.price)}</span>
                </div>
                {showcase.length > 1 && (
                  <div className="flex gap-2">
                    {showcase.map((_, i) => (
                      <button key={i} onClick={() => setIndex(i)} className={`h-2 rounded-full transition-all ${i === index ? "w-6 bg-light-primary" : "w-2 bg-light-outline-variant"}`} aria-label={`Product ${i + 1}`} />
                    ))}
                  </div>
                )}
              </section>
              <div className="col-span-6 overflow-hidden rounded-xl border border-light-surface-bright/80 bg-light-surface-container-lowest/75 backdrop-blur-xl shadow-lg">
                <ProductPhoto src={imageSrc(item.image)} name={item.name} className="h-full w-full object-contain" />
              </div>
            </>
          ) : (
            <div className="col-span-12 flex items-center justify-center">
              <p className="font-display text-display-md text-light-on-surface-variant">Welcome 👋</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
