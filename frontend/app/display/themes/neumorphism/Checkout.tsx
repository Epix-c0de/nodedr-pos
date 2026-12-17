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
    <main className="flex h-dvh flex-col gap-4 overflow-hidden bg-[#EAECE5] p-6 text-[#1F1A22]">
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
            <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="neu-raised-sm h-10 w-10 rounded-xl bg-[#EAECE5] object-contain p-1" onError={(e) => (e.currentTarget.style.display = "none")} />
          )}
          <h1 className="font-headline text-headline-md text-[#1F1A22]">{shopName}</h1>
        </div>
        <span className="neu-inset flex items-center gap-2 rounded-full bg-[#EAECE5] px-4 py-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#15803D]" />
          <span className="font-label text-label-sm text-[#6c6f66]">{settings.tillNumber ? `${settings.tillNumber} · ` : ""}Live Checkout</span>
        </span>
      </header>

      {/* Full-width "Just Added" horizontal spotlight bar */}
      {featured && (
        <div className="neu-raised flex shrink-0 items-center gap-4 rounded-2xl bg-[#EAECE5] px-5 py-3">
          <span className="neu-inset h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#EAECE5]">
            <ProductPhoto src={imageSrc(featured.image)} name={featured.name} className="h-full w-full object-contain" fallbackClassName="h-full w-full text-[#6c6f66]" />
          </span>
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#BCF0AE] px-3 py-0.5 font-label text-label-sm font-bold text-[#154212]">
              <span className="material-symbols-outlined text-base" aria-hidden="true">bolt</span> Just Added
            </span>
            <p className="mt-1 line-clamp-1 font-title text-title-lg text-[#1F1A22]">{featured.name}</p>
            <div className="flex items-baseline gap-2">
              {featured.was > featured.price && <s className="font-mono text-mono-sm text-[#6c6f66]">{money(featured.was)}</s>}
              <span className="font-mono text-mono-lg font-bold text-[#154212]">{money(featured.price)}</span>
              <span className="font-mono text-mono-sm text-[#6c6f66]">× {featured.qty}</span>
            </div>
          </div>
        </div>
      )}

      {state.mpesa === "waiting" && (
        <p role="status" className="neu-raised-sm rounded-xl bg-[#EAECE5] px-4 py-2 text-center font-title text-title-md font-semibold text-[#9B4500]">Check your phone for the M-Pesa prompt</p>
      )}
      {state.mpesa === "paid" && (
        <p role="status" className="neu-raised-sm rounded-xl bg-[#BCF0AE] px-4 py-2 text-center font-title text-title-md font-semibold text-[#154212]">M-Pesa payment received ✓</p>
      )}

      {/* 7+5 grid */}
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden">

        {/* Left 7 — basket rows alternating depths */}
        <section className="col-span-7 flex min-h-0 flex-col gap-2 overflow-hidden">
          <p className="font-label text-label-sm text-[#6c6f66]">{state.lines.length} item{state.lines.length !== 1 ? "s" : ""}</p>
          <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1" aria-label="Cart items">
            {state.lines.map((l, i) => {
              const isLast = i === state.lines.length - 1;
              return (
                <li
                  key={l.id}
                  ref={isLast ? activeRowRef : undefined}
                  className={`flex items-center gap-3 rounded-xl bg-[#EAECE5] px-3 py-2.5 ${i % 2 === 0 ? "neu-inset" : "neu-raised-sm"}`}
                >
                  <span className="neu-inset h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[#EAECE5]">
                    <ProductPhoto src={imageSrc(l.image)} name={l.name} className="h-full w-full object-contain" fallbackClassName="h-full w-full text-[#6c6f66]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-title text-title-md text-[#1F1A22]">{l.name}</p>
                    <p className="font-mono text-mono-sm text-[#6c6f66]">{l.qty}{l.unit ? ` ${l.unit}` : ""} × {money(l.price)}</p>
                  </div>
                  <span className="tabular font-mono text-mono-md font-bold text-[#1F1A22]">{money(l.total)}</span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Right 5 — outer raised, inner inset totals */}
        <section className="neu-raised col-span-5 flex min-h-0 flex-col gap-4 overflow-hidden rounded-2xl bg-[#EAECE5] p-5">
          <div className="neu-inset flex flex-col gap-1.5 rounded-xl bg-[#EAECE5] p-4">
            {state.discount > 0 && (
              <div className="flex justify-between font-body text-body-md text-[#6c6f66]"><span>Discount</span><span>− {money(state.discount)}</span></div>
            )}
            {savings > 0.005 && (
              <div className="flex justify-between font-body text-body-md text-[#9B4500]"><span>You save</span><span>{money(savings)}</span></div>
            )}
            {state.tax > 0 && (
              <div className="flex justify-between font-body text-body-md text-[#6c6f66]"><span>{state.vat ? "VAT" : "GST"}</span><span>{money(state.tax)}</span></div>
            )}
          </div>
          <div className="neu-inset flex items-baseline justify-between rounded-xl bg-[#EAECE5] px-4 py-4">
            <span className="font-title text-title-lg text-[#1F1A22]">Total</span>
            <span className="font-mono text-display-md font-bold text-[#154212]">{money(state.total)}</span>
          </div>
          {state.changeDue != null && state.changeDue > 0 && (
            <div className="neu-inset flex items-baseline justify-between rounded-xl bg-[#BCF0AE] px-4 py-3">
              <span className="font-title text-title-md text-[#154212]">Your change</span>
              <span className="font-mono text-mono-lg font-bold text-[#154212]">{money(state.changeDue)}</span>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
