"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BannerStrip } from "../../components/BannerStrip";
import { TickerStrip } from "../../components/TickerStrip";
import { savingsTotal, tillLabel, unitCount } from "../shared";
import type { DisplayProps } from "../types";

/**
 * Neubrutalism Thank You — reference: customer_display_neubrutalism_thank_you_sale_complete.
 *
 * 7/5 split poster:
 * - Left 7: Payment confirmed, thank you message, 3-metric grid
 * - Right 5: Digital receipt QR card with WhatsApp footer
 */
export function ThankYou({ state, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const saved = savingsTotal(state);
  const units = unitCount(state);

  const headline = (settings.thankYouMessage || "Thank you for shopping with us").toUpperCase();
  const body = `Your order is packed and ready. We appreciate your visit to ${shopName || "our store"} and hope you enjoy your purchase.`;

  const whatsappDigits = (settings.whatsapp || "").replace(/\D/g, "");
  const qrValue = state.receiptUrl || (whatsappDigits ? `https://wa.me/${whatsappDigits}` : null);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (!qrValue) {
      setQr(null);
      return;
    }
    QRCode.toDataURL(qrValue, { margin: 1, width: 240, errorCorrectionLevel: "M" })
      .then((d) => alive && setQr(d))
      .catch(() => alive && setQr(null));
    return () => { alive = false; };
  }, [qrValue]);

  const showQr = settings.receiptQr;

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
            <p className="font-body text-body-md text-light-on-surface-variant">Neighborhood Pantry &amp; Goods</p>
          </div>
        </div>

        <div className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest rounded nb-box-sm flex items-center gap-gutter-sm">
          <span className="inline-block w-3 h-3 rounded-full bg-success border border-light-outline" role="status" aria-label="Sale complete" />
          <span className="font-label text-label-sm uppercase">{tillLabel(settings.tillNumber).replace("·", "").trim()}Sale Complete</span>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg flex-1 items-stretch">
        {/* Left 7: Sale confirmation */}
        <section className="lg:col-span-7 flex flex-col" aria-label="Sale confirmation">
          <article className="bg-light-surface-container-lowest rounded nb-box p-gutter-xl flex flex-col justify-between gap-gutter-xl flex-1">
            <div className="flex flex-col gap-gutter-lg">
              <div className="flex items-center justify-between gap-gutter-md">
                <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-success-container text-on-success-container border-2 border-light-outline rounded-full" role="status">
                  <span className="material-symbols-outlined" aria-hidden="true">check_circle</span>
                  <span className="font-label text-label-lg uppercase">Payment Confirmed</span>
                </span>
                {state.receiptNo && (
                  <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">RECEIPT #{state.receiptNo}</span>
                )}
              </div>

              <div className="flex flex-col gap-gutter-md">
                <h2 className="font-display text-display-lg text-light-on-surface text-balance uppercase">{headline}</h2>
                <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">{body}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              <div className="p-gutter-md bg-light-primary text-light-on-primary rounded nb-box-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase">Amount Paid</span>
                <span className="font-mono text-mono-lg tabular-nums">{money(state.total)}</span>
              </div>
              <div className="p-gutter-md bg-light-secondary-container text-light-on-secondary-container rounded nb-box-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase">Total Saved</span>
                <span className="font-mono text-mono-lg tabular-nums">{money(saved)}</span>
              </div>
              <div className="p-gutter-md bg-light-surface-container-low text-light-on-surface rounded nb-box-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase">Items Purchased</span>
                <span className="font-mono text-mono-lg tabular-nums">{units} units</span>
              </div>
            </div>
          </article>
        </section>

        {/* Right 5: Digital Receipt QR */}
        {showQr && (
          <section className="lg:col-span-5 flex flex-col" aria-label="Digital receipt QR code">
            <article className="bg-light-surface-container-lowest rounded nb-box overflow-hidden flex flex-col flex-1 justify-between">
              <header className="px-gutter-lg py-gutter-md bg-light-secondary-container text-light-on-secondary-container border-b-2 border-light-outline flex items-center justify-between gap-gutter-md">
                <div>
                  <h3 className="font-headline text-headline-md uppercase">Digital Receipt</h3>
                  <p className="font-body text-body-md">Optional · No paper required</p>
                </div>
                <span className="material-symbols-outlined" aria-hidden="true">qr_code_scanner</span>
              </header>

              <div className="p-gutter-xl flex flex-col items-center justify-center gap-gutter-lg flex-1 text-center">
                <div className="p-gutter-md bg-light-surface-bright rounded nb-box-sm">
                  {qr ? (
                    <img src={qr} width={200} height={200} alt={`QR code for receipt${state.receiptNo ? ` ${state.receiptNo}` : ""}`} />
                  ) : (
                    <span className="material-symbols-outlined text-[80px] text-light-on-surface-variant" aria-hidden="true">
                      receipt_long
                    </span>
                  )}
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
                  Point your phone camera here to save your itemized receipt or request a copy on WhatsApp.
                </p>
              </div>

              <footer className="px-gutter-lg py-gutter-md bg-light-surface-container border-t-2 border-light-outline flex items-center justify-between gap-gutter-md">
                <span className="font-label text-label-sm uppercase">WhatsApp Receipts</span>
                <span className="font-mono text-mono-sm tabular-nums">{settings.whatsapp || "+1 (555) 234-8910"}</span>
              </footer>
            </article>
          </section>
        )}
      </div>
    </main>
  );
}