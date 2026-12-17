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
      <main className="flex h-dvh flex-col items-center justify-center gap-6 overflow-hidden bg-dark-surface px-8 text-dark-on-surface">
        <span className="material-symbols-outlined text-7xl text-[#86EFAC]" aria-hidden="true">check_circle</span>
        <p className="font-display text-display-md font-bold text-dark-on-surface">M-Pesa Confirmed</p>
        <p className="font-mono text-display-md font-bold text-[#FEA619]">{amount}</p>
        <p className="font-body text-body-lg text-dark-on-surface-variant">Payment received — finalise the sale</p>
      </main>
    );
  }

  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-dark-surface text-dark-on-surface">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed === "normal" ? "fast" : settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="bg-[#DC2626] py-1.5"
        innerClassName="text-[#FFEDD5]"
      />

      <header className="flex items-center gap-3 px-6 py-3">
        <h1 className="font-headline text-headline-md uppercase text-dark-on-surface">{shopName}</h1>
      </header>

      {/* 6+6 split */}
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden px-6 pb-6">

        {/* Left — payment command */}
        <section className="col-span-6 flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded bg-dark-surface-container-high">
              <span className="material-symbols-outlined text-3xl text-[#FEA619]" aria-hidden="true">bolt</span>
            </span>
            <div>
              <p className="font-title text-title-lg font-bold text-dark-on-surface">M-Pesa Express</p>
              <p className="font-body text-body-md text-dark-on-surface-variant">Prompt sent to your phone</p>
            </div>
          </div>

          <div className="flex items-center gap-6 rounded border border-dark-outline-variant bg-dark-surface-container p-4">
            <CountdownRing seconds={60} strokeColor="#FEA619" trackColor="#353438" />
            <div>
              <p className="font-label text-label-sm uppercase tracking-widest text-dark-on-surface-variant">Amount</p>
              <p className="font-mono text-display-md font-bold text-[#FEA619]">{amount}</p>
              <p className="mt-1 font-body text-body-md text-dark-on-surface-variant">Waiting for PIN confirmation</p>
            </div>
          </div>

          {/* Steps — vertical cards with left accent on active */}
          <div className="flex flex-col gap-2" role="list">
            {[
              { icon: "phone_iphone", title: "The pop-up appears", body: "Unlock your phone screen" },
              { icon: "pin", title: "Enter your PIN", body: `Confirm ${amount} on M-Pesa` },
              { icon: "mark_email_read", title: "Get your SMS receipt", body: "Instant confirmation here" },
            ].map((s, i) => (
              <div key={i} role="listitem" className={`flex items-center gap-3 rounded border border-dark-outline-variant bg-dark-surface-container p-3 ${i === 0 ? "border-l-4 border-l-[#FEA619]" : ""}`}>
                <span className="material-symbols-outlined text-xl text-dark-secondary" aria-hidden="true">{s.icon}</span>
                <div>
                  <p className="font-title text-title-md font-semibold text-dark-on-surface">{s.title}</p>
                  <p className="font-body text-body-md text-dark-on-surface-variant">{s.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right — while you wait gallery */}
        <section className="col-span-6 flex flex-col gap-3">
          <WhileYouWaitCarousel
            items={waitItems}
            imageSrc={imageSrc}
            money={money}
            heading={settings.mpesaHeading || "While you wait"}
            subtext="Tap any item to preview"
            activeRingClass="ring-2 ring-[#FEA619]"
            cardClass="bg-dark-surface-container rounded"
          />
        </section>
      </div>
    </main>
  );
}
