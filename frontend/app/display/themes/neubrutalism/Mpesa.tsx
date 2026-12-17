"use client";

import { useEffect, useState } from "react";
import { CountdownRing } from "../../components/CountdownRing";
import { Photo } from "../../components/Photo";
import { TickerStrip } from "../../components/TickerStrip";
import { maskPhone, tillLabel } from "../shared";
import { useCarousel } from "../useCarousel";
import type { DisplayProps } from "../types";

const STEP_MS = 2500;
const TTL = 60;

const STEPS = [
  { title: "The pop-up appears", body: "Unlock your phone screen" },
  { title: "Enter your PIN", body: "" }, // filled with live amount
  { title: "Get your SMS receipt", body: "Instant confirmation here" },
];

/**
 * Neubrutalism M-Pesa — reference: customer_display_neubrutalism_m_pesa_waiting.
 *
 * Brutalist: 3px borders, 6px shadows, ink outlines
 * 7/5 grid with vertical 3-step timeline on the right
 */
export function Mpesa({ state, showcase, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const mode: "waiting" | "paid" | "failed" =
    state.mpesa === "paid" || state.mpesa === "failed" ? state.mpesa : "waiting";

  const [step, setStep] = useState(0);
  useEffect(() => {
    if (mode !== "waiting") return;
    const id = setInterval(() => setStep((s) => (s + 1) % STEPS.length), STEP_MS);
    return () => clearInterval(id);
  }, [mode]);

  const items =
    settings.mpesaCarouselMode === "pinned" && settings.mpesaProducts.length > 0
      ? showcase.filter((i) => i.id != null && settings.mpesaProducts.includes(i.id))
      : showcase;
  const { index, start, go } = useCarousel(items.length, 5, 4000);
  const grid = items.slice(start, start + 5);

  const phone = maskPhone(state.mpesaPhone);
  const amount = money(state.total);

  const pill = (label: string, active: boolean) => (
    <button
      type="button"
      className={`px-gutter-md py-gutter-xs rounded font-label text-label-sm uppercase ${
        active ? "bg-light-primary text-light-on-primary" : "text-light-on-surface"
      }`}
    >
      {label}
    </button>
  );

  return (
    <main className="min-h-dvh bg-light-surface text-light-on-surface antialiased flex flex-col gap-gutter-lg p-gutter-lg max-w-screen-2xl mx-auto">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="top-ticker-wrap overflow-hidden rounded bg-light-secondary-container text-light-on-secondary-container nb-box-sm py-gutter-sm px-gutter-md"
        itemClass="text-light-on-secondary-container"
        itemVariantClass="text-light-on-secondary-container"
      />

      <header className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <div className="w-12 h-12 rounded bg-light-primary nb-box-sm flex items-center justify-center" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="9" height="9" fill="var(--color-light-secondary-container)" />
              <rect x="13" y="2" width="9" height="9" fill="var(--color-light-on-primary)" />
              <rect x="2" y="13" width="20" height="9" fill="var(--color-light-on-primary)" />
            </svg>
          </div>
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface uppercase">{shopName}</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">M-Pesa Mobile Checkout</p>
          </div>
        </div>

        <div className="flex items-center gap-gutter-xs p-gutter-xs bg-light-surface-container-lowest rounded nb-box-sm" role="status" aria-label={`M-Pesa ${mode}`}>
          {pill("Waiting", mode === "waiting")}
          {pill("Paid", mode === "paid")}
          {pill("Failed", mode === "failed")}
        </div>
      </header>

      <section className="bg-light-surface-container-lowest rounded nb-box p-gutter-xl flex flex-col gap-gutter-lg" aria-label="M-Pesa payment status">
        {mode === "waiting" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-7 flex items-center gap-gutter-lg">
              <div className="w-20 h-20 rounded bg-light-secondary-container text-light-on-secondary-container nb-box-sm flex items-center justify-center shrink-0 phone-pulse">
                <span className="material-symbols-outlined" aria-hidden="true">smartphone</span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase text-light-primary">M-Pesa Prompt Sent</span>
                <h2 className="font-display text-display-md text-light-on-surface">Check your phone{phone ? ` ${phone}` : ""}</h2>
                <div className="flex items-baseline gap-gutter-md">
                  <span className="font-body text-body-lg text-light-on-surface-variant">Amount to authorize:</span>
                  <span className="font-mono text-mono-lg text-light-primary tabular-nums">{amount}</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex items-center justify-end gap-gutter-lg">
              <div className="flex items-center gap-gutter-md p-gutter-md bg-light-surface-container-low rounded nb-box-sm">
                <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                  <CountdownRing seconds={TTL} size={80} strokeColor="var(--color-light-primary)" trackColor="var(--color-light-surface-variant)" />
                </div>
                <div>
                  <p className="font-title text-title-md text-light-on-surface uppercase">Time remaining</p>
                  <p className="font-body text-body-md text-light-on-surface-variant">Waiting for PIN confirmation</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-gutter-md pt-gutter-md border-t-2 border-light-outline">
              {STEPS.map((s, i) => {
                const active = i === step;
                return (
                  <div
                    key={s.title}
                    className={`p-gutter-md rounded flex items-center gap-gutter-md ${
                      active
                        ? "bg-light-secondary-container text-light-on-secondary-container nb-box-sm"
                        : i === 0
                        ? "bg-light-surface-container-lowest border-2 border-light-outline"
                        : "bg-light-surface-container-lowest border-2 border-light-outline"
                    }`}
                  >
                    <span className={`w-8 h-8 rounded-full font-mono text-label-sm flex items-center justify-center shrink-0 border-2 border-light-outline ${
                      active ? "bg-light-primary text-light-on-primary" : "bg-light-surface-container"
                    }`}>
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-title text-title-md">{s.title}</p>
                      <p className="font-body text-body-md text-light-on-surface-variant">{i === 1 ? `Confirm ${amount} on M-Pesa` : s.body}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {mode === "paid" && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-gutter-lg py-gutter-md">
            <div className="flex items-center gap-gutter-lg">
              <div className="w-16 h-16 rounded-full bg-success-container text-on-success-container nb-box-sm flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined" aria-hidden="true">check_circle</span>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-on-success-container">M-Pesa Confirmed</span>
                <h2 className="font-display text-display-md text-light-on-surface">Payment received · {amount}</h2>
                {phone && <p className="font-body text-body-lg text-light-on-surface-variant">Phone {phone}</p>}
              </div>
            </div>
            {state.mpesaCode && (
              <div className="p-gutter-md bg-success-container text-on-success-container rounded nb-box-sm text-right">
                <span className="font-label text-label-sm uppercase block">M-Pesa Code</span>
                <span className="font-mono text-mono-lg tabular-nums">{state.mpesaCode}</span>
              </div>
            )}
          </div>
        )}

        {mode === "failed" && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-gutter-lg py-gutter-md">
            <div className="flex items-center gap-gutter-lg">
              <div className="w-16 h-16 rounded-full bg-light-error-container text-light-on-error-container nb-box-sm flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined" aria-hidden="true">error</span>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-light-on-error-container">Payment Not Completed</span>
                <h2 className="font-display text-display-md text-light-on-surface">Request timed out or was cancelled</h2>
                <p className="font-body text-body-lg text-light-on-surface-variant">Please ask the cashier to resend the M-Pesa prompt or try another method.</p>
              </div>
            </div>
            <span className="font-mono text-mono-md px-gutter-md py-gutter-sm bg-light-error-container text-light-on-error-container rounded nb-box-sm uppercase">Ask Cashier</span>
          </div>
        )}
      </section>

      {items.length > 0 && (
        <section className="flex flex-col gap-gutter-md flex-1" aria-label="While you wait product carousel">
          <div className="flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <h3 className="font-headline text-headline-md text-light-on-surface uppercase">{settings.mpesaHeading || "While you wait"}</h3>
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase">Tap any item to browse</span>
            </div>
            <div className="flex items-center gap-gutter-xs">
              <button type="button" aria-label="Previous item" onClick={() => go(index - 1)} className="w-10 h-10 rounded bg-light-surface-container-lowest nb-box-sm flex items-center justify-center">
                <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
              </button>
              <button type="button" aria-label="Next item" onClick={() => go(index + 1)} className="w-10 h-10 rounded bg-light-surface-container-lowest nb-box-sm flex items-center justify-center">
                <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-gutter-md items-stretch flex-1">
            {grid.map((p, k) => {
              const globalIdx = start + k;
              const active = globalIdx === index;
              const isFeatured = globalIdx === 0;
              return (
                <button
                  key={`${p.name}-${globalIdx}`}
                  type="button"
                  onClick={() => go(globalIdx)}
                  className={`text-left rounded nb-box-sm p-gutter-md flex flex-col gap-gutter-sm justify-between ${
                    isFeatured
                      ? "bg-light-secondary-container text-light-on-secondary-container"
                      : "bg-light-surface-container-lowest"
                  }`}
                >
                  <div>
                    <Photo
                      src={imageSrc(p.image)}
                      name={p.name}
                      className={`w-full h-24 object-cover rounded border-2 border-light-outline mb-gutter-sm ${isFeatured ? "" : ""}`}
                      fallbackClassName="w-full h-24 rounded border-2 border-light-outline bg-light-surface-container text-light-on-surface-variant font-title text-title-md"
                    />
                    <span className="font-title text-title-md block text-balance">{p.name}</span>
                  </div>
                  <span className="font-mono text-mono-md tabular-nums">{money(p.price)}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}