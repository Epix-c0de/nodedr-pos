"use client";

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
      <main className="grid h-dvh grid-cols-12 overflow-hidden bg-light-surface text-light-on-surface">
        <aside className="col-span-4 flex flex-col items-center justify-center gap-5 bg-[#004C22] p-8 text-white">
          <span className="material-symbols-outlined text-6xl text-white" aria-hidden="true">check_circle</span>
          <p className="font-display text-display-md text-white">M-Pesa Confirmed</p>
          <p className="font-mono text-mono-lg font-bold text-white">{amount}</p>
        </aside>
        <section className="col-span-8 flex items-center justify-center">
          <p className="font-body text-body-lg text-light-on-surface-variant">Payment received — finalise the sale</p>
        </section>
      </main>
    );
  }

  return (
    <main className="grid h-dvh grid-cols-12 overflow-hidden bg-light-surface text-light-on-surface">
      {/* Left 5-col pine sidebar — payment UI */}
      <aside className="col-span-5 flex flex-col gap-5 bg-[#004C22] p-6 text-white">
        <h1 className="font-headline text-headline-md text-white">{shopName}</h1>

        <div className="flex items-center gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#B02D29]">
            <span className="material-symbols-outlined text-3xl text-white" aria-hidden="true">smartphone</span>
          </span>
          <div>
            <p className="font-title text-title-lg font-bold text-white">M-Pesa Payment</p>
            <p className="font-body text-body-md text-white/75">Prompt sent to your phone</p>
          </div>
        </div>

        <div className="flex items-center gap-5 rounded-lg bg-white/10 p-4">
          <CountdownRing seconds={60} strokeColor="#FEF3C7" trackColor="rgba(255,255,255,0.2)" />
          <div>
            <p className="font-label text-label-sm uppercase tracking-widest text-white/70">Amount</p>
            <p className="font-mono text-display-md font-bold text-white">{amount}</p>
            <p className="mt-1 font-body text-body-md text-white/75">Waiting for PIN confirmation</p>
          </div>
        </div>

        {/* Steps on pine — semi-transparent cards */}
        <div className="flex flex-col gap-2" role="list">
          {[
            { icon: "phone_iphone", title: "The pop-up appears", body: "Unlock your phone screen" },
            { icon: "pin", title: "Enter your PIN", body: `Confirm ${amount} on M-Pesa` },
            { icon: "mark_email_read", title: "Get your SMS receipt", body: "Instant confirmation here" },
          ].map((s, i) => (
            <div key={i} role="listitem" className="flex items-center gap-3 rounded-lg bg-white/15 p-3">
              <span className="material-symbols-outlined text-xl text-white" aria-hidden="true">{s.icon}</span>
              <div>
                <p className="font-title text-title-md font-semibold text-white">{s.title}</p>
                <p className="font-body text-body-md text-white/80">{s.body}</p>
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* Right 7-col ivory gallery — while you wait */}
      <section className="col-span-7 flex flex-col justify-center gap-4 p-6">
        <WhileYouWaitCarousel
          items={waitItems}
          imageSrc={imageSrc}
          money={money}
          heading={settings.mpesaHeading || "While you wait"}
          subtext="Tap any holiday gift to browse"
          activeRingClass="ring-2 ring-light-primary"
          cardClass="bg-light-surface-container rounded-lg"
        />
      </section>
    </main>
  );
}
