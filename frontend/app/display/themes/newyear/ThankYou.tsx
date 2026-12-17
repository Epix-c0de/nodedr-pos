"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BannerStrip } from "../../components/BannerStrip";
import { TickerStrip } from "../../components/TickerStrip";
import { savingsTotal, tillLabel, unitCount } from "../shared";
import type { DisplayProps } from "../types";

/**
 * New Year Thank You — reference: customer_display_new_year_thank_you_sale_complete.
 *
 * Dark mesh with nye-glass centered card:
 * - Header with sparkle icon, shop name, receipt number
 * - "Cheers to a bright 2027!" headline
 * - 3-column grid: Amount Paid, New Year Savings (2× loyalty), Digital Receipt QR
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
    <main className="nye-mesh min-h-dvh flex items-center justify-center p-gutter-xl">
      <article className="nye-glass rounded-lg p-gutter-xl w-full max-w-4xl flex flex-col gap-gutter-xl nye-reveal">
        <header className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-11 h-11 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0" aria-hidden="true">
              <svg className="sparkle" width="20" height="20" viewBox="0 0 22 22" fill="none">
                <path d="M11 2L13.2 8.8L20 11L13.2 13.2L11 20L8.8 13.2L2 11L8.8 8.8L11 2Z" fill="#0B1326" />
              </svg>
            </div>
            <div>
              <h1 className="font-headline text-headline-md">{shopName} · 2027 Gala</h1>
              {state.receiptNo && (
                <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Till #{tillLabel(settings.tillNumber).replace("·", "").trim()}Receipt #{state.receiptNo}</span>
              )}
            </div>
          </div>
          <span className="font-label text-label-sm px-gutter-md py-gutter-xs bg-success-container text-on-success-container rounded-full inline-flex items-center gap-gutter-xs">
            <span className="material-symbols-outlined" aria-hidden="true">celebration</span>
            <span>Payment Confirmed</span>
          </span>
        </header>

        <div className="text-center flex flex-col items-center gap-gutter-sm py-gutter-md">
          <h2 className="font-display text-display-lg text-light-primary dark:text-dark-primary text-balance">Cheers to a bright 2027!</h2>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
            Your order is packed and ready. Double loyalty points have been added to your account.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg pt-gutter-lg border-t border-light-outline-variant/30 dark:border-dark-outline-variant/30 items-center">
          <div>
            <span className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant block">Amount Paid</span>
            <span className="font-mono text-display-lg text-light-primary dark:text-dark-primary tabular-nums">{money(state.total)}</span>
            <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant block">{units} units purchased</span>
          </div>

          <div className="p-gutter-lg bg-success-container text-on-success-container rounded-lg flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase">New Year Savings</span>
            <span className="font-mono text-display-md tabular-nums">{money(saved)}</span>
            <span className="font-body text-body-md">+ 2× Loyalty Points</span>
          </div>

          {showQr && (
            <div className="flex items-center justify-between gap-gutter-md">
              <div>
                <h3 className="font-title text-title-lg">Digital Receipt</h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">WhatsApp {settings.whatsapp || "+1 (555) 234-8910"}</p>
              </div>
              <div className="p-gutter-xs bg-light-surface-bright rounded shrink-0">
                {qr ? (
                  <img src={qr} width={96} height={96} alt={`QR code for receipt${state.receiptNo ? ` ${state.receiptNo}` : ""}`} />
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
    </main>
  );
}