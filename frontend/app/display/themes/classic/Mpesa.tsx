"use client";

import { TickerStrip } from "../../components/TickerStrip";
import { CountdownRing } from "../../components/CountdownRing";
import { MpesaSteps } from "../../components/MpesaSteps";
import { WhileYouWaitCarousel } from "../../components/WhileYouWaitCarousel";
import type { DisplayProps } from "../types";

export function Mpesa({ state, showcase, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const amount = money(state.total);
  const phone = state.lines.length > 0 ? "0712 *** ***" : "—"; // phone not in state; cashier sees it

  const waitItems = settings.mpesaCarouselMode === "pinned" && settings.mpesaProducts.length > 0
    ? showcase.filter((_, i) => settings.mpesaProducts.includes(i))
    : showcase.slice(0, 5);

  if (state.mpesa === "paid") {
    return (
      <main className="dsp-classic flex h-dvh flex-col items-center justify-center gap-6 bg-light-surface text-light-on-surface px-8">
        <span className="material-symbols-outlined text-7xl text-success" aria-hidden="true">check_circle</span>
        <p className="font-display text-display-md text-light-on-surface font-bold">M-Pesa Confirmed</p>
        <p className="font-mono text-mono-lg text-light-primary font-bold">{amount}</p>
        <p className="font-body text-body-lg text-light-on-surface-variant">Payment received — finalise the sale</p>
      </main>
    );
  }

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
          <img src={`/api/display/image/${brand.logo}${settings.tillNumber ? `?key=` : ``}`} alt="" className="h-9 w-9 rounded-lg bg-white object-contain p-0.5" onError={(e) => (e.currentTarget.style.display = "none")} />
        )}
        <h1 className="font-headline text-headline-md text-light-on-surface">{shopName}</h1>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-12 gap-4 overflow-hidden px-6 pb-6">

        {/* Left — payment UI */}
        <section className="col-span-6 flex flex-col gap-5 overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-light-secondary-container">
              <span className="material-symbols-outlined text-3xl text-light-on-secondary-container" aria-hidden="true">smartphone</span>
            </span>
            <div>
              <p className="font-title text-title-lg font-bold text-light-on-surface">M-Pesa Payment</p>
              <p className="font-body text-body-md text-light-on-surface-variant">Sending prompt to {phone}</p>
            </div>
          </div>

          {/* Countdown ring + amount */}
          <div className="flex items-center gap-6 rounded-xl bg-light-surface-container p-4">
            <CountdownRing
              seconds={60}
              strokeColor="#500088"
              trackColor="rgba(80,0,136,0.15)"
            />
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">Amount</p>
              <p className="font-mono text-display-md font-bold text-light-primary">{amount}</p>
              <p className="font-body text-body-md text-light-on-surface-variant mt-1">Waiting for PIN confirmation</p>
            </div>
          </div>

          {/* 3-step guide */}
          <MpesaSteps
            amount={amount}
            activeStep={0}
            activeClass="bg-light-primary-container ring-2 ring-light-primary text-light-on-primary-container"
            inactiveClass="bg-light-surface-container text-light-on-surface-variant opacity-60"
          />
        </section>

        {/* Right — while you wait */}
        <section className="col-span-6 flex flex-col gap-3 overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-4">
          <WhileYouWaitCarousel
            items={waitItems}
            imageSrc={imageSrc}
            money={money}
            heading={settings.mpesaHeading || "While you wait"}
            subtext="Browse our products"
            activeRingClass="ring-2 ring-light-primary"
            cardClass="bg-light-surface-container rounded-xl border border-light-outline-variant"
          />
        </section>
      </div>
    </main>
  );
}
