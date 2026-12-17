"use client";

import { TickerStrip } from "../../components/TickerStrip";
import type { DisplayProps } from "../types";

export function ThankYou({ state, brand, money, shopName, settings, keyQuery }: DisplayProps) {
  const savings = state.discount + state.lines.reduce((s, l) => s + Math.max(0, l.was - l.price) * l.qty, 0);
  const message = settings.thankYouMessage || "Thank you for shopping with us!";

  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-8 overflow-hidden bg-dark-surface px-8 text-dark-on-surface">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed === "normal" ? "fast" : settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="absolute inset-x-0 top-0 bg-[#DC2626] py-1.5"
        innerClassName="text-[#FFEDD5]"
      />

      {brand.logo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="h-12 w-12 rounded bg-white object-contain p-1" onError={(e) => (e.currentTarget.style.display = "none")} />
      )}

      <div className="bf-reveal flex flex-col items-center gap-3">
        <span className="material-symbols-outlined text-6xl text-[#86EFAC]" aria-hidden="true">check_circle</span>
        <p className="font-display text-display-lg text-dark-on-surface">{message}</p>
      </div>

      <div className="bf-reveal bf-delay-1 grid w-full max-w-3xl grid-cols-3 gap-4">
        <div className="flex flex-col items-center gap-1.5 rounded border border-dark-outline-variant bg-dark-surface-container p-5">
          <p className="font-label text-label-sm uppercase tracking-widest text-dark-on-surface-variant">Amount Paid</p>
          <p className="font-mono text-mono-lg font-bold text-dark-secondary">{money(state.total)}</p>
        </div>
        <div className="flex flex-col items-center gap-1.5 rounded border border-dark-outline-variant bg-dark-surface-container p-5">
          <p className="font-label text-label-sm uppercase tracking-widest text-dark-on-surface-variant">Total Saved</p>
          <p className="font-mono text-mono-lg font-bold text-[#FEA619]">{money(savings)}</p>
        </div>
        <div className="flex flex-col items-center gap-1.5 rounded border border-dark-outline-variant bg-dark-surface-container p-5">
          <p className="font-label text-label-sm uppercase tracking-widest text-dark-on-surface-variant">Items</p>
          <p className="font-mono text-mono-lg font-bold text-dark-on-surface">{state.lines.length}</p>
        </div>
      </div>

      {state.changeDue != null && state.changeDue > 0 && (
        <div className="bf-reveal bf-delay-2 flex items-baseline justify-between gap-8 rounded bg-[#15803D]/25 px-6 py-3">
          <span className="font-title text-title-lg text-[#86EFAC]">Your change</span>
          <span className="font-mono text-display-md font-bold text-[#86EFAC]">{money(state.changeDue)}</span>
        </div>
      )}

      <p className="font-label text-label-sm text-dark-on-surface-variant">{shopName} · {settings.tillNumber ?? ""}</p>

      {/* QR block */}
      {settings.receiptQr && (
        <div className="nye-glass flex items-center justify-center gap-4 rounded-xl px-6 py-3">
          <span className="material-symbols-outlined text-3xl text-[#FEA619]" aria-hidden="true">qr_code_2</span>
          <p className="font-title text-title-md text-white">Scan for your receipt</p>
        </div>
      )}
    </main>
  );
}
