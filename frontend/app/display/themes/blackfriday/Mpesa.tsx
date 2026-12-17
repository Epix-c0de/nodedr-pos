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
 * Black Friday M-Pesa — reference: customer_display_black_friday_m_pesa_waiting.
 *
 * 50/50 split (6/6 cols):
 * - Left 6: M-Pesa payment command with phone pulse, gold countdown ring, vertical steps
 * - Right 6: "While you wait" vertical gallery with featured card + 4 thumbnails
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
    <main className="min-h-dvh bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface antialiased">
      {/* Slim full-bleed crimson ticker */}
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="overflow-hidden bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container py-gutter-xs px-gutter-md shrink-0"
        itemClass="text-light-on-primary-container dark:text-dark-on-primary-container"
        itemVariantClass="text-light-on-primary-container dark:text-dark-on-primary-container"
      />

      {/* 50/50 split */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left 6: M-Pesa Payment Command */}
        <section className="lg:col-span-6 p-gutter-xl flex flex-col justify-between gap-gutter-lg bg-light-surface dark:bg-dark-surface" aria-label="M-Pesa payment status">
          <header className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <div className="w-9 h-9 rounded bg-light-primary-container dark:bg-dark-primary-container flex items-center justify-center shrink-0" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 22 22" fill="none">
                  <polygon points="12,2 4,12 11,12 10,20 18,10 11,10" fill="#FFFFFF" />
                </svg>
              </div>
              <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">M-Pesa Express</h1>
            </div>
            <div className="flex items-center gap-gutter-xs p-gutter-xs bg-light-surface-container dark:bg-dark-surface-container rounded-full" role="status" aria-label={`M-Pesa ${mode}`}>
              {pill("Waiting", mode === "waiting")}
              {pill("Paid", mode === "paid")}
              {pill("Failed", mode === "failed")}
            </div>
          </header>

          {mode === "waiting" && (
            <div className="flex flex-col gap-gutter-xl my-auto">
              <div className="flex items-center justify-between gap-gutter-lg">
                <div className="flex items-center gap-gutter-md">
                  <div className="w-16 h-16 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0 phone-pulse">
                    <span className="material-symbols-outlined" aria-hidden="true">smartphone</span>
                  </div>
                  <div>
                    <span className="font-label text-label-sm uppercase text-light-secondary dark:text-dark-secondary block">M-Pesa Prompt Sent</span>
                    <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">Check your phone{phone ? ` ${phone}` : ""}</h2>
                    <span className="font-mono text-mono-lg text-light-secondary dark:text-dark-secondary tabular-nums">{amount}</span>
                  </div>
                </div>

                <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                  <CountdownRing seconds={TTL} size={80} strokeColor="var(--color-light-secondary)" trackColor="#353438" />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                {STEPS.map((s, i) => {
                  const active = i === step;
                  return (
                    <div
                      key={s.title}
                      className={`bf-step p-gutter-md rounded flex items-center gap-gutter-md ${
                        active
                          ? "border-l-4 border-light-primary-container dark:border-dark-primary-container bg-light-surface-container dark:bg-dark-surface-container"
                          : i === 0
                          ? "bg-light-surface-container-low dark:bg-dark-surface-container-low"
                          : "bg-light-surface-container-low dark:bg-dark-surface-container-low"
                      }`}
                    >
                      <span className={`w-8 h-8 rounded-full font-mono text-label-sm flex items-center justify-center ${
                        active
                          ? "bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container"
                          : "bg-light-surface-container-highest dark:bg-dark-surface-container-highest"
                      }`}>
                        {i + 1}
                      </span>
                      <div>
                        <p className="font-title text-title-md">{s.title}</p>
                        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {i === 1 ? `Confirm ${amount} on M-Pesa` : s.body}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {mode === "paid" && (
            <div className="flex flex-col gap-gutter-lg my-auto p-gutter-xl bg-light-surface-container dark:bg-dark-surface-container rounded border-l-4 border-on-success-container">
              <div className="flex items-center gap-gutter-md">
                <div className="w-14 h-14 rounded-full bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined" aria-hidden="true">check_circle</span>
                </div>
                <div>
                  <span className="font-label text-label-sm uppercase text-on-success-container">M-Pesa Confirmed</span>
                  <h2 className="font-display text-display-md">Payment received · {amount}</h2>
                </div>
              </div>
              {state.mpesaCode && (
                <div className="p-gutter-md bg-success-container text-on-success-container rounded flex items-center justify-between">
                  <span className="font-label text-label-sm uppercase">M-Pesa Code</span>
                  <span className="font-mono text-mono-lg tabular-nums">{state.mpesaCode}</span>
                </div>
              )}
            </div>
          )}

          {mode === "failed" && (
            <div className="flex flex-col gap-gutter-lg my-auto p-gutter-xl bg-light-surface-container dark:bg-dark-surface-container rounded border-l-4 border-light-error dark:border-dark-error">
              <div className="flex items-center gap-gutter-md">
                <div className="w-14 h-14 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined" aria-hidden="true">error</span>
                </div>
                <div>
                  <span className="font-label text-label-sm uppercase text-light-error dark:text-dark-error">Payment Not Completed</span>
                  <h2 className="font-display text-display-md">Request timed out or was cancelled</h2>
                </div>
              </div>
              <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">Please ask the cashier to resend the M-Pesa prompt or try another method.</p>
            </div>
          )}

          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Phone number masked for your privacy · {shopName}</p>
        </section>

        {/* Right 6: "While you wait" Vertical Gallery */}
        <aside className="lg:col-span-6 bg-light-surface-container-low dark:bg-dark-surface-container-low border-l border-light-outline-variant/40 dark:border-dark-outline-variant/40 p-gutter-xl flex flex-col justify-between gap-gutter-lg" aria-label="While you wait product carousel">
          <div className="flex items-center justify-between gap-gutter-md">
            <div>
              <h3 className="font-headline text-headline-md">{settings.mpesaHeading || "While you wait"}</h3>
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Tap any item to preview</span>
            </div>
            <div className="flex items-center gap-gutter-xs">
              <button type="button" aria-label="Previous item" onClick={() => go(index - 1)} className="w-9 h-9 rounded bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center">
                <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
              </button>
              <button type="button" aria-label="Next item" onClick={() => go(index + 1)} className="w-9 h-9 rounded bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center">
                <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md flex-1">
            {grid.map((p, k) => {
              const globalIdx = start + k;
              const active = globalIdx === index;
              const isFeatured = globalIdx === 0;
              return (
                <button
                  key={`${p.name}-${globalIdx}`}
                  type="button"
                  onClick={() => go(globalIdx)}
                  className={`text-left rounded p-gutter-md transition-all duration-300 ${
                    isFeatured
                      ? "col-span-2 bg-light-surface-container dark:bg-dark-surface-container border-l-4 border-light-primary-container dark:border-dark-primary-container flex items-center gap-gutter-md"
                      : "bg-light-surface dark:bg-dark-surface flex flex-col justify-between gap-gutter-sm"
                  }`}
                >
                  {isFeatured ? (
                    <>
                      <Photo
                        src={imageSrc(p.image)}
                        name={p.name}
                        className="w-24 h-24 shrink-0 object-cover rounded-sm"
                        fallbackClassName="w-24 h-24 shrink-0 rounded-sm bg-light-surface-container text-light-on-surface-variant font-title text-title-md"
                      />
                      <div className="flex-1">
                        <span className="font-label text-label-sm uppercase text-light-secondary dark:text-dark-secondary block">Flash -15%</span>
                        <span className="font-title text-title-lg block">{p.name}</span>
                        <span className="font-mono text-mono-lg text-light-secondary dark:text-dark-secondary tabular-nums">{money(p.price)}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <Photo
                        src={imageSrc(p.image)}
                        name={p.name}
                        className="w-full h-24 object-cover rounded-sm"
                        fallbackClassName="w-full h-24 rounded-sm bg-light-surface-container text-light-on-surface-variant font-title text-title-md"
                      />
                      <div>
                        <span className="font-title text-title-md block text-balance">{p.name}</span>
                        <span className="font-mono text-mono-md tabular-nums">{money(p.price)}</span>
                      </div>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </main>
  );
}