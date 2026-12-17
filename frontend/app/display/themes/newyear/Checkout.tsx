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
    <main className="nye-mesh flex h-dvh flex-col items-center justify-between gap-5 overflow-hidden p-8 text-white">
      {/* Floating glass header */}
      <header className="nye-glass flex w-full max-w-4xl items-center justify-between gap-4 rounded-full px-6 py-2.5">
        <div className="flex items-center gap-3">
          <span className="sparkle text-xl" aria-hidden="true">✦</span>
          <h1 className="font-headline text-headline-md text-white">{shopName}</h1>
        </div>
        <span className="font-mono text-mono-sm text-white/70">{settings.tillNumber ?? "Live Checkout"}</span>
      </header>

      {state.mpesa === "waiting" && (
        <p role="status" className="nye-glass rounded-full px-5 py-2 font-title text-title-md font-semibold text-[#FACC15]">Check your phone for the M-Pesa prompt</p>
      )}
      {state.mpesa === "paid" && (
        <p role="status" className="nye-glass rounded-full px-5 py-2 font-title text-title-md font-semibold text-[#86EFAC]">M-Pesa payment received ✓</p>
      )}

      {/* Inverted 5+7 split — total/spotlight left, receipt list right */}
      <div className="grid w-full max-w-6xl min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden">

        {/* Left 5 — spotlight + total glass panels */}
        <section className="col-span-5 flex min-h-0 flex-col gap-4 overflow-hidden">
          {featured && (
            <div className="nye-glass flex min-h-0 flex-1 flex-col gap-3 overflow-hidden rounded-2xl p-4">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#FACC15]/20 px-3 py-1 font-label text-label-sm text-[#FACC15]">
                <span className="material-symbols-outlined text-base" aria-hidden="true">bolt</span> Just Added
              </span>
              <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-white/10">
                <ProductPhoto src={imageSrc(featured.image)} name={featured.name} className="h-full w-full object-cover" fallbackClassName="h-full w-full text-white/50" />
              </div>
              <div>
                <p className="line-clamp-2 font-title text-title-lg text-white">{featured.name}</p>
                <div className="mt-1 flex items-baseline gap-2">
                  {featured.was > featured.price && <s className="font-mono text-mono-sm text-white/50">{money(featured.was)}</s>}
                  <span className="font-mono text-mono-lg font-bold text-[#FACC15]">{money(featured.price)}</span>
                  <span className="font-mono text-mono-sm text-white/60">× {featured.qty}</span>
                </div>
              </div>
            </div>
          )}

          {/* Total glass panel */}
          <div className="nye-glass flex shrink-0 flex-col gap-1.5 rounded-2xl p-5">
            {state.discount > 0 && (
              <div className="flex justify-between font-body text-body-md text-white/70"><span>Discount</span><span>− {money(state.discount)}</span></div>
            )}
            {savings > 0.005 && (
              <div className="flex justify-between font-body text-body-md text-[#FACC15]"><span>You save</span><span>{money(savings)}</span></div>
            )}
            {state.tax > 0 && (
              <div className="flex justify-between font-body text-body-md text-white/70"><span>{state.vat ? "VAT" : "GST"}</span><span>{money(state.tax)}</span></div>
            )}
            <div className="mt-1 flex items-baseline justify-between border-t border-white/15 pt-2">
              <span className="font-title text-title-lg text-white">Total</span>
              <span className="font-mono text-display-md font-bold text-[#FACC15]">{money(state.total)}</span>
            </div>
            {state.changeDue != null && state.changeDue > 0 && (
              <div className="mt-1 flex items-baseline justify-between rounded-lg bg-[#86EFAC]/15 px-3 py-2">
                <span className="font-title text-title-md text-[#86EFAC]">Your change</span>
                <span className="font-mono text-mono-lg font-bold text-[#86EFAC]">{money(state.changeDue)}</span>
              </div>
            )}
          </div>
        </section>

        {/* Right 7 — receipt glass panel */}
        <section className="nye-glass col-span-7 flex min-h-0 flex-col overflow-hidden rounded-2xl p-4">
          <p className="font-label text-label-sm uppercase tracking-widest text-white/60">{state.lines.length} item{state.lines.length !== 1 ? "s" : ""}</p>
          <ul className="mt-2 flex min-h-0 flex-1 flex-col divide-y divide-white/10 overflow-y-auto" aria-label="Cart items">
            {state.lines.map((l, i) => {
              const isLast = i === state.lines.length - 1;
              return (
                <li key={l.id} ref={isLast ? activeRowRef : undefined} className={`flex items-center gap-3 py-2.5 ${isLast ? "rounded-lg ring-2 ring-[#FACC15]/60 px-2" : ""}`}>
                  <ProductPhoto src={imageSrc(l.image)} name={l.name} className="h-12 w-12 shrink-0 rounded-lg" fallbackClassName="h-12 w-12 shrink-0 rounded-lg bg-white/10 text-white/50" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-title text-title-md text-white">{l.name}</p>
                    <p className="font-mono text-mono-sm text-white/60">{l.qty}{l.unit ? ` ${l.unit}` : ""} × {money(l.price)}</p>
                  </div>
                  <span className="tabular font-mono text-mono-md font-bold text-white">{money(l.total)}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Bottom footer marquee replaced with simple footer strip */}
      <footer className="nye-glass flex w-full max-w-4xl items-center gap-3 rounded-full px-5 py-1.5">
        <span className="sparkle text-sm text-[#7BD0FF]" aria-hidden="true">◎</span>
        <span className="font-label text-label-sm text-white/60">Tap, Card &amp; M-Pesa · Instant Digital Receipts</span>
      </footer>
    </main>
  );
}
