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
 * New Year M-Pesa — reference: customer_display_new_year_m_pesa_waiting.
 *
 * Dark mesh with nye-glass frosted card:
 * - Centered glass M-Pesa command card (8/4 split)
 * - Gold countdown ring (nye-ring)
 * - nye-glass step cards with ring highlight on active
 * - Bottom "While you wait" glass strip with nye-glass cards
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
      className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-sm transition-all duration-300 ${
        active
          ? "bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container"
          : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
      }`}
    >
      {label}
    </button>
  );

  return (
    <main className="nye-mesh min-h-dvh flex flex-col justify-between gap-gutter-lg p-gutter-xl max-w-screen-2xl mx-auto">
      {/* Centered Floating Pill Header */}
      <header className="nye-glass rounded-full px-gutter-xl py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-md self-center w-full max-w-4xl">
        <div>
          <h1 className="font-headline text-headline-md">{shopName} · M-Pesa</h1>
        </div>
        <div className="flex items-center gap-gutter-xs" role="status" aria-label={`M-Pesa ${mode}`}>
          {pill("Waiting", mode === "waiting")}
          {pill("Paid", mode === "paid")}
          {pill("Failed", mode === "failed")}
        </div>
      </header>

      {/* Centered Glass M-Pesa Command Card */}
      <section className="nye-glass rounded-lg p-gutter-xl max-w-5xl mx-auto w-full flex flex-col gap-gutter-lg" aria-label="M-Pesa payment status">
        {mode === "waiting" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-8 flex items-center gap-gutter-lg">
              <div className="w-20 h-20 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0 phone-pulse">
                <span className="material-symbols-outlined" aria-hidden="true">smartphone</span>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-light-primary dark:text-dark-primary block">M-Pesa Prompt Sent</span>
                <h2 className="font-display text-display-md">Check your phone{phone ? ` ${phone}` : ""}</h2>
                <span className="font-mono text-mono-lg text-light-primary dark:text-dark-primary tabular-nums">{amount}</span>
              </div>
            </div>

            <div className="lg:col-span-4 flex items-center justify-end">
              <div className="relative w-20 h-20 flex items-center justify-center">
                <CountdownRing seconds={TTL} size={80} strokeColor="var(--color-light-primary)" trackColor="rgba(255,255,255,0.16)" />
              </div>
            </div>

            <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-gutter-md pt-gutter-md border-t border-light-outline-variant/30 dark:border-dark-outline-variant/30">
              {STEPS.map((s, i) => {
                const active = i === step;
                return (
                  <div
                    key={s.title}
                    className={`nye-glass rounded-lg p-gutter-md flex items-center gap-gutter-md ${active ? "ring-2 ring-light-primary dark:ring-dark-primary" : ""}`}
                  >
                    <span className={`w-8 h-8 rounded-full font-mono text-label-sm flex items-center justify-center ${
                      active ? "bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container" : "bg-light-surface-container-highest dark:bg-dark-surface-container-highest"
                    }`}>
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-title text-title-md">{s.title}</p>
                      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">{i === 1 ? `Confirm ${amount} on M-Pesa` : s.body}</p>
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
              <div className="w-16 h-16 rounded-full bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined" aria-hidden="true">check_circle</span>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-on-success-container">M-Pesa Confirmed</span>
                <h2 className="font-display text-display-md">Payment received · {amount}</h2>
                {phone && <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">Phone {phone}</p>}
              </div>
            </div>
            {state.mpesaCode && (
              <div className="p-gutter-md bg-success-container text-on-success-container rounded text-right">
                <span className="font-label text-label-sm uppercase block">M-Pesa Code</span>
                <span className="font-mono text-mono-lg tabular-nums">{state.mpesaCode}</span>
              </div>
            )}
          </div>
        )}

        {mode === "failed" && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-gutter-lg py-gutter-md">
            <div className="flex items-center gap-gutter-lg">
              <div className="w-16 h-16 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined" aria-hidden="true">error</span>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-light-error dark:text-dark-error">Payment Not Completed</span>
                <h2 className="font-display text-display-md">Request timed out or was cancelled</h2>
                <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">Please ask the cashier to resend the M-Pesa prompt or try another method.</p>
              </div>
            </div>
            <span className="font-mono text-mono-md px-gutter-md py-gutter-sm bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container rounded">Ask Cashier</span>
          </div>
        )}
      </section>

      {/* Bottom "While you wait" Glass Strip */}
      {items.length > 0 && (
        <section className="max-w-5xl mx-auto w-full flex flex-col gap-gutter-sm" aria-label="While you wait product carousel">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm uppercase text-light-primary dark:text-dark-primary">While you wait · Tap to browse</span>
            <div className="flex items-center gap-gutter-xs">
              <button type="button" aria-label="Previous item" onClick={() => go(index - 1)} className="w-8 h-8 rounded-full nye-glass flex items-center justify-center">
                <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
              </button>
              <button type="button" aria-label="Next item" onClick={() => go(index + 1)} className="w-8 h-8 rounded-full nye-glass flex items-center justify-center">
                <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-gutter-md items-stretch">
            {grid.map((p, k) => {
              const globalIdx = start + k;
              const active = globalIdx === index;
              return (
                <button
                  key={`${p.name}-${globalIdx}`}
                  type="button"
                  onClick={() => go(globalIdx)}
                  className={`nye-glass text-left rounded-lg p-gutter-md flex flex-col gap-gutter-sm justify-between ${active ? "ring-2 ring-light-primary dark:ring-dark-primary" : ""}`}
                >
                  <div>
                    <Photo
                      src={imageSrc(p.image)}
                      name={p.name}
                      className="w-full h-20 object-cover rounded mb-gutter-sm"
                      fallbackClassName="w-full h-20 rounded bg-light-surface-container text-light-on-surface-variant font-title text-title-md"
                    />
                    <span className="font-title text-title-md block text-balance">{p.name}</span>
                  </div>
                  <span className={`font-mono text-mono-md tabular-nums ${active ? "text-light-primary dark:text-dark-primary" : ""}`}>{money(p.price)}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}