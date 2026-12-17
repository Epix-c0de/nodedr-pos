"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BannerStrip } from "../../components/BannerStrip";
import { DisplayHeader } from "../../components/DisplayHeader";
import { TickerStrip } from "../../components/TickerStrip";
import { savingsTotal, tillLabel, unitCount } from "../shared";
import type { DisplayProps } from "../types";

/**
 * Thank-you screen — reference: customer_display_thank_you_sale_complete.
 *
 * Left 7 columns: the confirmation card (Payment Confirmed badge, receipt
 * reference, the warm headline and the paid / saved / units strip).
 * Right 5 columns: the digital-receipt QR card with the WhatsApp footer.
 *
 * The QR encodes the signed public receipt link the till fetches from
 * /api/payments/share/:id after the sale, falling back to the shop's
 * WhatsApp number when there is no link yet.
 */
export function ThankYou({ state, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const saved = savingsTotal(state);
  const units = unitCount(state);

  const headline = settings.thankYouMessage || "Thank you for shopping with us";
  const body = `Your order is packed and ready. We appreciate your visit to ${
    shopName || "our store"
  } and hope you enjoy your purchase.`;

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
    return () => {
      alive = false;
    };
  }, [qrValue]);

  const showQr = settings.receiptQr;

  return (
    <main className="flex h-dvh flex-col gap-gutter-lg p-gutter-lg max-w-screen-2xl mx-auto overflow-hidden">
      <TickerStrip
        messages={settings.tickerMessages}
        speed={settings.tickerSpeed}
        pauseOnHover={settings.tickerPause}
        className="rounded bg-light-surface-container-highest border border-light-outline-variant py-gutter-sm px-gutter-md"
      />

      {banner && <BannerStrip banner={banner} />}

      <DisplayHeader
        shopName={shopName}
        tagline={settings.tagline}
        status={`${tillLabel(settings.tillNumber)}Sale Complete`}
        dotLabel="Sale complete"
        brand={brand}
        imageSrc={imageSrc}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg flex-1 items-stretch overflow-hidden">
        {/* Left 7 cols: payment confirmation & warm thank you */}
        <section className={`${showQr ? "lg:col-span-7" : "lg:col-span-12"} flex flex-col`} aria-label="Sale confirmation">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col justify-between gap-gutter-xl flex-1">
            <div className="flex flex-col gap-gutter-lg">
              <div className="flex items-center justify-between gap-gutter-md">
                <span
                  role="status"
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-success-container text-on-success-container rounded-full"
                >
                  <span className="material-symbols-outlined text-on-success-container" aria-hidden="true">
                    check_circle
                  </span>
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
                <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
                  {body}
                </p>
              </div>
            </div>

            {/* Completed sale summary strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md pt-gutter-lg border-t border-light-outline-variant">
              <div className="p-gutter-md bg-light-surface-container-low border border-light-outline-variant rounded-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                  Amount Paid
                </span>
                <span className="font-mono text-mono-lg text-light-primary tabular-nums">
                  {money(state.total)}
                </span>
              </div>

              <div className="p-gutter-md bg-success-container border border-light-outline-variant rounded-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-success-container uppercase">Total Saved</span>
                <span className="font-mono text-mono-lg text-on-success-container tabular-nums">
                  {money(saved)}
                </span>
              </div>

              <div className="p-gutter-md bg-light-surface-container-low border border-light-outline-variant rounded-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                  Items Purchased
                </span>
                <span className="font-mono text-mono-lg text-light-on-surface tabular-nums">{units} units</span>
              </div>
            </div>
          </article>

          {/* Cash change — only when the till owes change (not in the mockup,
              but a cash sale without it would leave the customer guessing). */}
          {state.changeDue != null && state.changeDue > 0 && (
            <div className="mt-gutter-md shrink-0 px-gutter-lg py-gutter-md bg-light-secondary-container border border-light-outline-variant rounded flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <span className="material-symbols-outlined text-light-on-secondary-container" aria-hidden="true">
                  payments
                </span>
                <span className="font-title text-title-md text-light-on-secondary-container">Your change</span>
              </div>
              <span className="font-mono text-mono-lg text-light-on-secondary-container tabular-nums">
                {money(state.changeDue)}
              </span>
            </div>
          )}
        </section>

        {/* Right 5 cols: digital receipt QR */}
        {showQr && (
          <section className="lg:col-span-5 flex flex-col" aria-label="Digital receipt QR code">
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-hidden flex flex-col flex-1 justify-between">
              <header className="px-gutter-lg py-gutter-md border-b border-light-outline-variant bg-light-surface-container-low flex items-center justify-between gap-gutter-md">
                <div>
                  <h3 className="font-headline text-headline-md text-light-on-surface">Digital Receipt</h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">Optional · No paper required</p>
                </div>
                <span className="material-symbols-outlined text-light-primary" aria-hidden="true">
                  qr_code_scanner
                </span>
              </header>

              <div className="p-gutter-xl flex flex-col items-center justify-center gap-gutter-lg flex-1 text-center">
                <div className="p-gutter-md bg-light-surface-bright border border-light-outline-variant rounded">
                  {qr ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={qr}
                      width={200}
                      height={200}
                      alt={`QR code for receipt${state.receiptNo ? ` ${state.receiptNo}` : ""}`}
                    />
                  ) : (
                    <span
                      className="material-symbols-outlined text-[80px] text-light-on-surface-variant"
                      aria-hidden="true"
                    >
                      receipt_long
                    </span>
                  )}
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
                  Point your phone camera here to save your itemized receipt or request a copy on WhatsApp.
                </p>
              </div>

              <footer className="px-gutter-lg py-gutter-md bg-light-surface-container border-t border-light-outline-variant flex items-center justify-between gap-gutter-md">
                <span className="font-label text-label-sm text-light-on-surface-variant">WhatsApp Receipts</span>
                <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                  {settings.whatsapp || "—"}
                </span>
              </footer>
            </article>
          </section>
        )}
      </div>
    </main>
  );
}
