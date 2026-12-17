"use client";

import { useRef, useEffect } from "react";
import { TickerStrip } from "../../components/TickerStrip";
import { ProductPhoto } from "../../components/ProductPhoto";
import type { DisplayProps } from "../types";

export function Checkout({ state, banner, brand, money, imageSrc, shopName, settings, keyQuery }: DisplayProps) {
  const featured = state.lines[state.lines.length - 1] ?? null;
  const activeCellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    activeCellRef.current?.scrollIntoView({ block: "nearest" });
  }, [state.lines.length]);

  const savings = state.discount + state.lines.reduce((s, l) => s + Math.max(0, l.was - l.price) * l.qty, 0);

  return (
    <main className="flex h-dvh flex-col gap-4 overflow-hidden bg-light-surface p-6 text-light-on-surface">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="rounded border border-light-outline-variant bg-white py-2 px-4 shadow-sm"
        innerClassName="text-light-on-surface"
      />

      {/* 4+8: rail + workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden">

        {/* Left 4-col mica rail — brand, banner, order summary */}
        <aside className="col-span-4 flex flex-col gap-4 overflow-hidden rounded border border-light-outline-variant bg-light-surface-container-low p-4 shadow-sm">
          <div className="flex items-center gap-3">
            {brand.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="h-9 w-9 rounded bg-white object-contain p-0.5" onError={(e) => (e.currentTarget.style.display = "none")} />
            )}
            <h1 className="font-headline text-headline-md text-light-on-surface">{shopName}</h1>
          </div>

          {banner && (
            <div className="rounded border border-light-primary bg-light-primary-container px-3 py-2">
              <p className="font-title text-title-md font-semibold text-light-on-primary">{banner.title}</p>
              {banner.subtitle && <p className="font-body text-body-md text-light-on-primary-container">{banner.subtitle}</p>}
              <span className="mt-1 inline-block rounded-full bg-light-primary px-2 py-0.5 font-label text-label-sm text-light-on-primary">LIVE</span>
            </div>
          )}

          {state.mpesa === "waiting" && (
            <p role="status" className="rounded border border-light-outline-variant bg-light-secondary-container px-3 py-2 text-center font-title text-title-md font-semibold text-light-on-secondary-container">Check your phone — M-Pesa prompt sent</p>
          )}
          {state.mpesa === "paid" && (
            <p role="status" className="rounded border border-success bg-success-container px-3 py-2 text-center font-title text-title-md font-semibold text-on-success-container">M-Pesa payment received ✓</p>
          )}

          {/* Order summary card */}
          <div className="mt-auto flex flex-col gap-1.5 rounded border border-light-outline-variant bg-white p-4 shadow-sm">
            {state.discount > 0 && (
              <div className="flex justify-between font-body text-body-md text-light-on-surface-variant"><span>Discount</span><span>− {money(state.discount)}</span></div>
            )}
            {savings > 0.005 && (
              <div className="flex justify-between font-body text-body-md text-on-success-container"><span>You save</span><span>{money(savings)}</span></div>
            )}
            {state.tax > 0 && (
              <div className="flex justify-between font-body text-body-md text-light-on-surface-variant"><span>{state.vat ? "VAT" : "GST"}</span><span>{money(state.tax)}</span></div>
            )}
            <div className="flex items-baseline justify-between border-t border-light-outline-variant pt-2">
              <span className="font-title text-title-lg text-light-on-surface">Total</span>
              <span className="font-mono text-display-md font-bold text-light-primary">{money(state.total)}</span>
            </div>
            {state.changeDue != null && state.changeDue > 0 && (
              <div className="mt-1 flex items-baseline justify-between rounded bg-success-container px-3 py-2">
                <span className="font-title text-title-md text-on-success-container">Your change</span>
                <span className="font-mono text-mono-lg font-bold text-on-success-container">{money(state.changeDue)}</span>
              </div>
            )}
          </div>
        </aside>

        {/* Right 8-col workspace — spotlight + basket grid */}
        <section className="col-span-8 flex min-h-0 flex-col gap-4 overflow-hidden">

          {/* Horizontal spotlight card (top) */}
          {featured && (
            <div className="grid shrink-0 grid-cols-12 gap-4 rounded border border-light-outline-variant bg-white p-3 shadow-sm">
              <div className="col-span-5 h-28 overflow-hidden rounded border border-light-outline-variant">
                <ProductPhoto src={imageSrc(featured.image)} name={featured.name} className="h-full w-full object-cover" fallbackClassName="h-full w-full text-light-on-surface-variant" />
              </div>
              <div className="col-span-7 flex flex-col justify-center gap-1">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-light-secondary-container px-3 py-0.5 font-label text-label-sm text-light-on-secondary-container">
                  <span className="material-symbols-outlined text-base" aria-hidden="true">bolt</span> Just Added
                </span>
                <p className="line-clamp-2 font-title text-title-lg text-light-on-surface">{featured.name}</p>
                <div className="flex items-baseline gap-2">
                  {featured.was > featured.price && <s className="font-mono text-mono-sm text-light-on-surface-variant">{money(featured.was)}</s>}
                  <span className="font-mono text-mono-lg font-bold text-light-primary">{money(featured.price)}</span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">× {featured.qty}</span>
                </div>
              </div>
            </div>
          )}

          {/* Basket — 2-column card grid */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <p className="font-label text-label-sm font-semibold uppercase tracking-wider text-light-on-surface-variant">{state.lines.length} item{state.lines.length !== 1 ? "s" : ""}</p>
            <div className="mt-2 grid min-h-0 flex-1 auto-rows-min grid-cols-1 gap-2 overflow-y-auto pr-1 md:grid-cols-2" role="list">
              {state.lines.map((l, i) => {
                const isLast = i === state.lines.length - 1;
                return (
                  <div
                    key={l.id}
                    ref={isLast ? activeCellRef : undefined}
                    role="listitem"
                    className={`flex items-center gap-3 rounded border px-3 py-2 shadow-sm ${isLast ? "col-span-full border-2 border-light-primary bg-white" : "border-light-outline-variant bg-white"}`}
                  >
                    <ProductPhoto src={imageSrc(l.image)} name={l.name} className="h-11 w-11 shrink-0 rounded" fallbackClassName="h-11 w-11 shrink-0 rounded bg-light-surface-container text-light-on-surface-variant" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-title text-title-md text-light-on-surface">{l.name}</p>
                      <p className="font-mono text-mono-sm text-light-on-surface-variant">{l.qty}{l.unit ? ` ${l.unit}` : ""} × {money(l.price)}</p>
                    </div>
                    <span className="tabular font-mono text-mono-md font-bold text-light-on-surface">{money(l.total)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
