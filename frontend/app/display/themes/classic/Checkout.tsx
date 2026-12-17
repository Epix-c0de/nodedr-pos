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
    <main className="dsp-classic flex h-dvh flex-col overflow-hidden bg-light-surface text-light-on-surface">
      {/* Ticker */}
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="border-b border-light-outline-variant bg-light-surface-container-highest py-2 px-4"
        innerClassName="text-light-on-surface"
      />

      {/* Banner */}
      {banner && (
        <div className="flex items-center justify-between gap-4 border-b border-light-primary bg-light-primary-container px-6 py-2 text-light-on-primary-container">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-light-on-primary" aria-hidden="true">campaign</span>
            <p className="font-title text-title-md font-semibold text-light-on-primary">{banner.title}</p>
            {banner.subtitle && <p className="font-body text-body-md">{banner.subtitle}</p>}
          </div>
          <span className="rounded-full bg-light-primary px-3 py-1 font-label text-label-sm text-light-on-primary">LIVE</span>
        </div>
      )}

      {/* Header */}
      <header className="flex items-center justify-between gap-4 px-6 py-3">
        <div className="flex items-center gap-3">
          {brand.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="h-9 w-9 rounded-lg bg-white object-contain p-0.5" onError={(e) => (e.currentTarget.style.display = "none")} />
          )}
          <h1 className="font-headline text-headline-md text-light-on-surface">{shopName}</h1>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-4 py-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-success animate-pulse" role="status" aria-label="Live checkout" />
          <span className="font-label text-label-sm text-light-on-surface-variant">
            {settings.tillNumber ? `${settings.tillNumber} · ` : ""}Live Checkout
          </span>
        </div>
      </header>

      {/* M-Pesa status banners */}
      {state.mpesa === "waiting" && (
        <div className="mx-6 mb-2 rounded-xl bg-light-secondary-container px-4 py-3 text-center font-title text-title-lg font-semibold text-light-on-secondary-container" role="status">
          Check your phone for the M-Pesa prompt
        </div>
      )}
      {state.mpesa === "paid" && (
        <div className="mx-6 mb-2 rounded-xl bg-success-container px-4 py-3 text-center font-title text-title-lg font-semibold text-on-success-container" role="status">
          M-Pesa payment received ✓
        </div>
      )}

      {/* Asymmetric 7+5 grid */}
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-4 overflow-hidden px-6 pb-6">

        {/* Left 7 cols — basket */}
        <section className="col-span-7 flex min-h-0 flex-col gap-2 overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-4">
          <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
            {state.lines.length} item{state.lines.length !== 1 ? "s" : ""}
          </p>
          <ul className="min-h-0 flex-1 divide-y divide-light-outline-variant overflow-y-auto" aria-label="Cart items">
            {state.lines.map((l, i) => {
              const isLast = i === state.lines.length - 1;
              return (
                <li
                  key={l.id}
                  ref={isLast ? activeRowRef : undefined}
                  className={`flex items-center gap-3 py-2.5 ${isLast ? "bg-light-secondary-container/40" : ""}`}
                >
                  <ProductPhoto src={imageSrc(l.image)} name={l.name} className="h-12 w-12 shrink-0 rounded-lg" fallbackClassName="h-12 w-12 shrink-0 rounded-lg bg-light-surface-container text-light-on-surface-variant" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-title text-title-md text-light-on-surface">{l.name}</p>
                    <p className="font-mono text-mono-sm text-light-on-surface-variant">
                      {l.qty}{l.unit ? ` ${l.unit}` : ""} × {money(l.price)}
                    </p>
                  </div>
                  <span className="tabular font-mono text-mono-md font-bold text-light-on-surface">{money(l.total)}</span>
                </li>
              );
            })}
          </ul>

          {/* Totals footer */}
          <div className="border-t border-light-outline-variant pt-3 space-y-1.5">
            {state.discount > 0 && (
              <div className="flex justify-between font-body text-body-md text-light-on-surface-variant">
                <span>Discount</span><span>− {money(state.discount)}</span>
              </div>
            )}
            {savings > 0.005 && (
              <div className="flex justify-between font-body text-body-md text-on-success-container">
                <span>You save</span><span>{money(savings)}</span>
              </div>
            )}
            {state.tax > 0 && (
              <div className="flex justify-between font-body text-body-md text-light-on-surface-variant">
                <span>{state.vat ? "VAT (included)" : "GST (included)"}</span>
                <span>{money(state.tax)}</span>
              </div>
            )}
            <div className="flex items-baseline justify-between">
              <span className="font-title text-title-lg text-light-on-surface">Total</span>
              <span className="font-mono text-display-md font-bold text-light-primary">{money(state.total)}</span>
            </div>
            {state.changeDue != null && state.changeDue > 0 && (
              <div className="flex items-baseline justify-between rounded-lg bg-success-container px-3 py-2">
                <span className="font-title text-title-md text-on-success-container">Your change</span>
                <span className="font-mono text-mono-lg font-bold text-on-success-container">{money(state.changeDue)}</span>
              </div>
            )}
          </div>
        </section>

        {/* Right 5 cols — just added spotlight */}
        <section className="col-span-5 flex flex-col gap-3 overflow-hidden" aria-label="Just added">
          {featured && (
            <div className="flex flex-1 flex-col gap-3 overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-4">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-light-secondary-container px-3 py-1 font-label text-label-sm text-light-on-secondary-container">
                <span className="material-symbols-outlined text-base" aria-hidden="true">bolt</span>
                Just Added
              </span>
              <div className="min-h-0 flex-1 overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container">
                <ProductPhoto src={imageSrc(featured.image)} name={featured.name} className="h-full w-full object-contain" fallbackClassName="h-full w-full text-light-on-surface-variant" />
              </div>
              <div>
                <p className="line-clamp-2 font-title text-title-lg text-light-on-surface">{featured.name}</p>
                <div className="mt-1 flex items-baseline gap-2">
                  {featured.was > featured.price && (
                    <s className="font-mono text-mono-sm text-light-on-surface-variant">{money(featured.was)}</s>
                  )}
                  <span className="font-mono text-mono-lg font-bold text-light-primary">{money(featured.price)}</span>
                  <span className="font-body text-body-md text-light-on-surface-variant">× {featured.qty}</span>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
