"use client";

import { useState } from "react";

interface Props {
  src: string | null;
  name: string;
  className?: string;
  fallbackClassName?: string;
}

// A product image that falls back to the item's initial when src is null or fails.
export function ProductPhoto({ src, name, className = "", fallbackClassName = "" }: Props) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        className={`flex items-center justify-center rounded-xl bg-white/10 font-bold text-white/40 ${fallbackClassName || className}`}
        style={{ fontSize: "clamp(2rem, 8vw, 4rem)" }}
      >
        {name.trim().charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name}
      onError={() => setFailed(true)}
      className={`rounded-xl object-contain ${className}`}
    />
  );
}
