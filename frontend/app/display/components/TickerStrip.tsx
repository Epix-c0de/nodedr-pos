"use client";

import { TICKER_SPEEDS } from "@/lib/display";

// Default messages shown when the shop hasn't configured any.
const DEFAULT_MESSAGES = [
  "Welcome — your items will appear here",
  "Cash · Card · M-Pesa · Instant digital receipts",
  "Thank you for shopping with us!",
];

// Ticker icons cycling through the message list.
const ICONS = ["✦", "●", "◆", "★", "◎", "▲"];

interface Props {
  messages?: string[] | null;    // JSON-parsed from displayTickerMessages
  speed?: string;                // "slow" | "normal" | "fast"
  pauseOnHover?: boolean;
  className?: string;            // Caller supplies theme-specific classes
  innerClassName?: string;       // Classes on each message pill
}

export function TickerStrip({
  messages,
  speed = "normal",
  pauseOnHover = true,
  className = "",
  innerClassName = "",
}: Props) {
  const items = messages && messages.length > 0 ? messages : DEFAULT_MESSAGES;
  const duration = TICKER_SPEEDS[speed] ?? TICKER_SPEEDS.normal;

  // Duplicate items so the loop is seamless — the track is 2× wide.
  const doubled = [...items, ...items];

  return (
    <div
      className={`ticker-wrap overflow-hidden ${className}`}
      role="region"
      aria-label="Scrolling store promotions"
      style={{ "--ticker-duration": `${duration}s` } as React.CSSProperties}
    >
      <div
        className={`ticker-track flex width-max-content items-center gap-8 ${pauseOnHover ? "pause-on-hover" : ""}`}
        aria-hidden="true"
      >
        {doubled.map((msg, i) => (
          <span key={i} className={`ticker-item flex shrink-0 items-center gap-2 ${innerClassName}`}>
            <span className="ticker-icon" aria-hidden="true">
              {ICONS[i % ICONS.length]}
            </span>
            <span className="ticker-text whitespace-nowrap font-label text-label-sm uppercase tracking-wider">
              {msg}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
