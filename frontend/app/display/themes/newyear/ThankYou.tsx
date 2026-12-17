"use client";

import type { DisplayProps } from "../types";

export function ThankYou({ state, brand, money, shopName, settings, keyQuery }: DisplayProps) {
  const savings = state.discount + state.lines.reduce((s, l) => s + Math.max(0, l.was - l.price) * l.qty, 0);
  const message = settings.thankYouMessage || "Thank you for shopping with us!";

  return (
    <main className="nye-mesh flex h-dvh flex-col items-center justify-center gap-8 overflow-hidden p-8 text-white">
      {brand.logo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/display/image/${brand.logo}${keyQuery}`} alt="" className="nye-glass h-12 w-12 rounded-xl bg-white object-contain p-1" onError={(e) => (e.currentTarget.style.display = "none")} />
      )}

      <div className="nye-glass flex flex-col items-center gap-3 rounded-2xl px-10 py-8">
        <span className="sparkle text-4xl text-[#FACC15]" aria-hidden="true">✦</span>
        <span className="material-symbols-outlined text-5xl text-[#86EFAC]" aria-hidden="true">check_circle</span>
        <p className="font-display text-display-md text-white">{message}</p>
        <p className="font-label text-label-lg text-white/60">{shopName}</p>
      </div>

      {/* Summary — glass cells */}
      <div className="grid w-full max-w-3xl grid-cols-3 gap-4">
        <div className="nye-glass flex flex-col items-center gap-1.5 rounded-xl px-3 py-5">
          <p className="font-label text-label-sm uppercase tracking-wider text-white/60">Paid</p>
          <p className="font-mono text-mono-lg font-bold text-[#FACC15]">{money(state.total)}</p>
        </div>
        <div className="nye-glass flex flex-col items-center gap-1.5 rounded-xl px-3 py-5">
          <p className="font-label text-label-sm uppercase tracking-wider text-white/60">Saved</p>
          <p className="font-mono text-mono-lg font-bold text-[#7BD0FF]">{money(savings)}</p>
        </div>
        <div className="nye-glass flex flex-col items-center gap-1.5 rounded-xl px-3 py-5">
          <p className="font-label text-label-sm uppercase tracking-wider text-white/60">Items</p>
          <p className="font-mono text-mono-lg font-bold text-white">{state.lines.length}</p>
        </div>
      </div>

      {state.changeDue != null && state.changeDue > 0 && (
        <div className="nye-glass flex items-baseline justify-between gap-8 rounded-xl px-6 py-3">
          <span className="font-title text-title-md text-[#86EFAC]">Your change</span>
          <span className="font-mono text-mono-lg font-bold text-[#86EFAC]">{money(state.changeDue)}</span>
        </div>
      )}

      {/* QR block */}
      {settings.receiptQr && (
        <div className="nye-glass flex items-center justify-center gap-4 rounded-xl px-6 py-4">
          <span className="material-symbols-outlined text-4xl text-[#FACC15]" aria-hidden="true">qr_code_2</span>
          <p className="font-title text-title-md text-white">Scan for your receipt</p>
        </div>
      )}
    </main>
  );
}
