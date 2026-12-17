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
      <main className="flex h-dvh flex-col items-center justify-center gap-6 overflow-hidden bg-[#EAECE5] px-8 text-[#1F1A22]">
        <span className="neu-inset flex items-center justify-center rounded-full bg-[#BCF0AE] p-4">
          <span className="material-symbols-outlined text-6xl text-[#154212]" aria-hidden="true">check_circle</span>
        </span>
        <p className="neu-raised rounded-2xl bg-[#EAECE5] px-8 py-3 font-display text-display-md font-normal">M-Pesa Confirmed</p>
        <p className="neu-inset rounded-xl bg-[#EAECE5] px-6 py-2 font-mono text-display-md font-bold text-[#154212]">{amount}</p>
      </main>
    );
  }

  return (
    <main className="flex h-dvh flex-col gap-4 overflow-hidden bg-[#EAECE5] p-6 text-[#1F1A22]">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="neu-raised-sm rounded-full bg-light-primary-container py-2 px-5"
        innerClassName="text-light-on-primary"
      />

      <header className="flex items-center gap-3">
        <h1 className="font-headline text-headline-md text-[#1F1A22]">{shopName}</h1>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden">

        {/* Left — payment card */}
        <section className="neu-raised col-span-6 flex flex-col gap-5 overflow-hidden rounded-2xl bg-[#EAECE5] p-6">
          <div className="flex items-center gap-3">
            <span className="neu-inset flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#EAECE5]">
              <span className="material-symbols-outlined text-3xl text-[#9B4500]" aria-hidden="true">smartphone</span>
            </span>
            <div>
              <p className="font-title text-title-lg font-semibold text-[#1F1A22]">M-Pesa Payment</p>
              <p className="font-body text-body-md text-[#6c6f66]">Prompt sent to your phone</p>
            </div>
          </div>

          <div className="neu-inset flex items-center gap-6 rounded-xl bg-[#EAECE5] p-4">
            <CountdownRing seconds={60} strokeColor="#154212" trackColor="#c8cbc1" />
            <div>
              <p className="font-label text-label-sm text-[#6c6f66] uppercase tracking-wider">Amount</p>
              <p className="font-mono text-display-md font-bold text-[#154212]">{amount}</p>
              <p className="mt-1 font-body text-body-md text-[#6c6f66]">Waiting for PIN confirmation</p>
            </div>
          </div>

          {/* Steps — alternating depth cards */}
          <div className="flex flex-col gap-2" role="list">
            {[
              { icon: "phone_iphone", title: "The pop-up appears", body: "Unlock your phone screen" },
              { icon: "pin", title: "Enter your PIN", body: `Confirm ${amount} on M-Pesa` },
              { icon: "mark_email_read", title: "Get your SMS receipt", body: "Instant confirmation here" },
            ].map((s, i) => (
              <div key={i} role="listitem" className={`flex items-center gap-3 rounded-xl bg-[#EAECE5] p-3 ${i % 2 === 0 ? "neu-raised-sm" : "neu-inset"}`}>
                <span className="material-symbols-outlined text-xl text-[#9B4500]" aria-hidden="true">{s.icon}</span>
                <div>
                  <p className="font-title text-title-md font-semibold text-[#1F1A22]">{s.title}</p>
                  <p className="font-body text-body-md text-[#6c6f66]">{s.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right — while you wait */}
        <section className="neu-raised col-span-6 flex flex-col gap-3 overflow-hidden rounded-2xl bg-[#EAECE5] p-4">
          <WhileYouWaitCarousel
            items={waitItems}
            imageSrc={imageSrc}
            money={money}
            heading={settings.mpesaHeading || "While you wait"}
            subtext="Browse our products"
            activeRingClass="ring-2 ring-[#154212]"
            cardClass="neu-raised-sm rounded-xl bg-[#EAECE5]"
          />
        </section>
      </div>
    </main>
  );
}
