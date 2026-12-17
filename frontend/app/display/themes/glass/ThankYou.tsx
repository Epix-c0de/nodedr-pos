"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BannerStrip } from "../../components/BannerStrip";
import { DisplayHeader } from "../../components/DisplayHeader";
import { TickerStrip } from "../../components/TickerStrip";
import { savingsTotal, tillLabel, unitCount } from "../shared";
import type { DisplayProps } from "../types";

/**
 * Glass Thank You — reference: customer_display_glass_thank_you_sale_complete.
 *
 * Unified glass card with 4/8 split:
 * - Left 4: QR code for digital receipt
 * - Right 8: Payment confirmed badge, receipt ref, thank you message, summary strip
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
    <main className="relative min-h-dvh overflow-hidden bg-gradient-to-br from-light-surface via-light-surface-container-low to-light-secondary-container/30">
      {/* Ambient glass orbs */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-light-primary/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-light-secondary/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 w-96 h-96 rounded-full bg-light-primary-container/15 blur-3xl" aria-hidden="true" />

      <div className="relative z-10 flex h-dvh flex-col gap-gutter-lg p-gutter-lg max-w-screen-2xl mx-auto">
        <TickerStrip
          messages={settings.tickerMessages}
          speed={settings.tickerSpeed}
          pauseOnHover={settings.tickerPause}
          className="rounded-full bg-light-surface-container-lowest/75 backdrop-blur-xl border border-light-surface-bright/80 py-gutter-sm px-gutter-md shadow-sm"
          itemClass="text-light-on-surface"
          itemVariantClass="text-light-on-surface-variant"
        />

        {banner && <BannerStrip banner={banner} className="bg-light-primary-container/90 backdrop-blur-xl text-light-on-primary-container rounded-lg border border-light-surface-bright/30 shadow-lg" />}

        <DisplayHeader
          shopName={shopName}
          tagline={settings.tagline}
          status={`${tillLabel(settings.tillNumber)}Sale Complete`}
          dotLabel="Sale complete"
          brand={brand}
          imageSrc={imageSrc}
          logoClassName="rounded-md bg-light-primary/90 backdrop-blur-md border border-light-surface-bright/40 shadow-md"
        />

        <section className="flex-1 flex flex-col justify-center gap-gutter-lg" aria-label="Sale confirmation and digital receipt">
          <article className="bg-light-surface-container-lowest/75 backdrop-blur-xl border border-light-surface-bright/80 rounded-xl p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center shadow-lg">
            {/* Left 4: Digital Receipt QR */}
            {showQr && (
              <div className="lg:col-span-4 flex flex-col items-center text-center gap-gutter-md p-gutter-lg bg-light-surface-container-lowest/70 border border-light-surface-bright/80 rounded-lg">
                <span className="font-label text-label-sm text-light-on-surface-variant uppercase">Scan for Digital Receipt</span>
                <div className="p-gutter-md bg-light-surface-bright border border-light-surface-bright rounded-lg shadow-sm">
                  {qr ? (
                    <img
                      src={qr}
                      width={180}
                      height={180}
                      alt={`QR code for receipt${state.receiptNo ? ` ${state.receiptNo}` : ""}`}
                    />
                  ) : (
                    <span className="material-symbols-outlined text-[80px] text-light-on-surface-variant" aria-hidden="true">
                      receipt_long
                    </span>
                  )}
                </div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {settings.whatsapp ? `WhatsApp · ${settings.whatsapp}` : "—"}
                </span>
              </div>
            )}

            {/* Right 8 (or 12 when no QR): Confirmation & Thank You */}
            <div className={`lg:col-span-${showQr ? 8 : 12} flex flex-col gap-gutter-lg justify-between h-full`}>
              <div className="flex flex-col gap-gutter-md">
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

                <h3 className="font-display text-display-lg text-light-on-surface text-balance">{headline}</h3>
                <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">{body}</p>
              </div>

              {/* Summary strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md pt-gutter-lg border-t border-light-outline-variant/60">
                <div className="p-gutter-md bg-light-surface-container-lowest/70 border border-light-surface-bright/80 rounded-md flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant uppercase">Amount Paid</span>
                  <span className="font-mono text-mono-lg text-light-primary tabular-nums">{money(state.total)}</span>
                </div>

                <div className="p-gutter-md bg-success-container/90 border border-light-surface-bright/60 rounded-md flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-on-success-container uppercase">Total Saved</span>
                  <span className="font-mono text-mono-lg text-on-success-container tabular-nums">{money(saved)}</span>
                </div>

                <div className="p-gutter-md bg-light-surface-container-lowest/70 border border-light-surface-bright/80 rounded-md flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant uppercase">Items Purchased</span>
                  <span className="font-mono text-mono-lg text-light-on-surface tabular-nums">{units} units</span>
                </div>
              </div>
            </div>
          </article>
        </section>
      </div>
    </main>
  );
}