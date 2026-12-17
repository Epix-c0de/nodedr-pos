"use client";

import { useEffect, useRef, useState } from "react";
import { ProductPhoto } from "./ProductPhoto";

export interface WaitItem {
  name: string;
  image: string | null;
  price: number;
  was: number;
}

interface Props {
  items: WaitItem[];
  imageSrc: (file: string | null) => string | null;
  money: (n: number) => string;
  heading?: string;
  subtext?: string;
  // Theme classes for the active card highlight ring.
  activeRingClass?: string;
  cardClass?: string;
}

// Auto-advancing horizontal product strip shown below the M-Pesa countdown.
// 5 items visible at once, cycles every 4s, prev/next buttons for manual nav.
export function WhileYouWaitCarousel({
  items,
  imageSrc,
  money,
  heading = "While you wait",
  subtext = "Tap any item to preview",
  activeRingClass = "ring-2 ring-white/60",
  cardClass = "bg-white/8 rounded-xl",
}: Props) {
  const [active, setActive] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (items.length <= 1) return;
    timer.current = setInterval(() => {
      setActive((i) => (i + 1) % items.length);
    }, 4000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [items.length]);

  if (items.length === 0) return null;

  const prev = () => setActive((i) => (i - 1 + items.length) % items.length);
  const next = () => setActive((i) => (i + 1) % items.length);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold opacity-80">{heading}</p>
          <p className="text-xs opacity-50">{subtext}</p>
        </div>
        {items.length > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prev}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/70 hover:bg-white/20"
              aria-label="Previous"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={next}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/70 hover:bg-white/20"
              aria-label="Next"
            >
              ›
            </button>
          </div>
        )}
      </div>
      <div className="grid grid-cols-5 gap-2" role="list">
        {items.slice(0, 5).map((item, i) => (
          <button
            key={i}
            type="button"
            role="listitem"
            onClick={() => setActive(i)}
            className={`flex flex-col items-center gap-1.5 p-2 transition-all ${cardClass} ${i === active ? activeRingClass : ""}`}
          >
            <ProductPhoto
              src={imageSrc(item.image)}
              name={item.name}
              className="h-14 w-full object-contain"
            />
            <p className="line-clamp-1 w-full text-center text-[11px] font-medium opacity-80">
              {item.name}
            </p>
            <p className="tabular text-center text-xs font-bold">
              {money(item.price)}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
