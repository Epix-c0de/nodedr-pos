"use client";

import { TickerStrip } from "../../components/TickerStrip";
import type { DisplayProps } from "../types";

export function ThankYou({ state, brand, money, shopName, settings, keyQuery }: DisplayProps) {
  const savings = state.discount + state.lines.reduce((s, l) => s + Math.max(0, l.was - l.price) * l.qty, 0);
  const message = settings.thankYouMessage || "Thank you for shopping with us!";

  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-8 overflow-hidden bg-light-surface p-8 text-light-on-surface">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="absolute inset-x-0 top-0 nb-box-sm bg-light-secondary-container py-2 px-4"
        innerClassName="text-light-on-secondary-container"
      />

      {brand.logo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="nb-box-sm h-12 w-12 bg-white object-contain p-1" onError={(e) => (e.currentTarget.style.display = "none")} />
      )}

      <div className="nb-box flex flex-col items-center gap-3 bg-white px-10 py-8">
        <span className="material-symbols-outlined text-6xl text-success" aria-hidden="true">check_circle</span>
        <p className="font-display text-display-md text-light-on-surface uppercase">{message}</p>
        <p className="font-label text-label-lg font-bold text-light-on-surface-variant uppercase">{shopName}</p>
      </div>

      {/* Summary — 3 nb-boxes */}
      <div className="grid w-full max-w-3xl grid-cols-3 gap-4">
        <div className="nb-box-sm flex flex-col items-center gap-1 bg-white px-3 py-5">
          <p className="font-label text-label-sm font-bold uppercase text-light-on-surface-variant">Paid</p>
          <p className="font-mono text-mono-lg font-bold text-[#0037B0]">{money(state.total)}</p>
        </div>
        <div className="nb-box-sm flex flex-col items-center gap-1 bg-[#FED01B] px-3 py-5">
          <p className="font-label text-label-sm font-bold uppercase text-[#0D0D0D]">Saved</p>
          <p className="font-mono text-mono-lg font-bold text-[#0D0D0D]">{money(savings)}</p>
        </div>
        <div className="nb-box-sm flex flex-col items-center gap-1 bg-white px-3 py-5">
          <p className="font-label text-label-sm font-bold uppercase text-light-on-surface-variant">Items</p>
          <p className="font-mono text-mono-lg font-bold text-light-on-surface">{state.lines.length}</p>
        </div>
      </div>

      {state.changeDue != null && state.changeDue > 0 && (
        <div className="nb-box flex items-center justify-between gap-8 bg-light-primary px-6 py-3 text-light-on-primary">
          <span className="font-title text-title-lg font-bold uppercase">Your Change</span>
          <span className="font-mono text-display-md font-bold">{money(state.changeDue)}</span>
        </div>
      )}

      {/* QR block */}
      {settings.receiptQr && (
        <div className="nb-box flex items-center justify-center gap-4 bg-white px-6 py-4">
          <span className="material-symbols-outlined text-4xl text-light-primary" aria-hidden="true">qr_code_2</span>
          <p className="font-title text-title-md font-bold uppercase">Scan for your receipt</p>
        </div>
      )}
    </main>
  );
}
