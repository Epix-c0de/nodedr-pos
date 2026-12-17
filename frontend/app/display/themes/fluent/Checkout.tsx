"use client";

import { BannerStrip } from "../../components/BannerStrip";
import { DisplayHeader } from "../../components/DisplayHeader";
import { Photo } from "../../components/Photo";
import { TickerStrip } from "../../components/TickerStrip";
import { discountPct, savingsTotal, tillLabel, unitCount } from "../shared";
import type { DisplayProps } from "../types";

/**
 * Fluent Live Checkout — reference: customer_display_fluent_live_checkout_bill.
 *
 * 4/8 split (Mica navigation rail + Workspace):
 * - Left 4: Brand header, compact banner, order total breakdown card
 * - Right 8: Horizontal Just Added spotlight + 2-column itemized basket grid
 */
export function Checkout({ state, banner, brand, money, imageSrc, shopName, settings }: DisplayProps) {
  const lines = state.lines;
  const latest = lines[lines.length - 1];
  const units = unitCount(state);
  const saved = savingsTotal(state);
  const taxRate = state.subtotal > 0 ? Math.round((state.tax / state.subtotal) * 1000) / 10 : 0;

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

      {banner && <BannerStrip banner={banner} className="bg-light-primary-container/90 text-light-on-primary-container rounded border border-light-primary" />}

      <DisplayHeader
        shopName={shopName}
        tagline={settings.tagline}
        status={`${tillLabel(settings.tillNumber)}Live Checkout`}
        dotLabel="Live sync active"
        brand={brand}
        imageSrc={imageSrc}
        logoClassName="w-11 h-11 rounded bg-light-primary flex items-center justify-center shadow-sm"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg flex-1 items-stretch">
        {/* Left 4: Mica Navigation Rail + Order Total */}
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
                  <p className="font-body text-body-md text-light-on-surface-variant">{tillLabel(settings.tillNumber).replace("·", "").trim()} · Live Checkout</p>
                </div>
              </div>
              <span className="inline-block w-3 h-3 rounded-full bg-success shrink-0" role="status" aria-label="Live sync active" />
            </header>

            {banner && (
              <div role="region" aria-label="Live promotional banner" className="p-gutter-md bg-light-primary-container text-light-on-primary-container rounded border border-light-primary shadow-sm flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="inline-flex items-center gap-gutter-xs text-light-on-primary">
                    <span className="material-symbols-outlined" aria-hidden="true">campaign</span>
                    <span className="font-title text-title-md">{banner.title}</span>
                  </span>
                  <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-light-primary text-light-on-primary rounded-full">LIVE</span>
                </div>
                {banner.subtitle && <p className="font-body text-body-md text-light-on-primary-container">{banner.subtitle}</p>}
              </div>
            )}

            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md shadow-md" aria-label="Order summary">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-sm uppercase text-light-on-surface-variant">Order Summary</span>
                {saved > 0 && (
                  <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-success-container text-on-success-container rounded-full">
                    <span className="material-symbols-outlined text-on-success-container" aria-hidden="true">savings</span>
                    <span className="font-label text-label-sm">You save {money(saved)}</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-y-gutter-sm text-light-on-surface-variant py-gutter-sm border-y border-light-outline-variant">
                <span className="font-body text-body-md">Subtotal ({units} units)</span>
                <span className="font-mono text-mono-md text-right text-light-on-surface tabular-nums">{money(state.subtotal)}</span>

                {state.discount > 0 && (
                  <>
                    <span className="font-body text-body-md">Loyalty Discount</span>
                    <span className="font-mono text-mono-md text-right text-on-success-container tabular-nums">-{money(state.discount)}</span>
                  </>
                )}

                {state.tax > 0 && (
                  <>
                    <span className="font-body text-body-md">Tax {taxRate > 0 ? `(${taxRate}%)` : ""}</span>
                    <span className="font-mono text-mono-md text-right text-light-on-surface tabular-nums">{money(state.tax)}</span>
                  </>
                )}
              </div>

              <div className="flex items-baseline justify-between gap-gutter-md">
                <span className="font-headline text-headline-md text-light-on-surface">Total Due</span>
                <span className="font-mono text-display-lg text-light-primary tabular-nums">{money(state.total)}</span>
              </div>

              <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm text-light-on-surface-variant">
                <span className="font-body text-body-md">Tap, Card, UPI &amp; M-Pesa</span>
                <span className="material-symbols-outlined text-light-primary" aria-hidden="true">contactless</span>
              </div>
            </section>
          </div>
        </aside>

        {/* Right 8: Workspace */}
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          {/* Horizontal Just Added Spotlight */}
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-center shadow-md" aria-label="Featured scanned item">
            <div className="md:col-span-5 overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container">
              <Photo
                src={imageSrc(latest.image)}
                name={latest.name}
                className="w-full h-56 object-cover"
                fallbackClassName="w-full h-56 bg-light-surface-container text-light-on-surface-variant font-display text-display-md"
              />
            </div>
            <div className="md:col-span-7 flex flex-col justify-between gap-gutter-md h-full">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-light-secondary-container text-light-on-secondary-container rounded-full">
                    <span className="material-symbols-outlined text-light-on-secondary-container" aria-hidden="true">bolt</span>
                    <span className="font-label text-label-sm uppercase">Just Added</span>
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">QTY {latest.qty} · {money(latest.price)} each</span>
                </div>
                <h2 className="font-display text-display-md text-light-on-surface text-balance">{latest.name}</h2>
                <p className="font-body text-body-lg text-light-on-surface-variant">
                  {latest.unit ? `Per ${latest.unit}` : "Item"}
                  {discountPct(latest.price, latest.was) > 0 && ` · Happy Hour -${discountPct(latest.price, latest.was)}%`}
                </p>
              </div>

              <div className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-sm">
                  {latest.was > latest.price && (
                    <span className="font-mono text-mono-sm text-light-on-surface-variant line-through tabular-nums">Was {money(latest.was)}</span>
                  )}
                  {discountPct(latest.price, latest.was) > 0 && (
                    <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-success-container text-on-success-container rounded-full">Happy Hour -{discountPct(latest.price, latest.was)}%</span>
                  )}
                </div>
                <span className="font-mono text-display-md text-light-primary tabular-nums">{money(latest.total)}</span>
              </div>
            </div>
          </article>

          {/* 2-Column Itemized Basket Grid */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md flex-1 shadow-md" aria-label="Itemized checkout bill">
            <header className="flex items-center justify-between gap-gutter-md pb-gutter-sm border-b border-light-outline-variant">
              <div className="flex items-center gap-gutter-sm">
                <h3 className="font-headline text-headline-md text-light-on-surface">Your Basket</h3>
                <span className="inline-flex items-center justify-center px-gutter-sm py-gutter-xs bg-light-surface-container text-light-primary border border-light-outline-variant rounded-full">
                  <span className="font-mono text-label-sm tabular-nums">{units} units</span>
                </span>
              </div>
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase">{lines.length} items scanned</span>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md flex-1 items-stretch">
              {lines.map((l) => {
                const off = discountPct(l.price, l.was);
                const isLatest = l.id === latest.id;
                return (
                  <div
                    key={l.id}
                    className={`p-gutter-md bg-light-surface-container-low rounded-sm flex items-center justify-between gap-gutter-md ${
                      isLatest ? "border-2 border-light-primary" : "border border-light-outline-variant"
                    }`}
                  >
                    <div className="flex items-center gap-gutter-md">
                      <Photo
                        src={imageSrc(l.image)}
                        name={l.name}
                        className="w-14 h-14 shrink-0 object-cover rounded-sm border border-light-outline-variant"
                        fallbackClassName="w-14 h-14 shrink-0 rounded-sm border border-light-outline-variant bg-light-surface-container text-light-on-surface-variant font-title text-title-md"
                      />
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-title text-title-md text-light-on-surface">{l.name}</span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">{l.qty} × {money(l.price)}</span>
                      </div>
                    </div>
                    <span className={`font-mono text-mono-lg tabular-nums ${off > 0 ? "text-light-primary" : "text-light-on-surface"}`}>{money(l.total)}</span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}