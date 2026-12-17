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
    <main className="flex h-dvh flex-col overflow-hidden bg-dark-surface text-dark-on-surface">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed === "normal" ? "fast" : settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="bg-[#DC2626] py-1.5"
        innerClassName="text-[#FFEDD5]"
      />

      {banner && (
        <div className="flex items-center justify-between gap-4 bg-dark-primary-container px-6 py-2">
          <p className="font-title text-title-md font-bold text-dark-primary">{banner.title}</p>
          <span className="rounded-full bg-[#FEA619] px-3 py-0.5 font-label text-label-sm font-bold text-[#231E26]">LIVE</span>
        </div>
      )}

      <header className="flex items-center justify-between gap-4 px-6 py-3">
        <div className="flex items-center gap-3">
          {brand.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="h-9 w-9 rounded bg-white object-contain p-0.5" onError={(e) => (e.currentTarget.style.display = "none")} />
          )}
          <h1 className="font-headline text-headline-md uppercase text-dark-on-surface">{shopName}</h1>
        </div>
        <span className="flex items-center gap-1.5 font-mono text-mono-sm text-dark-on-surface-variant">
          {settings.tillNumber ? `${settings.tillNumber} · ` : ""}Live Checkout
        </span>
      </header>

      {state.mpesa === "waiting" && (
        <p role="status" className="mx-6 mb-2 bg-[#DC2626]/20 px-4 py-2 text-center font-title text-title-md font-bold text-[#FCA5A5]">Check your phone for the M-Pesa prompt</p>
      )}
      {state.mpesa === "paid" && (
        <p role="status" className="mx-6 mb-2 bg-[#15803D]/25 px-4 py-2 text-center font-title text-title-md font-bold text-[#86EFAC]">M-Pesa payment received ✓</p>
      )}

      {/* 8+4 full-height split */}
      <div className="grid min-h-0 flex-1 grid-cols-12 overflow-hidden">

        {/* Left 8 — obsidian receipt */}
        <section className="col-span-8 flex min-h-0 flex-col px-8 pb-6">
          <p className="font-label text-label-sm uppercase tracking-widest text-dark-on-surface-variant">
            Your Basket · {state.lines.length} item{state.lines.length !== 1 ? "s" : ""}
          </p>
          <ul className="mt-2 min-h-0 flex-1 divide-y divide-dark-outline-variant/40 overflow-y-auto" aria-label="Cart items">
            {state.lines.map((l, i) => {
              const isLast = i === state.lines.length - 1;
              return (
                <li
                  key={l.id}
                  ref={isLast ? activeRowRef : undefined}
                  className={`flex items-center gap-3 py-2.5 ${isLast ? "border-l-4 border-[#FEA619] pl-3" : ""}`}
                >
                  <ProductPhoto src={imageSrc(l.image)} name={l.name} className="h-12 w-12 shrink-0 rounded" fallbackClassName="h-12 w-12 shrink-0 rounded bg-dark-surface-container text-dark-on-surface-variant" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-title text-title-md text-dark-on-surface">{l.name}</p>
                    <p className="font-mono text-mono-sm text-dark-on-surface-variant">{l.qty}{l.unit ? ` ${l.unit}` : ""} × {money(l.price)}</p>
                  </div>
                  <span className="tabular font-mono text-mono-md font-bold text-dark-secondary">{money(l.total)}</span>
                </li>
              );
            })}
          </ul>

          {/* Docked totals */}
          <div className="mt-2 space-y-1 border-t border-dark-outline-variant pt-3">
            {state.discount > 0 && (
              <div className="flex justify-between font-body text-body-md text-dark-on-surface-variant"><span>Discount</span><span>− {money(state.discount)}</span></div>
            )}
            {savings > 0.005 && (
              <div className="flex justify-between font-body text-body-md text-[#FEA619]"><span>You save</span><span>{money(savings)}</span></div>
            )}
            {state.tax > 0 && (
              <div className="flex justify-between font-body text-body-md text-dark-on-surface-variant"><span>{state.vat ? "VAT" : "GST"}</span><span>{money(state.tax)}</span></div>
            )}
            <div className="flex items-baseline justify-between">
              <span className="font-title text-title-lg text-dark-on-surface">Total Due</span>
              <span className="font-mono text-display-md font-bold text-dark-secondary">{money(state.total)}</span>
            </div>
            {state.changeDue != null && state.changeDue > 0 && (
              <div className="flex items-baseline justify-between rounded bg-[#15803D]/25 px-3 py-2">
                <span className="font-title text-title-md text-[#86EFAC]">Your change</span>
                <span className="font-mono text-mono-lg font-bold text-[#86EFAC]">{money(state.changeDue)}</span>
              </div>
            )}
          </div>
        </section>

        {/* Right 4 — spotlight glow */}
        <aside className="relative col-span-4 flex flex-col items-center justify-center gap-4 overflow-hidden border-l border-dark-outline-variant bg-dark-surface-container">
          {featured ? (
            <>
              <span className="absolute top-4 left-1/2 -translate-x-1/2 rounded-full bg-[#DC2626] px-3 py-1 font-label text-label-sm font-bold uppercase text-white">Just Scanned</span>
              <div className="bf-reveal mt-8 h-80 w-4/5 overflow-hidden rounded border border-dark-outline-variant">
                <ProductPhoto src={imageSrc(featured.image)} name={featured.name} className="h-full w-full object-cover ken-burns" fallbackClassName="h-full w-full text-dark-on-surface-variant" />
              </div>
              <div className="bf-reveal bf-delay-1 px-4 text-center">
                <p className="line-clamp-2 font-title text-title-lg text-dark-on-surface">{featured.name}</p>
                <div className="mt-1 flex items-baseline justify-center gap-2">
                  {featured.was > featured.price && <s className="font-mono text-mono-sm text-dark-on-surface-variant">{money(featured.was)}</s>}
                  <span className="font-mono text-mono-lg font-bold text-[#FEA619]">{money(featured.price)}</span>
                  <span className="font-mono text-mono-sm text-dark-on-surface-variant">× {featured.qty}</span>
                </div>
              </div>
            </>
          ) : null}
        </aside>
      </div>
    </main>
  );
}
