"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BannerStrip } from "../../components/BannerStrip";
import { TickerStrip } from "../../components/TickerStrip";
import { savingsTotal, tillLabel, unitCount } from "../shared";
import type { DisplayProps } from "../types";

/**
 * Black Friday Thank You — reference: customer_display_black_friday_thank_you_sale_complete.
 *
 * Centered obsidian monolith with radial glow background:
 * - Header: Payment confirmed badge, shop name, receipt number
 * - Thank you message
 * - 3-column grid: Amount Paid, Black Friday Savings, Digital Receipt QR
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
    QRCode.toDataURL(qrValue, { margin: 1, width: 150, errorCorrectionLevel: "M" })
      .then((d) => alive && setQr(d))
      .catch(() => alive && setQr(null));
    return () => { alive = false; };
  }, [qrValue]);

  const showQr = settings.receiptQr;

  return (
    <main className="min-h-dvh bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface antialiased bf-glow-bg flex flex-col">
      {/* Slim full-bleed crimson ticker */}
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="overflow-hidden bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container py-gutter-xs px-gutter-md shrink-0"
        itemClass="text-light-on-primary-container dark:text-dark-on-primary-container"
        itemVariantClass="text-light-on-primary-container dark:text-dark-on-primary-container"
      />

      <div className="flex-1 flex items-center justify-center p-gutter-xl">
        <article className="w-full max-w-4xl bg-light-surface-container-low dark:bg-dark-surface-container-low border-t-4 border-light-primary-container dark:border-dark-primary-container rounded p-gutter-xl shadow-2xl flex flex-col gap-gutter-xl bf-reveal">
          <header className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <div className="w-12 h-12 rounded-full bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined" aria-hidden="true">check_circle</span>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-on-success-container block">Payment Confirmed</span>
                <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">{shopName}</h1>
              </div>
            </div>
            {state.receiptNo && (
              <span className="font-mono text-mono-sm text-light-secondary dark:text-dark-secondary tabular-nums">
                RECEIPT #{state.receiptNo}
              </span>
            )}
          </header>

          <div className="flex flex-col gap-gutter-sm">
            <h2 className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Thank you for shopping our Black Friday sale
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
              Your order is packed and ready. Enjoy your flash-sale finds from {tillLabel(settings.tillNumber).replace("·", "").trim()}.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg pt-gutter-lg border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 items-center">
            <div>
              <span className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant block">Amount Paid</span>
              <span className="font-mono text-display-lg text-light-secondary dark:text-dark-secondary tabular-nums">{money(state.total)}</span>
              <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant block">{units} units purchased</span>
            </div>

            <div className="p-gutter-lg bg-success-container text-on-success-container rounded flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase">Black Friday Savings</span>
              <span className="font-mono text-display-md tabular-nums">{money(saved)}</span>
              <span className="font-body text-body-md">Flash &amp; loyalty applied</span>
            </div>

            {showQr && (
              <div className="flex items-center justify-between gap-gutter-md">
                <div>
                  <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">Digital Receipt</h3>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    WhatsApp {settings.whatsapp || "+1 (555) 234-8910"}
                  </p>
                </div>
                <div className="p-gutter-xs bg-light-surface-bright rounded-sm shrink-0">
                  {qr ? (
                    <img src={qr} width={92} height={92} alt={`QR code for receipt${state.receiptNo ? ` ${state.receiptNo}` : ""}`} />
                  ) : (
                    <span className="material-symbols-outlined text-[50px] text-light-on-surface-variant" aria-hidden="true">
                      receipt_long
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </article>
      </div>
    </main>
  );
}