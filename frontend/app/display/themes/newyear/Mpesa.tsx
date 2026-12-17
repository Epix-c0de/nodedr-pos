"use client";

import { CountdownRing } from "../../components/CountdownRing";
import { MpesaSteps } from "../../components/MpesaSteps";
import { WhileYouWaitCarousel } from "../../components/WhileYouWaitCarousel";
import type { DisplayProps } from "../types";

export function Mpesa({ state, showcase, money, imageSrc, shopName, settings }: DisplayProps) {
  const amount = money(state.total);

  const waitItems = settings.mpesaCarouselMode === "pinned"
    ? showcase.filter((_, i) => settings.mpesaProducts.includes(i))
    : showcase.slice(0, 5);

  if (state.mpesa === "paid") {
    return (
      <main className="nye-mesh flex h-dvh flex-col items-center justify-center gap-6 overflow-hidden p-8 text-white">
        <span className="sparkle text-3xl text-[#FACC15]" aria-hidden="true">✦</span>
        <span className="material-symbols-outlined text-7xl text-[#86EFAC]" aria-hidden="true">check_circle</span>
        <p className="nye-glass rounded-full px-8 py-2 font-display text-display-md text-white">M-Pesa Confirmed</p>
        <p className="nye-glass rounded-full px-6 py-1.5 font-mono text-display-md font-bold text-[#FACC15]">{amount}</p>
        <p className="font-body text-body-lg text-white/70">Payment received — finalise the sale</p>
      </main>
    );
  }

  return (
    <main className="nye-mesh flex h-dvh flex-col items-center justify-center gap-5 overflow-hidden p-8 text-white">
      {/* Glass pill header */}
      <header className="nye-glass flex w-full max-w-4xl items-center justify-between gap-4 rounded-full px-6 py-2.5">
        <div className="flex items-center gap-3">
          <span className="sparkle text-xl" aria-hidden="true">✦</span>
          <h1 className="font-headline text-headline-md text-white">{shopName}</h1>
        </div>
        <span className="font-label text-label-sm text-white/60">{settings.tillNumber ?? ""}</span>
      </header>

      {/* Centered payment card */}
      <div className="nye-glass flex w-full max-w-5xl flex-col gap-5 rounded-2xl p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#FACC15]/15">
            <span className="material-symbols-outlined text-4xl text-[#FACC15]" aria-hidden="true">smartphone</span>
          </span>
          <div>
            <p className="font-title text-title-lg font-semibold text-white">M-Pesa Payment</p>
            <p className="font-body text-body-md text-white/70">Prompt sent to your phone</p>
          </div>
        </div>

        <div className="flex items-center gap-6 rounded-xl border border-white/10 bg-white/5 p-4">
          <CountdownRing seconds={60} strokeColor="#FACC15" trackColor="rgba(255,255,255,0.16)" />
          <div>
            <p className="font-label text-label-sm uppercase tracking-wider text-white/60">Amount</p>
            <p className="font-mono text-display-md font-bold text-[#FACC15]">{amount}</p>
            <p className="mt-1 font-body text-body-md text-white/70">Waiting for PIN confirmation</p>
          </div>
        </div>

        {/* Steps — each a glass panel */}
        <MpesaSteps
          amount={amount}
          activeStep={0}
          activeClass="ring-2 ring-[#FACC15]/60 bg-white/10 text-white"
          inactiveClass="bg-white/5 text-white/60 opacity-70"
        />
      </div>

      {/* While you wait — bottom glass strip */}
      <div className="nye-glass w-full max-w-5xl rounded-2xl p-4">
        <WhileYouWaitCarousel
          items={waitItems}
          imageSrc={imageSrc}
          money={money}
          heading={settings.mpesaHeading || "While you wait"}
          subtext="Browse our products"
          activeRingClass="ring-2 ring-[#FACC15]/70"
          cardClass="nye-glass rounded-xl"
        />
      </div>
    </main>
  );
}
