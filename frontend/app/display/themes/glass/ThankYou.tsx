"use client";

import { TickerStrip } from "../../components/TickerStrip";
import type { DisplayProps } from "../types";

export function ThankYou({ state, banner, brand, money, shopName, settings, keyQuery }: DisplayProps) {
  const savings = state.discount + state.lines.reduce((s, l) => s + Math.max(0, l.was - l.price) * l.qty, 0);
  const message = settings.thankYouMessage || "Thank you for shopping with us!";

  return (
    <div className="relative min-h-dvh overflow-hidden bg-gradient-to-br from-light-surface via-light-surface-container-low to-light-secondary-container/30">
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-teal-200/20 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 right-0 h-80 w-80 rounded-full bg-orange-200/20 blur-3xl" />

      <main className="relative z-10 flex h-dvh flex-col overflow-hidden text-light-on-surface">
        <TickerStrip
          messages={settings.tickerMessages}
          speed={settings.tickerSpeed}
          pauseOnHover={settings.tickerPause}
          className="mx-4 mt-3 rounded-full border border-light-surface-bright/80 bg-light-surface-container-lowest/75 py-2 px-4 backdrop-blur-xl"
          innerClassName="text-light-on-surface"
        />

        {banner && (
          <div className="mx-4 mt-2 flex items-center justify-between gap-4 rounded-xl border border-light-primary bg-light-primary-container/90 px-5 py-2 backdrop-blur-xl">
            <p className="font-title text-title-md font-semibold text-light-on-primary">{banner.title}</p>
            <span className="rounded-full bg-light-primary px-3 py-1 font-label text-label-sm text-light-on-primary">LIVE</span>
          </div>
        )}

        <header className="flex items-center gap-3 px-6 py-3">
          {brand.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="h-9 w-9 rounded-xl bg-white object-contain p-0.5" onError={(e) => (e.currentTarget.style.display = "none")} />
          )}
          <h1 className="font-headline text-headline-md text-light-on-surface">{shopName}</h1>
        </header>

        {/* 7+5 frosted layout */}
        <div className="grid min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden px-6 pb-6">

          {/* Left 7 — payment confirmed */}
          <section className="col-span-7 flex flex-col gap-5 overflow-hidden rounded-xl border border-light-surface-bright/80 bg-light-surface-container-lowest/75 p-6 shadow-lg backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-4xl text-success" aria-hidden="true">check_circle</span>
              <div>
                <p className="font-title text-title-lg font-semibold text-success">Payment Confirmed</p>
                <p className="font-body text-body-md text-light-on-surface-variant">Your receipt is ready</p>
              </div>
            </div>

            <div className="flex flex-1 items-center justify-center">
              <p className="font-display text-display-md text-center text-light-on-surface">{message}</p>
            </div>

            {/* Summary strip */}
            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col items-center gap-1 rounded-lg bg-light-surface-container-low/70 px-3 py-4">
                <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Paid</p>
                <p className="font-mono text-mono-lg font-bold text-light-primary">{money(state.total)}</p>
              </div>
              <div className="flex flex-col items-center gap-1 rounded-lg bg-success-container/85 px-3 py-4">
                <p className="font-label text-label-sm uppercase tracking-wider text-on-success-container">Saved</p>
                <p className="font-mono text-mono-lg font-bold text-on-success-container">{money(savings)}</p>
              </div>
              <div className="flex flex-col items-center gap-1 rounded-lg bg-light-surface-container-low/70 px-3 py-4">
                <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Items</p>
                <p className="font-mono text-mono-lg font-bold text-light-on-surface">{state.lines.length}</p>
              </div>
            </div>

            {state.changeDue != null && state.changeDue > 0 && (
              <div className="flex items-baseline justify-between rounded-lg bg-light-secondary-container/85 px-4 py-3">
                <span className="font-title text-title-md text-light-on-secondary-container">Your change</span>
                <span className="font-mono text-mono-lg font-bold text-light-on-secondary-container">{money(state.changeDue)}</span>
              </div>
            )}
          </section>

          {/* Right 5 — QR frosted */}
          {settings.receiptQr && (
            <section className="col-span-5 flex flex-col items-center justify-center gap-4 overflow-hidden rounded-xl border border-light-surface-bright/80 bg-light-surface-container-lowest/75 p-6 shadow-lg backdrop-blur-xl">
              <span className="material-symbols-outlined text-5xl text-light-primary" aria-hidden="true">qr_code_2</span>
              <div className="text-center">
                <p className="font-title text-title-lg font-semibold text-light-on-surface">Scan for your receipt</p>
                <p className="mt-1 font-body text-body-md text-light-on-surface-variant">Open on your phone in seconds</p>
              </div>
              {settings.whatsapp && (
                <p className="font-label text-label-sm text-light-on-surface-variant">Questions? WhatsApp us on {settings.whatsapp}</p>
              )}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
