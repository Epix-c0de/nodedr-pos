"use client";

import { useEffect, useRef, useState } from "react";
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
    <main className="nye-mesh flex h-dvh flex-col items-center justify-center gap-6 overflow-hidden p-8 text-white">
      {/* Floating glass pill header */}
      <header className="nye-glass flex w-full max-w-4xl items-center justify-between gap-4 rounded-full px-6 py-3">
        <div className="flex items-center gap-3">
          <span className="sparkle text-2xl" aria-hidden="true">✦</span>
          <div>
            <h1 className="font-headline text-headline-md text-white">{shopName}</h1>
            {settings.tagline && <p className="font-body text-body-md text-white/70">{settings.tagline}</p>}
          </div>
        </div>
        {brand.logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="h-9 w-9 rounded-lg bg-white object-contain p-0.5" onError={(e) => (e.currentTarget.style.display = "none")} />
        )}
        <div className="flex gap-1.5">
          <button type="button" onClick={() => setIndex((i) => (i - 1 + showcase.length) % showcase.length)} className="nye-glass flex h-9 w-9 items-center justify-center rounded-full text-white" aria-label="Previous">‹</button>
          <button type="button" onClick={() => setIndex((i) => (i + 1) % showcase.length)} className="nye-glass flex h-9 w-9 items-center justify-center rounded-full text-white" aria-label="Next">›</button>
        </div>
      </header>

      {banner && (
        <div className="nye-glass flex w-full max-w-4xl items-center justify-between gap-4 rounded-xl px-5 py-2.5">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-xl text-[#FACC15]" aria-hidden="true">campaign</span>
            <p className="font-title text-title-md font-semibold text-white">{banner.title}</p>
            {banner.subtitle && <p className="font-body text-body-md text-white/70">{banner.subtitle}</p>}
          </div>
          <span className="rounded-full bg-[#FACC15] px-3 py-0.5 font-label text-label-sm font-bold text-[#0B1326]">LIVE NOW</span>
        </div>
      )}

      {/* Centered frosted hero stage */}
      <div className="nye-glass grid w-full max-w-5xl min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden rounded-2xl p-6">
        {item ? (
          <>
            <div className="col-span-6 overflow-hidden rounded-xl border border-white/10">
              <ProductPhoto src={imageSrc(item.image)} name={item.name} className="h-full w-full object-cover" fallbackClassName="h-full w-full text-white/50" />
            </div>
            <div className="nye-fade col-span-6 flex flex-col justify-center gap-4">
              {item.was > item.price && (
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#FACC15]/20 px-3 py-1 font-label text-label-sm text-[#FACC15]">
                  <span className="sparkle" aria-hidden="true">✦</span>
                  Save {money(item.was - item.price)}
                </span>
              )}
              <h2 className="font-display text-display-md text-white">{item.name}</h2>
              <div className="flex items-baseline gap-3">
                {item.was > item.price && <s className="font-mono text-mono-md text-white/50">{money(item.was)}</s>}
                <span className="font-mono text-display-md font-bold text-[#FACC15]">{money(item.price)}</span>
              </div>
              {showcase.length > 1 && (
                <div className="mt-2 flex gap-2">
                  {showcase.slice(0, 5).map((_, i) => (
                    <button key={i} onClick={() => setIndex(i)} className={`h-2 rounded-full transition-all ${i === index ? "w-6 bg-[#FACC15]" : "w-2 bg-white/30"}`} aria-label={`Product ${i + 1}`} />
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="col-span-12 flex items-center justify-center">
            <p className="font-display text-display-md text-white/70">Welcome ✨</p>
          </div>
        )}
      </div>
    </main>
  );
}
