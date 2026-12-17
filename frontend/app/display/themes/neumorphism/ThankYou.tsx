"use client";

import { TickerStrip } from "../../components/TickerStrip";
import type { DisplayProps } from "../types";

export function ThankYou({ state, brand, money, shopName, settings, keyQuery }: DisplayProps) {
  const savings = state.discount + state.lines.reduce((s, l) => s + Math.max(0, l.was - l.price) * l.qty, 0);
  const message = settings.thankYouMessage || "Thank you for shopping with us!";

  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-8 overflow-hidden bg-[#EAECE5] px-8 text-[#1F1A22]">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="absolute inset-x-0 top-0 neu-raised-sm rounded-none bg-light-primary-container py-2 px-5"
        innerClassName="text-light-on-primary"
      />

      {brand.logo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="neu-raised-sm h-12 w-12 rounded-xl bg-[#EAECE5] object-contain p-1" onError={(e) => (e.currentTarget.style.display = "none")} />
      )}

      <div className="neu-raised flex flex-col items-center gap-3 rounded-2xl bg-[#EAECE5] px-10 py-8">
        <span className="neu-inset flex items-center justify-center rounded-full bg-[#BCF0AE] p-3">
          <span className="material-symbols-outlined text-4xl text-[#154212]" aria-hidden="true">check_circle</span>
        </span>
        <p className="font-display text-display-md font-normal text-[#1F1A22]">{message}</p>
        <p className="font-label text-label-lg text-[#6c6f66]">{shopName}</p>
      </div>

      {/* Summary — three inset wells */}
      <div className="grid w-full max-w-3xl grid-cols-3 gap-4">
        <div className="neu-inset flex flex-col items-center gap-1.5 rounded-xl bg-[#EAECE5] px-3 py-5">
          <p className="font-label text-label-sm text-[#6c6f66] uppercase tracking-wider">Paid</p>
          <p className="font-mono text-mono-lg font-bold text-[#154212]">{money(state.total)}</p>
        </div>
        <div className="neu-inset flex flex-col items-center gap-1.5 rounded-xl bg-[#BCF0AE] px-3 py-5">
          <p className="font-label text-label-sm text-[#154212] uppercase tracking-wider">Saved</p>
          <p className="font-mono text-mono-lg font-bold text-[#154212]">{money(savings)}</p>
        </div>
        <div className="neu-inset flex flex-col items-center gap-1.5 rounded-xl bg-[#EAECE5] px-3 py-5">
          <p className="font-label text-label-sm text-[#6c6f66] uppercase tracking-wider">Items</p>
          <p className="font-mono text-mono-lg font-bold text-[#1F1A22]">{state.lines.length}</p>
        </div>
      </div>

      {state.changeDue != null && state.changeDue > 0 && (
        <div className="neu-raised-sm flex items-baseline justify-between gap-8 rounded-xl bg-[#EAECE5] px-6 py-3">
          <span className="font-title text-title-md text-[#1F1A22]">Your change</span>
          <span className="font-mono text-mono-lg font-bold text-[#154212]">{money(state.changeDue)}</span>
        </div>
      )}

      {/* QR well */}
      {settings.receiptQr && (
        <div className="neu-inset flex items-center justify-center gap-4 rounded-2xl bg-[#EAECE5] px-6 py-4">
          <span className="material-symbols-outlined text-4xl text-[#154212]" aria-hidden="true">qr_code_2</span>
          <p className="font-title text-title-md text-[#1F1A22]">Scan for your receipt</p>
        </div>
      )}
    </main>
  );
}
