"use client";

import { TickerStrip } from "../../components/TickerStrip";
import type { DisplayProps } from "../types";

export function ThankYou({ state, banner, brand, money, shopName, settings, keyQuery }: DisplayProps) {
  const savings = state.discount + state.lines.reduce((s, l) => s + Math.max(0, l.was - l.price) * l.qty, 0);
  const message = settings.thankYouMessage || "Thank you for shopping with us!";

  return (
    <main className="flex h-dvh flex-col gap-4 overflow-hidden bg-light-surface p-6 text-light-on-surface">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="rounded border border-light-outline-variant bg-white py-2 px-4 shadow-sm"
        innerClassName="text-light-on-surface"
      />

      {/* 4+8 rail + workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden">

        {/* Left rail — brand + thank-you */}
        <aside className="col-span-4 flex flex-col gap-4 rounded border border-light-outline-variant bg-light-surface-container-low p-5 shadow-sm">
          <div className="flex items-center gap-3">
            {brand.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="h-10 w-10 rounded bg-white object-contain p-0.5" onError={(e) => (e.currentTarget.style.display = "none")} />
            )}
            <h1 className="font-headline text-headline-md text-light-on-surface">{shopName}</h1>
          </div>

          {banner && (
            <div className="rounded border border-light-primary bg-light-primary-container px-3 py-2">
              <p className="font-title text-title-md font-semibold text-light-on-primary">{banner.title}</p>
            </div>
          )}

          <div className="mt-auto flex flex-col items-start gap-2 rounded border border-success bg-success-container px-4 py-3">
            <span className="material-symbols-outlined text-3xl text-on-success-container" aria-hidden="true">check_circle</span>
            <p className="font-title text-title-lg font-semibold text-on-success-container">Payment Confirmed</p>
            <p className="font-body text-body-md text-on-success-container">{message}</p>
          </div>
        </aside>

        {/* Right workspace — summary strip + QR */}
        <section className="col-span-8 flex min-h-0 flex-col gap-4 overflow-hidden">
          {/* Summary — 3 cells */}
          <div className="grid shrink-0 grid-cols-3 gap-3">
            <div className="flex flex-col items-center gap-1 rounded border border-light-outline-variant bg-white px-3 py-5 shadow-sm">
              <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Amount Paid</p>
              <p className="font-mono text-mono-lg font-bold text-light-primary">{money(state.total)}</p>
            </div>
            <div className="flex flex-col items-center gap-1 rounded border border-success bg-success-container px-3 py-5 shadow-sm">
              <p className="font-label text-label-sm uppercase tracking-wider text-on-success-container">Total Saved</p>
              <p className="font-mono text-mono-lg font-bold text-on-success-container">{money(savings)}</p>
            </div>
            <div className="flex flex-col items-center gap-1 rounded border border-light-outline-variant bg-white px-3 py-5 shadow-sm">
              <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Items</p>
              <p className="font-mono text-mono-lg font-bold text-light-on-surface">{state.lines.length}</p>
            </div>
          </div>

          {state.changeDue != null && state.changeDue > 0 && (
            <div className="flex shrink-0 items-baseline justify-between rounded border border-light-outline-variant bg-white px-4 py-3 shadow-sm">
              <span className="font-title text-title-md text-light-on-surface">Your change</span>
              <span className="font-mono text-mono-lg font-bold text-light-primary">{money(state.changeDue)}</span>
            </div>
          )}

          {/* Receipt QR card */}
          {settings.receiptQr && (
            <div className="mt-auto flex min-h-0 flex-1 items-center justify-center gap-6 rounded border border-light-outline-variant bg-white p-6 shadow-sm">
              <span className="material-symbols-outlined text-6xl text-light-primary" aria-hidden="true">qr_code_2</span>
              <div>
                <p className="font-title text-title-lg font-semibold text-light-on-surface">Scan for your receipt</p>
                <p className="font-body text-body-md text-light-on-surface-variant">Open on your phone in seconds</p>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
