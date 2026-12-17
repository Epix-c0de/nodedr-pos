"use client";

import { useEffect, useState } from "react";

/**
 * Auto-advancing window over a product list — the pattern behind the
 * reference's "In Store Today" and "While you wait" strips.
 *
 * Returns the active index, the first index of the visible `size`-card
 * window (kept tracking the active card, which sits two places in), and a
 * `go(n)` that wraps. Advancement pauses while `paused` is true, which the
 * reference does on hover.
 */
export function useCarousel(count: number, size = 5, intervalMs = 4000, paused = false) {
  const [raw, setRaw] = useState(0);

  useEffect(() => {
    if (count <= 1 || paused) return;
    const id = setInterval(() => setRaw((i) => (i + 1) % count), intervalMs);
    return () => clearInterval(id);
  }, [count, intervalMs, paused]);

  const index = count ? ((raw % count) + count) % count : 0;
  const start = count > size ? Math.min(Math.max(0, index - 2), count - size) : 0;
  const go = (n: number) => {
    if (count) setRaw(((n % count) + count) % count);
  };

  return { index, start, go };
}
