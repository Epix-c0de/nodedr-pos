"use client";

import { TickerStrip } from "../../components/TickerStrip";
import { CountdownRing } from "../../components/CountdownRing";
import { WhileYouWaitCarousel } from "../../components/WhileYouWaitCarousel";
import type { DisplayProps } from "../types";

export function Mpesa({ state, showcase, money, imageSrc, shopName, settings }: DisplayProps) {
  const amount = money(state.total);

  const waitItems = settings.mpesaCarouselMode === "pinned"
    ? showcase.filter((_, i) => settings.mpesaProducts.includes(i))
    : showcase.slice(0, 5);

  if (state.mpesa === "paid") {
    return (
      <main className="flex h-dvh flex-col items-center justify-center gap-6 overflow-hidden bg-light-surface p-8 text-light-on-surface">
        <span className="material-symbols-outlined nb-box bg-white p-2 text-7xl text-success" aria-hidden="true">check_circle</span>
        <p className="nb-box bg-white px-8 py-3 font-display text-display-md uppercase">M-Pesa Confirmed</p>
        <p className="nb-box-sm bg-light-primary px-6 py-2 font-mono text-display-md font-bold text-light-on-primary">{amount}</p>
      </main>
    );
  }

  return (
    <main className="flex h-dvh flex-col gap-4 overflow-hidden bg-light-surface p-6 text-light-on-surface">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="nb-box-sm bg-light-secondary-container py-2 px-4"
        innerClassName="text-light-on-secondary-container"
      />

      <header className="flex items-center gap-3">
        <h1 className="font-headline text-headline-md uppercase text-light-on-surface">{shopName}</h1>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden">

        {/* Left — payment card */}
        <section className="col-span-6 nb-box flex flex-col gap-5 overflow-hidden bg-white p-6">
          <div className="flex items-center gap-3">
            <span className="nb-box-sm flex h-14 w-14 shrink-0 items-center justify-center bg-[#FED01B]">
              <span className="material-symbols-outlined text-3xl text-[#0D0D0D]" aria-hidden="true">smartphone</span>
            </span>
            <div>
              <p className="font-title text-title-lg font-bold uppercase text-light-on-surface">M-Pesa Payment</p>
              <p className="font-body text-body-md text-light-on-surface-variant">Prompt sent to your phone</p>
            </div>
          </div>

          <div className="nb-box-sm flex items-center gap-6 bg-light-surface-container p-4">
            <CountdownRing seconds={60} strokeColor="#0037B0" trackColor="#CFC2D4" />
            <div>
              <p className="font-label text-label-sm font-bold uppercase text-light-on-surface-variant">Amount</p>
              <p className="font-mono text-display-md font-bold text-[#0037B0]">{amount}</p>
              <p className="mt-1 font-body text-body-md text-light-on-surface-variant">Waiting for PIN confirmation</p>
            </div>
          </div>

          {/* Steps — nb-box cards */}
          <div className="flex flex-col gap-2" role="list">
            {[
              { icon: "phone_iphone", title: "The pop-up appears", body: "Unlock your phone screen" },
              { icon: "pin", title: "Enter your PIN", body: `Confirm ${amount} on M-Pesa` },
              { icon: "mark_email_read", title: "Get your SMS receipt", body: "Instant confirmation here" },
            ].map((s, i) => (
              <div key={i} role="listitem" className={`nb-box-sm flex items-center gap-3 bg-white p-3 ${i === 0 ? "bg-[#FED01B]/40" : ""}`}>
                <span className="material-symbols-outlined text-xl text-[#0037B0]" aria-hidden="true">{s.icon}</span>
                <div>
                  <p className="font-title text-title-md font-bold uppercase text-light-on-surface">{s.title}</p>
                  <p className="font-body text-body-md text-light-on-surface-variant">{s.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right — while you wait */}
        <section className="col-span-6 nb-box flex flex-col gap-3 overflow-hidden bg-white p-4">
          <WhileYouWaitCarousel
            items={waitItems}
            imageSrc={imageSrc}
            money={money}
            heading={settings.mpesaHeading || "While you wait"}
            subtext="Tap any item to preview"
            activeRingClass="ring-2 ring-[#0037B0]"
            cardClass="nb-box-sm bg-light-surface-container"
          />
        </section>
      </div>
    </main>
  );
}
