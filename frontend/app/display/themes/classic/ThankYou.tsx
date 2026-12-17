"use client";

import { TickerStrip } from "../../components/TickerStrip";
import type { DisplayProps } from "../types";

export function ThankYou({ state, banner, brand, money, shopName, settings, keyQuery }: DisplayProps) {
  const savings = state.discount + state.lines.reduce((s, l) => s + Math.max(0, l.was - l.price) * l.qty, 0);
  const message = settings.thankYouMessage || "Thank you for shopping with us!";

  return (
    <main className="dsp-classic flex h-dvh flex-col overflow-hidden bg-light-surface text-light-on-surface">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="border-b border-light-outline-variant bg-light-surface-container-highest py-2 px-4"
        innerClassName="text-light-on-surface"
      />

      {banner && (
        <div className="flex items-center justify-between gap-4 border-b border-light-primary bg-light-primary-container px-6 py-2">
          <p className="font-title text-title-md font-semibold text-light-on-primary">{banner.title}</p>
          <span className="rounded-full bg-light-primary px-3 py-1 font-label text-label-sm text-light-on-primary">LIVE</span>
        </div>
      )}

      <header className="flex items-center gap-3 px-6 py-3">
        {brand.logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="h-9 w-9 rounded-lg bg-white object-contain p-0.5" onError={(e) => (e.currentTarget.style.display = "none")} />
        )}
        <h1 className="font-headline text-headline-md text-light-on-surface">{shopName}</h1>
      </header>

      {/* 7+5 asymmetric layout */}
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden px-6 pb-6">

        {/* Left 7 — payment confirmed + summary */}
        <section className="col-span-7 flex flex-col gap-4 overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-4xl text-success" aria-hidden="true">check_circle</span>
            <div>
              <p className="font-title text-title-lg font-semibold text-success">Payment Confirmed</p>
              <p className="font-body text-body-md text-light-on-surface-variant">Your receipt is ready</p>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center">
            <p className="font-display text-display-md text-light-on-surface text-center leading-tight">{message}</p>
          </div>

          {/* Summary strip — 3 cells */}
          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col items-center gap-1 rounded-xl bg-light-surface-container-low px-3 py-4">
              <p className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">Amount Paid</p>
              <p className="font-mono text-mono-lg font-bold text-light-primary">{money(state.total)}</p>
            </div>
            {savings > 0.005 && (
              <div className="flex flex-col items-center gap-1 rounded-xl bg-success-container px-3 py-4">
                <p className="font-label text-label-sm text-on-success-container uppercase tracking-wider">Total Saved</p>
                <p className="font-mono text-mono-lg font-bold text-on-success-container">{money(savings)}</p>
              </div>
            )}
            <div className="flex flex-col items-center gap-1 rounded-xl bg-light-surface-container-low px-3 py-4">
              <p className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">Items</p>
              <p className="font-mono text-mono-lg font-bold text-light-on-surface">{state.lines.length}</p>
            </div>
          </div>

          {/* Change due */}
          {state.changeDue != null && state.changeDue > 0 && (
            <div className="flex items-center justify-between rounded-xl bg-light-secondary-container px-4 py-3">
              <span className="font-title text-title-md text-light-on-secondary-container">Your change</span>
              <span className="font-mono text-mono-lg font-bold text-light-on-secondary-container">{money(state.changeDue)}</span>
            </div>
          )}
        </section>

        {/* Right 5 — receipt QR + WhatsApp */}
        {settings.receiptQr && (
          <section className="col-span-5 flex flex-col items-center justify-center gap-4 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6">
            <span className="material-symbols-outlined text-5xl text-light-primary" aria-hidden="true">qr_code_2</span>
            <div className="text-center">
              <p className="font-title text-title-lg font-semibold text-light-on-surface">Scan for your receipt</p>
              <p className="font-body text-body-md text-light-on-surface-variant mt-1">Open on your phone in seconds</p>
            </div>
            {settings.whatsapp && (
              <div className="mt-auto text-center">
                <p className="font-label text-label-sm text-light-on-surface-variant">Questions? WhatsApp us on {settings.whatsapp}</p>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
