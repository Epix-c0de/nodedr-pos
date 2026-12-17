"use client";

import { TickerStrip } from "../../components/TickerStrip";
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
      <main className="flex h-dvh flex-col items-center justify-center gap-5 overflow-hidden bg-light-surface px-8 text-light-on-surface">
        <span className="material-symbols-outlined rounded-full bg-success-container p-3 text-6xl text-on-success-container" aria-hidden="true">check_circle</span>
        <p className="font-display text-display-md text-light-on-surface">M-Pesa Confirmed</p>
        <p className="rounded border border-light-outline-variant bg-white px-6 py-2 font-mono text-display-md font-bold text-light-primary shadow-sm">{amount}</p>
        <p className="font-body text-body-lg text-light-on-surface-variant">Payment received — finalise the sale</p>
      </main>
    );
  }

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

        {/* Left rail — payment */}
        <aside className="col-span-4 flex flex-col gap-5 overflow-hidden rounded border border-light-outline-variant bg-light-surface-container-low p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-light-outline-variant bg-white shadow-sm">
              <span className="material-symbols-outlined text-3xl text-light-primary" aria-hidden="true">smartphone</span>
            </span>
            <div>
              <p className="font-title text-title-lg font-semibold text-light-on-surface">M-Pesa Payment</p>
              <p className="font-body text-body-md text-light-on-surface-variant">Prompt sent to your phone</p>
            </div>
          </div>

          <div className="flex items-center gap-5 rounded border border-light-outline-variant bg-white p-4 shadow-sm">
            <CountdownRing seconds={60} strokeColor="#0067C0" trackColor="#CFC2D4" />
            <div>
              <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Amount</p>
              <p className="font-mono text-display-md font-bold text-light-primary">{amount}</p>
              <p className="mt-1 font-body text-body-md text-light-on-surface-variant">Waiting for PIN confirmation</p>
            </div>
          </div>

          <MpesaSteps
            amount={amount}
            activeStep={0}
            activeClass="border-2 border-light-primary bg-white text-light-on-surface shadow-sm"
            inactiveClass="border border-light-outline-variant bg-white/60 text-light-on-surface-variant opacity-70"
          />
        </aside>

        {/* Right workspace — while you wait */}
        <section className="col-span-8 flex min-h-0 flex-col gap-3 overflow-hidden rounded border border-light-outline-variant bg-light-surface-container-low p-5 shadow-sm">
          <WhileYouWaitCarousel
            items={waitItems}
            imageSrc={imageSrc}
            money={money}
            heading={settings.mpesaHeading || "While you wait"}
            subtext="Browse our products"
            activeRingClass="ring-2 ring-light-primary"
            cardClass="rounded border border-light-outline-variant bg-white shadow-sm"
          />
        </section>
      </div>
    </main>
  );
}
