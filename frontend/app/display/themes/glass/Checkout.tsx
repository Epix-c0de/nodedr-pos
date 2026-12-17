"use client";

import { BannerStrip } from "../../components/BannerStrip";
import { DisplayHeader } from "../../components/DisplayHeader";
import { Photo } from "../../components/Photo";
import { TickerStrip } from "../../components/TickerStrip";
import { discountPct, savingsTotal, tillLabel, unitCount } from "../shared";
import type { DisplayProps } from "../types";

/**
 * Glass Live Checkout — reference: customer_display_glass_live_checkout_bill.
 *
 * 7/5 asymmetric split with glassmorphism:
 * - Left 7: Itemized basket with "Just Added" highlight row + payment readiness footer
 * - Right 5: Compact spotlight card + frosted grand total card
 */
export function Checkout({ state, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const lines = state.lines;
  const latest = lines[lines.length - 1];
  const units = unitCount(state);
  const saved = savingsTotal(state);
  const taxRate = state.subtotal > 0 ? Math.round((state.tax / state.subtotal) * 1000) / 10 : 0;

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
          status={`${tillLabel(settings.tillNumber)}Live Checkout`}
          dotLabel="Live sync active"
          brand={brand}
          imageSrc={imageSrc}
          logoClassName="rounded-md bg-light-primary/90 backdrop-blur-md border border-light-surface-bright/40 shadow-md"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg flex-1 items-stretch">
          {/* Left 7: Itemized basket */}
          <section className="lg:col-span-7 flex flex-col" aria-label="Itemized checkout bill">
            <article className="bg-light-surface-container-lowest/75 backdrop-blur-xl border border-light-surface-bright/80 rounded-xl overflow-hidden flex flex-col flex-1 justify-between shadow-lg">
              <header className="px-gutter-lg py-gutter-md border-b border-light-outline-variant/60 bg-light-surface-container-low/60 flex items-center justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-sm">
                  <h3 className="font-headline text-headline-md text-light-on-surface">Your Basket</h3>
                  <span className="inline-flex items-center justify-center px-gutter-sm py-gutter-xs bg-light-surface-container text-light-primary border border-light-outline-variant rounded-full">
                    <span className="font-mono text-label-sm tabular-nums">{units} units</span>
                  </span>
                </div>
                <span className="font-label text-label-sm text-light-on-surface-variant uppercase">{lines.length} items</span>
              </header>

              <ul className="divide-y divide-light-outline-variant/50 flex-1">
                {lines.map((l, idx) => {
                  const isLatest = idx === lines.length - 1;
                  const off = discountPct(l.price, l.was);
                  return (
                    <li
                      key={l.id}
                      className={`px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md ${
                        isLatest ? "bg-light-surface-container-low/60" : ""
                      }`}
                    >
                      <div className="flex items-center gap-gutter-md">
                        <Photo
                          src={imageSrc(l.image)}
                          name={l.name}
                          className="w-16 h-16 shrink-0 object-cover rounded-sm border border-light-surface-bright/80"
                          fallbackClassName="w-16 h-16 shrink-0 rounded-sm border border-light-surface-bright/80 bg-light-surface-container text-light-on-surface-variant font-title text-title-lg"
                        />
                        <div className="flex flex-col gap-gutter-xs">
                          <div className="flex items-center gap-gutter-sm">
                            <span className="font-title text-title-lg text-light-on-surface truncate">{l.name}</span>
                            {isLatest && (
                              <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-light-secondary-container text-light-on-secondary-container rounded-full shrink-0">
                                Just Added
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

              <footer className="px-gutter-lg py-gutter-md bg-light-surface-container/60 border-t border-light-outline-variant/60 flex items-center justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-light-primary" aria-hidden="true">contactless</span>
                  <span className="font-body text-body-md text-light-on-surface-variant">Card, Tap, UPI &amp; M-Pesa accepted at checkout</span>
                </div>
                <span className="material-symbols-outlined text-light-on-surface-variant" aria-hidden="true">qr_code_2</span>
              </footer>
            </article>
          </section>

          {/* Right 5: Spotlight + Total */}
          <section className="lg:col-span-5 flex flex-col gap-gutter-lg" aria-label="Featured item and totals">
            <article className="bg-light-surface-container-lowest/75 backdrop-blur-xl border border-light-surface-bright/80 rounded-xl p-gutter-lg flex flex-col gap-gutter-md shadow-lg">
              <header className="flex items-center justify-between gap-gutter-md">
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-light-secondary-container text-light-on-secondary-container rounded-full">
                  <span className="material-symbols-outlined text-light-on-secondary-container" aria-hidden="true">bolt</span>
                  <span className="font-label text-label-sm uppercase">Just Added</span>
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  QTY {latest.qty}
                </span>
              </header>

              <div className="w-full overflow-hidden rounded-md border border-light-surface-bright/70 bg-light-surface-container/60">
                <Photo
                  src={imageSrc(latest.image)}
                  name={latest.name}
                  className="w-full h-52 object-cover"
                  fallbackClassName="w-full h-52 bg-light-surface-container text-light-on-surface-variant font-display text-display-md"
                />
              </div>

              <div className="flex items-end justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <h3 className="font-headline text-headline-md text-light-on-surface text-balance">{latest.name}</h3>
                  <div className="flex items-center gap-gutter-sm">
                    {latest.was > latest.price && (
                      <span className="font-mono text-mono-sm text-light-on-surface-variant line-through tabular-nums">
                        Was {money(latest.was)}
                      </span>
                    )}
                    {discountPct(latest.price, latest.was) > 0 && (
                      <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-success-container text-on-success-container rounded-full">
                        -{discountPct(latest.price, latest.was)}%
                      </span>
                    )}
                  </div>
                </div>
                <span className="font-mono text-mono-lg text-light-primary tabular-nums">
                  {money(latest.total)}
                </span>
              </div>
            </article>

            <div className="bg-light-surface-container-lowest/80 backdrop-blur-xl border border-light-surface-bright/80 rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-lg flex-1 shadow-lg">
              <div className="grid grid-cols-2 gap-y-gutter-sm text-light-on-surface-variant">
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

              <div className="pt-gutter-md border-t border-light-outline-variant/60 flex items-end justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-headline text-headline-lg text-light-on-surface">Total Due</span>
                  {saved > 0 && (
                    <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-success-container text-on-success-container rounded-full self-start">
                      <span className="material-symbols-outlined text-on-success-container" aria-hidden="true">savings</span>
                      <span className="font-label text-label-sm">You save {money(saved)}</span>
                    </span>
                  )}
                </div>
                <span className="font-mono text-display-lg text-light-primary tabular-nums">
                  {money(state.total)}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}