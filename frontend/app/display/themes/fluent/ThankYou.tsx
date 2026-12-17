"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BannerStrip } from "../../components/BannerStrip";
import { TickerStrip } from "../../components/TickerStrip";
import { savingsTotal, tillLabel, unitCount } from "../shared";
import type { DisplayProps } from "../types";

/**
 * Fluent Thank You — reference: customer_display_fluent_thank_you_sale_complete.
 *
 * 4/8 split:
 * - Left 4: Mica navigation rail with vertical 3-metric summary
 * - Right 8: Confirmation hero + Horizontal Digital Receipt card with QR code
 */
export function ThankYou({ state, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const saved = savingsTotal(state);
  const units = unitCount(state);

  const headline = settings.thankYouMessage || "Thank you for shopping with us";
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
    <main className="min-h-dvh bg-light-surface text-light-on-surface antialiased flex flex-col gap-gutter-md p-gutter-lg max-w-screen-2xl mx-auto">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="top-ticker-wrap overflow-hidden rounded bg-light-surface-container-lowest border border-light-outline-variant py-gutter-sm px-gutter-md shadow-sm"
        itemClass="text-light-on-surface"
        itemVariantClass="text-light-on-surface-variant"
      />

      {banner && <BannerStrip banner={banner} className="bg-light-primary-container/90 text-light-on-primary-container rounded border border-light-primary shadow-sm" />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg flex-1 items-stretch">
        {/* Left 4: Mica Navigation Rail + Vertical Metrics */}
        <aside className="lg:col-span-4 bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-lg flex flex-col justify-between gap-gutter-lg shadow-sm">
          <div className="flex flex-col gap-gutter-lg">
            <header className="flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <div className="w-11 h-11 rounded bg-light-primary flex items-center justify-center shadow-sm shrink-0" aria-hidden="true">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect x="3" y="3" width="8" height="8" rx="1.5" fill="var(--color-light-on-primary)" />
                    <rect x="13" y="3" width="8" height="8" rx="4" fill="var(--color-light-secondary)" />
                    <rect x="3" y="13" width="18" height="8" rx="1.5" fill="var(--color-light-on-primary-container)" />
                  </svg>
                </div>
                <div>
                  <h1 className="font-headline text-headline-md text-light-on-surface">{shopName}</h1>
                  <p className="font-body text-body-md text-light-on-surface-variant">{tillLabel(settings.tillNumber).replace("·", "").trim()} · Sale Complete</p>
                </div>
              </div>
              <span className="inline-block w-3 h-3 rounded-full bg-success shrink-0" role="status" aria-label="Sale complete" />
            </header>

            {banner && (
              <div role="region" aria-label="Live promotional banner" className="p-gutter-md bg-light-primary-container text-light-on-primary-container rounded border border-light-primary shadow-sm flex items-center justify-between gap-gutter-sm">
                <div>
                  <h2 className="font-title text-title-md text-light-on-primary">{banner.title}</h2>
                  {banner.subtitle && <p className="font-body text-body-md text-light-on-primary-container">{banner.subtitle}</p>}
                </div>
                <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-light-primary text-light-on-primary rounded-full">LIVE</span>
              </div>
            )}

            {/* Vertical 3-Metric Summary */}
            <div className="flex flex-col gap-gutter-md" aria-label="Sale totals">
              <div className="p-gutter-lg bg-light-surface-container-lowest border border-light-outline-variant rounded flex items-center justify-between gap-gutter-md shadow-sm">
                <span className="font-label text-label-sm text-light-on-surface-variant uppercase">Amount Paid</span>
                <span className="font-mono text-mono-lg text-light-primary tabular-nums">{money(state.total)}</span>
              </div>
              <div className="p-gutter-lg bg-success-container border border-light-outline-variant rounded flex items-center justify-between gap-gutter-md shadow-sm">
                <span className="font-label text-label-sm text-on-success-container uppercase">Total Saved</span>
                <span className="font-mono text-mono-lg text-on-success-container tabular-nums">{money(saved)}</span>
              </div>
              <div className="p-gutter-lg bg-light-surface-container-lowest border border-light-outline-variant rounded flex items-center justify-between gap-gutter-md shadow-sm">
                <span className="font-label text-label-sm text-light-on-surface-variant uppercase">Items Purchased</span>
                <span className="font-mono text-mono-lg text-light-on-surface tabular-nums">{units} units</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Right 8: Confirmation Hero + Horizontal Digital Receipt */}
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          <section className="flex-1 flex flex-col" aria-label="Sale confirmation">
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col justify-between gap-gutter-lg flex-1 shadow-md">
              <div className="flex items-center justify-between gap-gutter-md">
                <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-success-container text-on-success-container rounded-full" role="status">
                  <span className="material-symbols-outlined text-on-success-container" aria-hidden="true">check_circle</span>
                  <span className="font-label text-label-lg">Payment Confirmed</span>
                </span>
                {state.receiptNo && (
                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    RECEIPT #{state.receiptNo}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-gutter-md">
                <h3 className="font-display text-display-lg text-light-on-surface text-balance">{headline}</h3>
                <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">{body}</p>
              </div>

              <div className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-md text-light-on-surface-variant">
                <span className="font-body text-body-md">Paid via Contactless · Instant Confirmation</span>
                <span className="font-label text-label-sm uppercase text-light-primary">See you soon</span>
              </div>
            </article>
          </section>

          {showQr && (
            <section aria-label="Digital receipt QR code">
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl grid grid-cols-1 md:grid-cols-12 gap-gutter-xl items-center shadow-md">
                <div className="md:col-span-5 flex justify-center">
                  <div className="p-gutter-md bg-light-surface-bright border border-light-outline-variant rounded shadow-sm">
                    {qr ? (
                      <img src={qr} width={180} height={180} alt={`QR code for receipt${state.receiptNo ? ` ${state.receiptNo}` : ""}`} />
                    ) : (
                      <span className="material-symbols-outlined text-[80px] text-light-on-surface-variant" aria-hidden="true">
                        receipt_long
                      </span>
                    )}
                  </div>
                </div>

                <div className="md:col-span-7 flex flex-col gap-gutter-md">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="material-symbols-outlined text-light-primary" aria-hidden="true">qr_code_scanner</span>
                    <h3 className="font-headline text-headline-md text-light-on-surface">Digital Receipt</h3>
                  </div>
                  <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
                    Point your phone camera here to save your itemized receipt or request a copy on WhatsApp. No paper required.
                  </p>
                  <div className="p-gutter-md bg-light-surface-container-low border border-light-outline-variant rounded-sm flex items-center justify-between gap-gutter-md">
                    <span className="font-label text-label-sm text-light-on-surface-variant">WhatsApp Receipts</span>
                    <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">{settings.whatsapp || "+1 (555) 234-8910"}</span>
                  </div>
                </div>
              </article>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}