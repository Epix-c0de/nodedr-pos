"use client";

import { TICKER_SPEEDS } from "@/lib/display";

// Default messages shown when the shop hasn't configured any.
const DEFAULT_MESSAGES = [
  "Welcome — your items will appear here",
  "Cash · Card · M-Pesa · Instant digital receipts",
  "Thank you for shopping with us!",
];

interface Props {
  messages?: string[] | null; // JSON-parsed from displayTickerMessages
  speed?: string; // "slow" | "normal" | "fast"
  pauseOnHover?: boolean;
  className?: string; // Theme-specific classes on the outer strip
  itemClass?: string; // Text colour for message 0 and 2 of each cycle
  itemVariantClass?: string; // Text colour for message 1 of each cycle
}

/**
 * The scrolling graphics strip that tops every reference screen.
 *
 * Faithful to the design: a 20px glyph cycles through three shapes
 * (check-in-circle, dot-in-square, diamond) and each message is
 * uppercase label-sm with a wider tracking. The glyphs read their
 * fill from the theme's CSS variables, so they recolour with the
 * active `.dsp-theme-*` palette instead of being hardcoded.
 *
 * The message list, speed and hover-pause all come from
 * Settings → Customer display.
 */
export function TickerStrip({
  messages,
  speed = "normal",
  pauseOnHover = true,
  className = "",
  itemClass = "text-light-on-surface",
  itemVariantClass = "text-light-on-surface-variant",
}: Props) {
  const items = messages && messages.length > 0 ? messages : DEFAULT_MESSAGES;
  const duration = TICKER_SPEEDS[speed] ?? TICKER_SPEEDS.normal;

  // Duplicate the list so the track is 2× wide and the -50% loop is seamless.
  const doubled = [...items, ...items];

  return (
    <div
      className={`ticker-wrap overflow-hidden ${className}`}
      role="region"
      aria-label="Scrolling store promotions"
      style={{ "--ticker-duration": `${duration}s` } as React.CSSProperties}
    >
      <div
        className={`ticker-track items-center gap-gutter-xl ${pauseOnHover ? "pause-on-hover" : ""}`}
      >
        {doubled.map((msg, i) => {
          const glyph = i % 3;
          const repeated = i >= items.length;
          return (
            <div
              key={i}
              className="flex shrink-0 items-center gap-gutter-md"
              aria-hidden={repeated || undefined}
            >
              <TickerGlyph shape={glyph} />
              <span
                className={`font-label text-label-sm uppercase tracking-wider ${
                  glyph === 1 ? itemVariantClass : itemClass
                }`}
              >
                {msg}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// The three shapes the reference cycles through, recoloured per theme.
function TickerGlyph({ shape }: { shape: number }) {
  if (shape === 1) {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="14" height="14" rx="4" fill="var(--color-light-secondary-container)" />
        <circle cx="10" cy="10" r="3" fill="var(--color-light-secondary)" />
      </svg>
    );
  }
  if (shape === 2) {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <polygon points="10,2 18,10 10,18 2,10" fill="var(--color-light-primary-container)" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="8" fill="var(--color-light-primary)" />
      <path
        d="M6 10L9 13L14 7"
        stroke="var(--color-light-on-primary)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
