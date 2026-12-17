"use client";

import { useRef, useEffect } from "react";
import { TickerStrip } from "../../components/TickerStrip";
import { ProductPhoto } from "../../components/ProductPhoto";
import type { DisplayProps } from "../types";

export function Checkout({ state, banner, brand, money, imageSrc, shopName, settings, keyQuery }: DisplayProps) {
  const featured = state.lines[state.lines.length - 1] ?? null;
  const activeRowRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    activeRowRef.current?.scrollIntoView({ block: "nearest" });
  }, [state.lines.length]);

  const savings = state.discount + state.lines.reduce((s, l) => s + Math.max(0, l.was - l.price) * l.qty, 0);

  return (
    <main className="flex h-dvh flex-col gap-4 overflow-hidden bg-light-surface p-6 text-light-on-surface">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="nb-box-sm bg-light-secondary-container py-2 px-4"
        innerClassName="text-light-on-secondary-container"
      />

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {brand.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="nb-box-sm h-9 w-9 bg-white object-contain p-1" onError={(e) => (e.currentTarget.style.display = "none")} />
          )}
          <h1 className="font-headline text-headline-md uppercase text-light-on-surface">{shopName}</h1>
        </div>
        {banner && (
          <span className="nb-box-sm flex items-center gap-1.5 bg-[#0037B0] px-3 py-1.5 text-white">
            <span className="material-symbols-outlined text-base" aria-hidden="true">campaign</span>
            <span className="font-label text-label-sm font-bold">{banner.title}</span>
          </span>
        )}
        <span className="nb-box-sm flex items-center gap-1.5 bg-white px-3 py-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-success" />
          <span className="font-label text-label-sm font-bold">{settings.tillNumber ? `${settings.tillNumber} · ` : ""}Live</span>
        </span>
      </header>

      {state.mpesa === "waiting" && (
        <p role="status" className="nb-box-sm bg-[#FED01B] px-4 py-2 text-center font-title text-title-md font-bold text-[#0D0D0D]">Check your phone for the M-Pesa prompt</p>
      )}
      {state.mpesa === "paid" && (
        <p role="status" className="nb-box-sm bg-success-container px-4 py-2 text-center font-title text-title-md font-bold text-on-success-container">M-Pesa payment received ✓</p>
      )}

      {/* 7+5 grid */}
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden">

        {/* Left 7 — basket */}
        <section className="col-span-7 nb-box flex min-h-0 flex-col overflow-hidden bg-white">
          <p className="bg-light-secondary-container border-b-2 border-light-outline px-4 py-2 font-label text-label-sm font-bold uppercase tracking-widest text-light-on-secondary-container">
            Basket · {state.lines.length} item{state.lines.length !== 1 ? "s" : ""}
          </p>
          <ul className="min-h-0 flex-1 divide-y-2 divide-light-outline overflow-y-auto" aria-label="Cart items">
            {state.lines.map((l, i) => {
              const isLast = i === state.lines.length - 1;
              return (
                <li key={l.id} ref={isLast ? activeRowRef : undefined} className={`flex items-center gap-3 px-4 py-2.5 ${isLast ? "bg-[#FED01B]/40" : ""}`}>
                  <ProductPhoto src={imageSrc(l.image)} name={l.name} className="h-12 w-12 shrink-0 border-2 border-light-outline" fallbackClassName="h-12 w-12 shrink-0 border-2 border-light-outline bg-light-surface-container text-light-on-surface-variant" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-title text-title-md text-light-on-surface">{l.name}</p>
                    <p className="font-mono text-mono-sm text-light-on-surface-variant">{l.qty}{l.unit ? ` ${l.unit}` : ""} × {money(l.price)}</p>
                  </div>
                  <span className="tabular font-mono text-mono-md font-bold text-light-on-surface">{money(l.total)}</span>
                </li>
              );
            })}
          </ul>
          {/* 3-col totals footer */}
          <div className="grid grid-cols-3 border-t-2 border-light-outline">
            <div className="flex flex-col gap-0.5 border-r-2 border-light-outline px-4 py-2">
              <p className="font-label text-label-sm text-light-on-surface-variant uppercase">Discount</p>
              <p className="font-mono text-mono-md font-bold text-light-on-surface">− {money(state.discount)}</p>
            </div>
            <div className="flex flex-col gap-0.5 border-r-2 border-light-outline px-4 py-2">
              <p className="font-label text-label-sm text-light-on-surface-variant uppercase">You save</p>
              <p className="font-mono text-mono-md font-bold text-on-success-container">{money(savings)}</p>
            </div>
            <div className="flex flex-col gap-0.5 px-4 py-2">
              <p className="font-label text-label-sm text-light-on-surface-variant uppercase">Tax</p>
              <p className="font-mono text-mono-md font-bold text-light-on-surface">{money(state.tax)}</p>
            </div>
          </div>
        </section>

        {/* Right 5 — spotlight + total */}
        <section className="col-span-5 flex min-h-0 flex-col gap-4 overflow-hidden">
          {featured && (
            <div className="nb-box flex flex-1 flex-col gap-3 overflow-hidden bg-white p-4">
              <span className="nb-box-sm inline-flex w-fit items-center gap-1.5 bg-[#FED01B] px-2.5 py-1 font-label text-label-sm font-bold uppercase text-[#0D0D0D]">
                <span className="material-symbols-outlined text-base" aria-hidden="true">bolt</span> Just Added
              </span>
              <div className="min-h-0 flex-1 overflow-hidden border-2 border-light-outline">
                <ProductPhoto src={imageSrc(featured.image)} name={featured.name} className="h-full w-full object-contain" fallbackClassName="h-full w-full text-light-on-surface-variant" />
              </div>
              <div>
                <p className="line-clamp-2 font-title text-title-lg text-light-on-surface">{featured.name}</p>
                <div className="mt-1 flex items-baseline gap-2">
                  {featured.was > featured.price && <s className="font-mono text-mono-sm text-light-on-surface-variant">{money(featured.was)}</s>}
                  <span className="font-mono text-mono-lg font-bold text-[#0037B0]">{money(featured.price)}</span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">× {featured.qty}</span>
                </div>
              </div>
            </div>
          )}
          {/* Solid primary total block */}
          <div className="nb-box flex items-center justify-between bg-light-primary px-4 py-3 text-light-on-primary">
            <span className="font-title text-title-lg font-bold uppercase">Total Due</span>
            <span className="font-mono text-display-md font-bold">{money(state.total)}</span>
          </div>
          {state.changeDue != null && state.changeDue > 0 && (
            <div className="nb-box-sm flex items-center justify-between bg-success-container px-4 py-2.5">
              <span className="font-title text-title-md font-bold text-on-success-container uppercase">Change</span>
              <span className="font-mono text-mono-lg font-bold text-on-success-container">{money(state.changeDue)}</span>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
