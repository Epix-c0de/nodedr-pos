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
 * Christmas M-Pesa — reference: customer_display_christmas_m_pesa_waiting.
 *
 * 5/7 split:
 * - Left 5: Pine sidebar with phone pulse, countdown ring (gold), steps
 * - Right 7: Ivory "While you wait" gallery with featured card + 4 thumbnails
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
      className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm transition-all duration-300 ${
        active ? "bg-light-tertiary-container text-light-on-tertiary-container" : "text-light-on-primary"
      }`}
    >
      {label}
    </button>
  );

  return (
    <main className="min-h-dvh bg-light-surface text-light-on-surface antialiased">
      {/* Snowfall animation is in display.css (.snowflake, .snowflake-delay) */}

      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch h-dvh">
        {/* Left 5: Forest Pine M-Pesa Command */}
        <aside className="lg:col-span-5 bg-light-primary text-light-on-primary p-gutter-xl flex flex-col justify-between gap-gutter-lg" aria-label="M-Pesa payment status">
          <header className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div>
              <span className="font-label text-label-sm uppercase tracking-widest text-light-tertiary-container block">{shopName}</span>
              <h1 className="font-headline text-headline-md text-light-on-primary">M-Pesa Checkout</h1>
            </div>
            <div className="flex items-center gap-gutter-xs p-gutter-xs bg-light-on-primary/10 rounded-full" role="status" aria-label={`M-Pesa ${mode}`}>
              {pill("Waiting", mode === "waiting")}
              {pill("Paid", mode === "paid")}
              {pill("Failed", mode === "failed")}
            </div>
          </header>

          {mode === "waiting" && (
            <div className="flex flex-col gap-gutter-lg my-auto">
              <div className="flex items-center justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-md">
                  <div className="w-16 h-16 rounded-full bg-light-secondary text-light-on-secondary flex items-center justify-center shrink-0 phone-pulse">
                    <span className="material-symbols-outlined" aria-hidden="true">smartphone</span>
                  </div>
                  <div>
                    <span className="font-label text-label-sm uppercase text-light-tertiary-container block">Prompt Sent</span>
                    <h2 className="font-headline text-headline-lg text-light-on-primary">Check{phone ? ` ${phone}` : ""}</h2>
                    <span className="font-mono text-mono-lg text-light-tertiary-container tabular-nums">{amount}</span>
                  </div>
                </div>

                <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                  <CountdownRing seconds={TTL} size={80} strokeColor="var(--color-light-tertiary-container)" trackColor="rgba(255,255,255,0.2)" />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                {STEPS.map((s, i) => {
                  const active = i === step;
                  return (
                    <div
                      key={s.title}
                      className={`xmas-step p-gutter-md rounded-lg flex items-center gap-gutter-md ${
                        active ? "bg-light-on-primary/15" : "bg-light-on-primary/5"
                      }`}
                    >
                      <span className={`w-8 h-8 rounded-full font-mono text-label-sm flex items-center justify-center ${
                        active ? "bg-light-tertiary-container text-light-on-tertiary-container" : "bg-light-on-primary/20"
                      }`}>
                        {i + 1}
                      </span>
                      <div>
                        <p className="font-title text-title-md">{s.title}</p>
                        <p className="font-body text-body-md text-light-on-primary/80">{i === 1 ? `Confirm ${amount} on M-Pesa` : s.body}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {mode === "paid" && (
            <div className="flex flex-col gap-gutter-lg my-auto p-gutter-xl bg-light-surface-container-lowest text-light-on-surface rounded-lg">
              <div className="flex items-center gap-gutter-md">
                <div className="w-14 h-14 rounded-full bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined" aria-hidden="true">check_circle</span>
                </div>
                <div>
                  <span className="font-label text-label-sm uppercase text-on-success-container">M-Pesa Confirmed</span>
                  <h2 className="font-headline text-headline-lg">Payment received · {amount}</h2>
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
            <div className="flex flex-col gap-gutter-lg my-auto p-gutter-xl bg-light-surface-container-lowest text-light-on-surface rounded-lg">
              <div className="flex items-center gap-gutter-md">
                <div className="w-14 h-14 rounded-full bg-light-error-container text-light-on-error-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined" aria-hidden="true">error</span>
                </div>
                <div>
                  <span className="font-label text-label-sm uppercase text-light-on-error-container">Payment Not Completed</span>
                  <h2 className="font-headline text-headline-lg">Request timed out or cancelled</h2>
                </div>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">Please ask the cashier to resend the M-Pesa prompt or try another method.</p>
            </div>
          )}

          <p className="font-body text-body-md text-light-on-primary/75">
            Phone number masked for privacy · {tillLabel(settings.tillNumber).replace("·", "").trim()}
          </p>
        </aside>

        {/* Right 7: Warm Ivory "While you wait" Gallery */}
        <div className="lg:col-span-7 p-gutter-xl flex flex-col justify-between gap-gutter-lg bg-light-surface" aria-label="While you wait product carousel">
          <div className="flex items-center justify-between gap-gutter-md">
            <div>
              <h3 className="font-headline text-headline-lg text-light-primary">{settings.mpesaHeading || "While you wait"}</h3>
              <span className="font-body text-body-md text-light-on-surface-variant">Tap any holiday gift to browse</span>
            </div>
            <div className="flex items-center gap-gutter-xs">
              <button type="button" aria-label="Previous item" onClick={() => go(index - 1)} className="w-10 h-10 rounded-full bg-light-surface-container-lowest xmas-card flex items-center justify-center">
                <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
              </button>
              <button type="button" aria-label="Next item" onClick={() => go(index + 1)} className="w-10 h-10 rounded-full bg-light-surface-container-lowest xmas-card flex items-center justify-center">
                <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-gutter-lg flex-1">
            {grid.map((p, k) => {
              const globalIdx = start + k;
              const active = globalIdx === index;
              const isFeatured = globalIdx === 0;
              return (
                <button
                  key={`${p.name}-${globalIdx}`}
                  type="button"
                  onClick={() => go(globalIdx)}
                  className={`xmas-card text-left rounded-lg flex items-center gap-gutter-lg ${
                    isFeatured
                      ? "col-span-2 bg-light-surface-container-lowest ring-2 ring-light-primary p-gutter-lg"
                      : "bg-light-surface-container-lowest p-gutter-md flex flex-col justify-between gap-gutter-sm"
                  }`}
                >
                  {isFeatured ? (
                    <>
                      <Photo
                        src={imageSrc(p.image)}
                        name={p.name}
                        className="w-28 h-28 shrink-0 object-cover rounded"
                        fallbackClassName="w-28 h-28 shrink-0 rounded bg-light-surface-container text-light-on-surface-variant font-title text-title-md"
                      />
                      <div className="flex-1">
                        <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-light-secondary text-light-on-secondary rounded-full uppercase">Holiday -15%</span>
                        <span className="font-headline text-headline-md block mt-gutter-xs">{p.name}</span>
                        <span className="font-mono text-mono-lg text-light-primary tabular-nums">{money(p.price)}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <Photo
                        src={imageSrc(p.image)}
                        name={p.name}
                        className="w-full h-24 object-cover rounded"
                        fallbackClassName="w-full h-24 rounded bg-light-surface-container text-light-on-surface-variant font-title text-title-md"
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
        </div>
      </div>
    </main>
  );
}