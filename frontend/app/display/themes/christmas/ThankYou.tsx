"use client";

import type { DisplayProps } from "../types";

export function ThankYou({ state, brand, money, shopName, settings, keyQuery }: DisplayProps) {
  const savings = state.discount + state.lines.reduce((s, l) => s + Math.max(0, l.was - l.price) * l.qty, 0);
  const message = settings.thankYouMessage || "Thank you for shopping with us!";

  return (
    <main className="grid h-dvh grid-cols-12 overflow-hidden bg-light-surface text-light-on-surface">
      {/* Left 4-col pine sidebar — thank-you message */}
      <aside className="col-span-4 flex flex-col items-center justify-center gap-5 bg-[#004C22] p-8 text-white">
        <span className="snowflake text-4xl" aria-hidden="true">❄</span>
        {brand.logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="h-12 w-12 rounded bg-white object-contain p-1" onError={(e) => (e.currentTarget.style.display = "none")} />
        )}
        <p className="text-center font-display text-display-md text-white">{message}</p>
        <p className="font-body text-body-md text-white/70">{shopName}</p>
      </aside>

      {/* Right 8-col ivory — receipt summary + QR */}
      <section className="col-span-8 flex min-h-0 flex-col gap-5 p-8">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-4xl text-success" aria-hidden="true">check_circle</span>
          <div>
            <p className="font-title text-title-lg font-semibold text-success">Payment Confirmed</p>
            <p className="font-body text-body-md text-light-on-surface-variant">Your receipt is ready</p>
          </div>
        </div>

        {/* Summary strip — 3 cells */}
        <div className="grid grid-cols-3 gap-4">
          <div className="flex flex-col items-center gap-1.5 rounded-lg bg-light-surface-container-low px-3 py-5">
            <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Amount Paid</p>
            <p className="font-mono text-mono-lg font-bold text-light-primary">{money(state.total)}</p>
          </div>
          <div className="flex flex-col items-center gap-1.5 rounded-lg bg-success-container px-3 py-5">
            <p className="font-label text-label-sm uppercase tracking-wider text-on-success-container">Total Saved</p>
            <p className="font-mono text-mono-lg font-bold text-on-success-container">{money(savings)}</p>
          </div>
          <div className="flex flex-col items-center gap-1.5 rounded-lg bg-light-surface-container-low px-3 py-5">
            <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Items</p>
            <p className="font-mono text-mono-lg font-bold text-light-on-surface">{state.lines.length}</p>
          </div>
        </div>

        {state.changeDue != null && state.changeDue > 0 && (
          <div className="flex items-baseline justify-between rounded-lg bg-light-tertiary-container px-4 py-3">
            <span className="font-title text-title-md text-light-on-tertiary-container">Your change</span>
            <span className="font-mono text-mono-lg font-bold text-light-on-tertiary-container">{money(state.changeDue)}</span>
          </div>
        )}

        {/* Receipt QR block */}
        {settings.receiptQr && (
          <div className="mt-auto flex flex-1 items-center justify-center gap-6 rounded-lg border border-light-outline-variant/30 bg-light-surface-container-lowest p-6">
            <span className="material-symbols-outlined text-6xl text-light-primary" aria-hidden="true">qr_code_2</span>
            <div>
              <p className="font-title text-title-lg font-semibold text-light-on-surface">Scan for your receipt</p>
              <p className="font-body text-body-md text-light-on-surface-variant">Open on your phone in seconds</p>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
