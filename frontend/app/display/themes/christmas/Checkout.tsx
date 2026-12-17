"use client";

import { useRef, useEffect } from "react";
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
    <main className="grid h-dvh grid-cols-12 overflow-hidden bg-light-surface text-light-on-surface">
      {/* Left 4-col pine sidebar — brand + totals */}
      <aside className="col-span-4 flex flex-col gap-5 bg-[#004C22] p-6 text-white">
        <div className="flex items-center gap-3">
          {brand.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="h-9 w-9 rounded bg-white object-contain p-0.5" onError={(e) => (e.currentTarget.style.display = "none")} />
          )}
          <h1 className="font-headline text-headline-md text-white">{shopName}</h1>
        </div>

        {banner && (
          <div className="rounded-lg bg-white/10 p-3">
            <span className="material-symbols-outlined text-xl text-white" aria-hidden="true">redeem</span>
            <p className="font-title text-title-md font-semibold text-white">{banner.title}</p>
            {banner.subtitle && <p className="font-body text-body-md text-white/80">{banner.subtitle}</p>}
          </div>
        )}

        <div className="mt-auto flex flex-col gap-2 border-t border-white/20 pt-4">
          {state.discount > 0 && (
            <div className="flex justify-between font-body text-body-md text-white/75"><span>Discount</span><span>− {money(state.discount)}</span></div>
          )}
          {savings > 0.005 && (
            <div className="flex items-baseline justify-between rounded-full bg-light-tertiary-container px-3 py-1.5">
              <span className="font-label text-label-sm text-light-on-tertiary-container">You save</span>
              <span className="font-mono text-mono-md font-bold text-light-on-tertiary-container">{money(savings)}</span>
            </div>
          )}
          {state.tax > 0 && (
            <div className="flex justify-between font-body text-body-md text-white/75"><span>{state.vat ? "VAT" : "GST"}</span><span>{money(state.tax)}</span></div>
          )}
          <div className="flex items-baseline justify-between">
            <span className="font-title text-title-lg text-white">Total</span>
            <span className="font-mono text-display-md font-bold text-white">{money(state.total)}</span>
          </div>
          {state.changeDue != null && state.changeDue > 0 && (
            <div className="flex items-baseline justify-between rounded-lg bg-white/15 px-3 py-2">
              <span className="font-title text-title-md text-white">Your change</span>
              <span className="font-mono text-mono-lg font-bold text-white">{money(state.changeDue)}</span>
            </div>
          )}
        </div>
      </aside>

      {/* Right 8-col ivory gallery — featured + basket */}
      <section className="col-span-8 flex min-h-0 flex-col gap-4 p-6">
        {state.mpesa === "waiting" && (
          <p role="status" className="rounded-lg bg-light-tertiary-container px-4 py-2 text-center font-title text-title-md font-semibold text-light-on-tertiary-container">Check your phone for the M-Pesa prompt</p>
        )}
        {state.mpesa === "paid" && (
          <p role="status" className="rounded-lg bg-success-container px-4 py-2 text-center font-title text-title-md font-semibold text-on-success-container">M-Pesa payment received ✓</p>
        )}

        {/* Featured horizontal card 5+7 */}
        {featured && (
          <div className="grid shrink-0 grid-cols-12 gap-4 overflow-hidden rounded-lg border border-light-outline-variant/30 bg-light-surface-container-lowest p-3">
            <div className="col-span-5 h-32 overflow-hidden rounded-md">
              <ProductPhoto src={imageSrc(featured.image)} name={featured.name} className="h-full w-full object-cover" fallbackClassName="h-full w-full text-light-on-surface-variant" />
            </div>
            <div className="col-span-7 flex flex-col justify-center gap-1">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-light-tertiary-container px-3 py-1 font-label text-label-sm text-light-on-tertiary-container">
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

        {/* Basket — open borderless list */}
        <div className="flex min-h-0 flex-1 flex-col">
          <p className="font-label text-label-sm uppercase tracking-widest text-light-on-surface-variant">{state.lines.length} item{state.lines.length !== 1 ? "s" : ""}</p>
          <ul className="mt-1 min-h-0 flex-1 divide-y divide-light-outline-variant/30 overflow-y-auto" aria-label="Cart items">
            {state.lines.map((l, i) => {
              const isLast = i === state.lines.length - 1;
              return (
                <li key={l.id} ref={isLast ? activeRowRef : undefined} className={`flex items-center gap-3 py-2 ${isLast ? "rounded-md ring-2 ring-light-primary" : ""}`}>
                  <ProductPhoto src={imageSrc(l.image)} name={l.name} className="h-11 w-11 shrink-0 rounded" fallbackClassName="h-11 w-11 shrink-0 rounded bg-light-surface-container text-light-on-surface-variant" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-title text-title-md text-light-on-surface">{l.name}</p>
                    <p className="font-mono text-mono-sm text-light-on-surface-variant">{l.qty}{l.unit ? ` ${l.unit}` : ""} × {money(l.price)}</p>
                  </div>
                  <span className="tabular font-mono text-mono-md font-bold text-light-on-surface">{money(l.total)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </main>
  );
}
