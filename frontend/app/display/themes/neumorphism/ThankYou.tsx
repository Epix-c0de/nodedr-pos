"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BannerStrip } from "../../components/BannerStrip";
import { TickerStrip } from "../../components/TickerStrip";
import { savingsTotal, tillLabel, unitCount } from "../shared";
import type { DisplayProps } from "../types";

/**
 * Neumorphism Thank You — reference: customer_display_neumorphism_thank_you_sale_complete.
 *
 * Stacked vertical tactile receipt card:
 * - Top: Payment confirmed badge + thank you message
 * - Middle: 3-column inset metric wells (Amount Paid, Total Saved, Items)
 * - Bottom: Horizontal strip with neu-raised-sm QR well + WhatsApp footer
 */
export function ThankYou({ state, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const saved = savingsTotal(state);
  const units = unitCount(state);

  const headline = settings.thankYouMessage || "Thank you for shopping with us";
  const body = `Your order is packed and ready. We appreciate your visit to ${shopName || "our store"}.`;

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
    <main className="min-h-dvh bg-light-surface text-light-on-surface antialiased flex flex-col gap-gutter-lg p-gutter-lg max-w-screen-2xl mx-auto">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="top-ticker-wrap overflow-hidden rounded-full bg-light-primary-container text-light-on-primary-container py-gutter-sm px-gutter-md neu-raised-sm"
        itemClass="text-light-on-primary"
        itemVariantClass="text-light-on-primary-container"
      />

      <header className="flex items-center justify-between gap-gutter-md px-gutter-xs">
        <div className="flex items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-md bg-light-surface neu-raised-sm flex items-center justify-center" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="3" y="3" width="8" height="8" rx="2" fill="var(--color-light-primary)" />
              <rect x="13" y="3" width="8" height="8" rx="4" fill="var(--color-light-secondary)" />
              <rect x="3" y="13" width="18" height="8" rx="2" fill="var(--color-light-primary-container)" />
            </svg>
          </div>
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">{shopName}</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">Neighborhood Pantry &amp; Goods</p>
          </div>
        </div>

        <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm bg-light-surface neu-inset rounded-full">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-success" role="status" aria-label="Sale complete" />
          <span className="font-label text-label-sm text-light-on-surface-variant">{tillLabel(settings.tillNumber).replace("·", "").trim()}Sale Complete</span>
        </div>
      </header>

      <section className="flex-1 flex flex-col items-center justify-center" aria-label="Sale confirmation and digital receipt">
        <article className="w-full max-w-4xl bg-light-surface neu-raised rounded-xl p-gutter-xl flex flex-col gap-gutter-xl">
          <div className="flex flex-col items-center text-center gap-gutter-md">
            <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-success-container text-on-success-container rounded-full" role="status">
              <span className="material-symbols-outlined text-on-success-container" aria-hidden="true">check_circle</span>
              {state.receiptNo && (
                <>
                  <span className="font-label text-label-lg">Payment Confirmed · Receipt #{state.receiptNo}</span>
                </>
              )}
            </span>

            <h3 className="font-display text-display-lg text-light-on-surface text-balance">{headline}</h3>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">{body}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <div className="p-gutter-lg rounded-lg bg-light-surface neu-inset flex flex-col items-center gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase">Amount Paid</span>
              <span className="font-mono text-mono-lg text-light-primary tabular-nums">{money(state.total)}</span>
            </div>

            <div className="p-gutter-lg rounded-lg bg-success-container flex flex-col items-center gap-gutter-xs">
              <span className="font-label text-label-sm text-on-success-container uppercase">Total Saved</span>
              <span className="font-mono text-mono-lg text-on-success-container tabular-nums">{money(saved)}</span>
            </div>

            <div className="p-gutter-lg rounded-lg bg-light-surface neu-inset flex flex-col items-center gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase">Items Purchased</span>
              <span className="font-mono text-mono-lg text-light-on-surface tabular-nums">{units} units</span>
            </div>
          </div>

          {showQr && (
            <div className="p-gutter-lg rounded-lg bg-light-surface neu-inset flex flex-col sm:flex-row items-center justify-between gap-gutter-lg">
              <div className="flex items-center gap-gutter-lg">
                <div className="p-gutter-sm bg-light-surface-bright rounded-md neu-raised-sm shrink-0">
                  {qr ? (
                    <img src={qr} width={112} height={112} alt={`QR code for receipt${state.receiptNo ? ` ${state.receiptNo}` : ""}`} />
                  ) : (
                    <span className="material-symbols-outlined text-[60px] text-light-on-surface-variant" aria-hidden="true">
                      receipt_long
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <h4 className="font-headline text-headline-md text-light-on-surface">Scan for Digital Receipt</h4>
                  <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">Point your phone camera to save your itemized receipt — no paper required.</p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="font-label text-label-sm text-light-on-surface-variant block uppercase">WhatsApp Receipts</span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">{settings.whatsapp || "+1 (555) 234-8910"}</span>
              </div>
            </div>
          )}
        </article>
      </section>
    </main>
  );
}