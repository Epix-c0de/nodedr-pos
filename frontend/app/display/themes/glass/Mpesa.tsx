"use client";

import { TickerStrip } from "../../components/TickerStrip";
import { CountdownRing } from "../../components/CountdownRing";
import { MpesaSteps } from "../../components/MpesaSteps";
import { WhileYouWaitCarousel } from "../../components/WhileYouWaitCarousel";
import type { DisplayProps } from "../types";

export function Mpesa({ state, showcase, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const amount = money(state.total);

  const waitItems = settings.mpesaCarouselMode === "pinned"
    ? showcase.filter((_, i) => settings.mpesaProducts.includes(i))
    : showcase.slice(0, 5);

  if (state.mpesa === "paid") {
    return (
      <div className="relative min-h-dvh overflow-hidden bg-gradient-to-br from-light-surface via-light-surface-container-low to-light-secondary-container/30">
        <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-teal-200/20 blur-3xl" />
        <main className="relative z-10 flex h-dvh flex-col items-center justify-center gap-6 text-light-on-surface">
          <span className="material-symbols-outlined text-7xl text-success" aria-hidden="true">check_circle</span>
          <p className="font-display text-display-md text-light-on-surface">M-Pesa Confirmed</p>
          <p className="rounded-full bg-light-primary-container/90 px-8 py-2 font-mono text-display-md font-bold text-light-on-primary-container backdrop-blur-xl">{amount}</p>
          <p className="font-body text-body-lg text-light-on-surface-variant">Payment received — finalise the sale</p>
        </main>
      </div>
    );
  }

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
          <h1 className="font-headline text-headline-md text-light-on-surface">{shopName}</h1>
        </header>

        {/* Payment card + steps */}
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden px-6 pb-2">
          <div className="flex flex-col gap-4 rounded-xl border border-light-surface-bright/80 bg-light-surface-container-lowest/75 p-5 shadow-lg backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-light-surface-bright/80 bg-light-secondary-container">
                <span className="material-symbols-outlined text-3xl text-light-on-secondary-container" aria-hidden="true">smartphone</span>
              </span>
              <div>
                <p className="font-title text-title-lg font-semibold text-light-on-surface">M-Pesa Payment</p>
                <p className="font-body text-body-md text-light-on-surface-variant">Prompt sent to your phone</p>
              </div>
            </div>

            {/* Countdown + text in a frosted sub-card */}
            <div className="flex items-center gap-6 rounded-lg border border-light-surface-bright/60 bg-light-surface-container/70 p-4 backdrop-blur-xl">
              <CountdownRing seconds={60} strokeColor="#0F766E" trackColor="rgba(15,118,110,0.15)" />
              <div>
                <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Time remaining</p>
                <p className="font-mono text-display-md font-bold text-light-primary">{amount}</p>
                <p className="mt-1 font-body text-body-md text-light-on-surface-variant">Waiting for PIN confirmation</p>
              </div>
            </div>

            {/* Steps — horizontal 3-col grid */}
            <MpesaSteps
              amount={amount}
              activeStep={0}
              activeClass="border-2 border-light-primary bg-light-surface-container-lowest/80 text-light-on-surface backdrop-blur-xl"
              inactiveClass="bg-light-surface-container/60 text-light-on-surface-variant opacity-60"
            />
          </div>

          {/* While you wait — 5-col grid strip */}
          <div className="min-h-0 flex-1 overflow-hidden">
            <WhileYouWaitCarousel
              items={waitItems}
              imageSrc={imageSrc}
              money={money}
              heading={settings.mpesaHeading || "While you wait"}
              subtext="Tap any item to preview"
              activeRingClass="ring-2 ring-light-primary"
              cardClass="rounded-xl border border-light-surface-bright/80 bg-light-surface-container-lowest/75 backdrop-blur-xl"
            />
          </div>
        </div>
      </main>
    </div>
  );
}
