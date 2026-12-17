"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BannerStrip } from "../../components/BannerStrip";
import { DisplayHeader } from "../../components/DisplayHeader";
import { TickerStrip } from "../../components/TickerStrip";
import { savingsTotal, tillLabel, unitCount } from "../shared";
import type { DisplayProps } from "../types";

/**
 * Christmas Thank You — reference: customer_display_christmas_thank_you_sale_complete.
 *
 * Centered luxury gift-tag split card (5/7):
 * - Left 5: Pine background with snowflake, "Happy Holidays!" greeting
 * - Right 7: Ivory surface with payment confirmed, amount, savings, QR code
 */
export function ThankYou({ state, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const saved = savingsTotal(state);
  const units = unitCount(state);

  const whatsappDigits = (settings.whatsapp || "").replace(/\D/g, "");
  const qrValue = state.receiptUrl || (whatsappDigits ? `https://wa.me/${whatsappDigits}` : null);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (!qrValue) {
      setQr(null);
      return;
    }
    QRCode.toDataURL(qrValue, { margin: 1, width: 180, errorCorrectionLevel: "M" })
      .then((d) => alive && setQr(d))
      .catch(() => alive && setQr(null));
    return () => { alive = false; };
  }, [qrValue]);

  const showQr = settings.receiptQr;

  return (
    <main className="min-h-dvh bg-light-surface text-light-on-surface antialiased flex items-center justify-center p-gutter-xl">
      {/* Snowfall animation is in display.css (.snowflake) */}

      {banner && (
        <BannerStrip
          banner={banner}
          className="absolute top-4 left-1/2 -translate-x-1/2 w-full max-w-5xl z-10"
        />
      )}

      <article className="w-full max-w-5xl rounded-lg overflow-hidden xmas-card grid grid-cols-1 lg:grid-cols-12 xmas-reveal">
        {/* Left 5: Pine Holiday Greeting */}
        <section className="lg:col-span-5 bg-light-primary text-light-on-primary p-gutter-xl flex flex-col justify-between gap-gutter-xl" aria-label="Holiday greeting">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm uppercase tracking-widest text-light-tertiary-container">{shopName}</span>
            <svg className="snowflake" width="22" height="22" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M10 2V18M2 10H18M4.5 4.5L15.5 15.5M15.5 4.5L4.5 15.5" stroke="#FEF3C7" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>

          <div className="flex flex-col gap-gutter-md my-auto">
            <div className="w-14 h-14 rounded-full bg-light-tertiary-container text-light-on-tertiary-container flex items-center justify-center">
              <span className="material-symbols-outlined" aria-hidden="true">park</span>
            </div>
            <h1 className="font-display text-display-md text-light-on-primary text-balance">Happy Holidays!</h1>
            <p className="font-body text-body-lg text-light-on-primary/85">
              Thank you for celebrating the season with our neighborhood market. Your order is packed at the gift counter.
            </p>
          </div>

          <div className="pt-gutter-md border-t border-light-on-primary/20 flex justify-between items-baseline">
            {state.receiptNo && (
              <span className="font-label text-label-sm uppercase text-light-tertiary-container">Receipt #{state.receiptNo}</span>
            )}
            <span className="font-mono text-mono-md tabular-nums">{units} units</span>
          </div>
        </section>

        {/* Right 7: Ivory Payment & Digital Receipt */}
        <section className="lg:col-span-7 bg-light-surface-container-lowest p-gutter-xl flex flex-col justify-between gap-gutter-xl" aria-label="Payment and digital receipt">
          <div className="flex items-center justify-between gap-gutter-md">
            <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-success-container text-on-success-container rounded-full">
              <span className="material-symbols-outlined" aria-hidden="true">check_circle</span>
              <span>Payment Confirmed</span>
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant">
              {tillLabel(settings.tillNumber).replace("·", "").trim()}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-md">
            <div>
              <span className="font-label text-label-sm uppercase text-light-on-surface-variant block">Amount Paid</span>
              <span className="font-mono text-display-lg text-light-primary tabular-nums">{money(state.total)}</span>
            </div>
            <div className="p-gutter-md bg-success-container text-on-success-container rounded-lg flex items-center justify-between">
              <span className="font-label text-label-sm uppercase">Holiday Savings Applied</span>
              <span className="font-mono text-mono-lg tabular-nums">{money(saved)}</span>
            </div>
          </div>

          {showQr && (
            <div className="pt-gutter-lg border-t border-light-outline-variant/40 flex items-center justify-between gap-gutter-lg">
              <div>
                <h2 className="font-headline text-headline-md text-light-primary">Digital Receipt</h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Scan or WhatsApp {settings.whatsapp || "+1 (555) 234-8910"}
                </p>
              </div>
              <div className="p-gutter-sm bg-light-surface-bright rounded-lg shadow-sm shrink-0">
                {qr ? (
                  <img src={qr} width={112} height={112} alt={`QR code for receipt${state.receiptNo ? ` ${state.receiptNo}` : ""}`} />
                ) : (
                  <span className="material-symbols-outlined text-[60px] text-light-on-surface-variant" aria-hidden="true">
                    receipt_long
                  </span>
                )}
              </div>
            </div>
          )}
        </section>
      </article>
    </main>
  );
}