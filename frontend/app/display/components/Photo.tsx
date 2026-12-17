"use client";

import { useState } from "react";

interface Props {
  src: string | null;
  name: string;
  /** Classes on the <img> itself — object-fit and sizing are the caller's. */
  className?: string;
  /** Classes on the placeholder shown when there is no photo (or it fails). */
  fallbackClassName?: string;
}

/**
 * Product photo with a graceful fallback.
 *
 * Unlike ProductPhoto this adds no rounding, tint or object-fit of its own:
 * every reference screen sizes its images differently (`h-96 object-cover`
 * for the hero, `h-28` for a card, `w-14 h-14` for a bill row), so the
 * caller's classes are used verbatim.
 */
export function Photo({ src, name, className = "", fallbackClassName = "" }: Props) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        className={`flex items-center justify-center ${fallbackClassName || className}`}
      >
        {name.trim().charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={name} onError={() => setFailed(true)} className={className} />
  );
}
