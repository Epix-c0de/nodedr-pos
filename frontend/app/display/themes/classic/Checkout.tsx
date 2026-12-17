"use client";

import { BannerStrip } from "../../components/BannerStrip";
import { DisplayHeader } from "../../components/DisplayHeader";
import { Photo } from "../../components/Photo";
import { TickerStrip } from "../../components/TickerStrip";
import { discountPct, savingsTotal, tillLabel, unitCount } from "../shared";
import type { DisplayProps } from "../types";

/**
 * Live checkout bill — reference: customer_display_live_checkout_bill.
 *
 * Asymmetric 5/7 split: a "just added" spotlight and a payment-readiness
 * strip on the left, the itemised basket with a pinned totals footer on
 * the right.
 */
export function Checkout({ state, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const lines = state.lines;
  const latest = lines[lines.length - 1];
  const units = unitCount(state);
  const saved = savingsTotal(state);
  const taxRate = state.subtotal > 0 ? Math.round((state.tax / state.subtotal) * 1000) / 10 : 0;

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
        status={`${tillLabel(settings.tillNumber)}Live Checkout`}
        brand={brand}
        imageSrc={imageSrc}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg flex-1 items-stretch overflow-hidden">
        {/* Left stage: just-added spotlight + payment readiness */}
        <section className="lg:col-span-5 flex flex-col gap-gutter-lg" aria-label="Featured scanned item">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md flex-1 justify-between overflow-hidden">
            <div className="flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between gap-gutter-md">
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-light-secondary-container text-light-on-secondary-container rounded-full">
                  <span className="material-symbols-outlined text-light-on-secondary-container" aria-hidden="true">
                    bolt
                  </span>
                  <span className="font-label text-label-sm uppercase">Just Added</span>
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  QTY {latest.qty}
                </span>
              </header>

              <div className="w-full overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container">
                <Photo
                  src={imageSrc(latest.image)}
                  name={latest.name}
                  className="w-full h-72 object-cover"
                  fallbackClassName="w-full h-72 bg-light-surface-container text-light-on-surface-variant font-display text-display-md"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-display text-display-md text-light-on-surface text-balance">
                  {latest.name}
                </h3>
              </div>
            </div>

            <div className="pt-gutter-md border-t border-light-outline-variant flex items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-sm">
                  {latest.was > latest.price && (
                    <span className="font-mono text-mono-sm text-light-on-surface-variant line-through tabular-nums">
                      Was {money(latest.was)}
                    </span>
                  )}
                  {discountPct(latest.price, latest.was) > 0 && (
                    <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-success-container text-on-success-container rounded-full">
                      Happy Hour -{discountPct(latest.price, latest.was)}%
                    </span>
                  )}
                </div>
                <span className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                  {latest.qty} × {money(latest.price)} each
                </span>
              </div>

              <div className="text-right">
                <span className="font-label text-label-sm text-light-on-surface-variant block">
                  Line Total
                </span>
                <span className="font-mono text-display-md text-light-primary tabular-nums">
                  {money(latest.total)}
                </span>
              </div>
            </div>
          </article>

          <div className="bg-light-surface-container-low border border-light-outline-variant rounded px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <div className="w-10 h-10 rounded bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-center">
                <span className="material-symbols-outlined text-light-primary" aria-hidden="true">
                  contactless
                </span>
              </div>
              <div>
                <p className="font-title text-title-md text-light-on-surface">Scanning items in progress</p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Card, Tap, UPI &amp; M-Pesa accepted at checkout
                </p>
              </div>
            </div>
            <span className="material-symbols-outlined text-light-on-surface-variant" aria-hidden="true">
              qr_code_2
            </span>
          </div>
        </section>

        {/* Right stage: itemised bill + totals */}
        <section className="lg:col-span-7 flex flex-col min-h-0" aria-label="Itemized checkout bill">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-hidden flex flex-col flex-1 justify-between min-h-0">
            <header className="px-gutter-lg py-gutter-md border-b border-light-outline-variant bg-light-surface-container-low flex items-center justify-between gap-gutter-md shrink-0">
              <div className="flex items-center gap-gutter-sm">
                <h3 className="font-headline text-headline-md text-light-on-surface">Your Basket</h3>
                <span className="inline-flex items-center justify-center px-gutter-sm py-gutter-xs bg-light-surface-container text-light-primary border border-light-outline-variant rounded-full">
                  <span className="font-mono text-label-sm tabular-nums">{units} units</span>
                </span>
              </div>
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                {lines.length} items
              </span>
            </header>

            <ul className="divide-y divide-light-outline-variant flex-1 overflow-y-auto min-h-0">
              {lines.map((l, idx) => {
                const isLatest = idx === lines.length - 1;
                const off = discountPct(l.price, l.was);
                return (
                  <li
                    key={l.id}
                    className={`px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md ${
                      isLatest ? "bg-light-surface-container-low" : ""
                    }`}
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      <Photo
                        src={imageSrc(l.image)}
                        name={l.name}
                        className="w-14 h-14 shrink-0 object-cover rounded-sm border border-light-outline-variant"
                        fallbackClassName="w-14 h-14 shrink-0 rounded-sm border border-light-outline-variant bg-light-surface-container text-light-on-surface-variant font-title text-title-lg"
                      />
                      <div className="flex flex-col gap-gutter-xs min-w-0">
                        <div className="flex items-center gap-gutter-sm">
                          <span className="font-title text-title-lg text-light-on-surface truncate">
                            {l.name}
                          </span>
                          {isLatest && (
                            <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-light-secondary-container text-light-on-secondary-container rounded-full shrink-0">
                              New
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-gutter-sm">
                          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                            {l.qty} × {money(l.price)}
                          </span>
                          {off > 0 && (
                            <span className="font-mono text-mono-sm text-light-on-surface-variant line-through tabular-nums">
                              {money(l.was)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-mono-lg text-light-on-surface tabular-nums shrink-0">
                      {money(l.total)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <footer className="px-gutter-lg py-gutter-lg bg-light-surface-container border-t border-light-outline-variant flex flex-col gap-gutter-md shrink-0">
              <div className="grid grid-cols-2 gap-y-gutter-xs text-light-on-surface-variant">
                <span className="font-body text-body-md">Subtotal</span>
                <span className="font-mono text-mono-md text-right text-light-on-surface tabular-nums">
                  {money(state.subtotal)}
                </span>

                {state.discount > 0 && (
                  <>
                    <span className="font-body text-body-md">Basket Discount</span>
                    <span className="font-mono text-mono-md text-right text-on-success-container tabular-nums">
                      -{money(state.discount)}
                    </span>
                  </>
                )}

                {state.tax > 0 && (
                  <>
                    <span className="font-body text-body-md">
                      {state.vat ? "VAT" : "Tax"}
                      {taxRate > 0 ? ` (${taxRate}%)` : ""}
                    </span>
                    <span className="font-mono text-mono-md text-right text-light-on-surface tabular-nums">
                      {money(state.tax)}
                    </span>
                  </>
                )}
              </div>

              <div className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-md">
                  <span className="font-headline text-headline-lg text-light-on-surface">Total Due</span>
                  {saved > 0 && (
                    <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-success-container text-on-success-container rounded-full">
                      <span className="material-symbols-outlined text-on-success-container" aria-hidden="true">
                        savings
                      </span>
                      <span className="font-label text-label-sm">You save {money(saved)}</span>
                    </span>
                  )}
                </div>
                <span className="font-mono text-display-lg text-light-primary tabular-nums">
                  {money(state.total)}
                </span>
              </div>
            </footer>
          </article>
        </section>
      </div>
    </main>
  );
}
