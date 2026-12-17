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
    <main className="grid h-dvh grid-cols-12 overflow-hidden bg-light-surface text-light-on-surface">
      {/* Left 4-col pine sidebar */}
      <aside className="col-span-4 flex flex-col gap-5 bg-[#004C22] p-6 text-white">
        <div>
          <p className="font-label text-label-sm uppercase tracking-widest text-white/70">Holiday Lookbook</p>
          <h1 className="mt-1 font-headline text-headline-md text-white">{shopName}</h1>
          {settings.tagline && <p className="font-body text-body-md text-white/75">{settings.tagline}</p>}
        </div>

        {banner && (
          <div className="xmas-card rounded-lg bg-white/10 p-3 text-white">
            <span className="material-symbols-outlined text-xl" aria-hidden="true">redeem</span>
            <p className="font-title text-title-md font-semibold">{banner.title}</p>
            {banner.subtitle && <p className="font-body text-body-md text-white/80">{banner.subtitle}</p>}
          </div>
        )}

        {/* Snowflake */}
        <span className="snowflake self-center text-3xl" aria-hidden="true">❄</span>

        {/* Hero copy block */}
        <div className="xmas-fade flex flex-1 flex-col justify-center gap-3">
          {item ? (
            <>
              {item.was > item.price && (
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-light-tertiary-container px-3 py-1 font-label text-label-sm text-light-on-tertiary-container">
                  <span className="material-symbols-outlined text-base" aria-hidden="true">local_offer</span>
                  Save {money(item.was - item.price)}
                </span>
              )}
              <h2 className="font-display text-display-md text-white">{item.name}</h2>
              <div className="flex items-baseline gap-3">
                {item.was > item.price && <s className="font-mono text-mono-md text-white/60">{money(item.was)}</s>}
                <span className="font-mono text-mono-lg font-bold text-white">{money(item.price)}</span>
              </div>
            </>
          ) : (
            <p className="font-display text-display-md text-white/80">Welcome</p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <p className="font-body text-body-md text-white/70">Tap a gift to preview</p>
          <div className="flex gap-1.5">
            <button type="button" onClick={() => setIndex((i) => (i - 1 + showcase.length) % showcase.length)} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25" aria-label="Previous">‹</button>
            <button type="button" onClick={() => setIndex((i) => (i + 1) % showcase.length)} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25" aria-label="Next">›</button>
          </div>
        </div>
      </aside>

      {/* Right 8-col warm ivory gallery */}
      <section className="col-span-8 flex flex-col gap-4 p-6">
        {/* Garland ribbon ticker */}
        <TickerStrip
          messages={settings.tickerMessages}
          speed={settings.tickerSpeed}
          pauseOnHover={settings.tickerPause}
          className="rounded-full bg-light-surface-container py-2 px-4"
          innerClassName="text-light-on-surface"
        />
        <div className="xmas-card min-h-0 flex-1 overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container">
          {item ? (
            <ProductPhoto src={imageSrc(item.image)} name={item.name} className="h-full w-full object-cover" fallbackClassName="h-full w-full text-light-on-surface-variant" />
          ) : (
            <div className="flex h-full items-center justify-center">
              <span className="text-5xl" aria-hidden="true">🎁</span>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
