"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { DisplayCarousel } from "@/lib/display";

export type ShowcaseItem = { name: string; image: string; price: number; was: number };

// A product photo, or the item's initial when it has none (or it fails to load).
export function Photo({ src, name, className }: { src: string | null; name: string; className: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span aria-hidden="true" className={`dsp-ph flex items-center justify-center rounded-xl text-5xl font-semibold ${className}`}>
        {name.trim().charAt(0).toUpperCase()}
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={name} onError={() => setFailed(true)} className={`dsp-img rounded-xl bg-white object-contain ${className}`} />;
}

type CarouselProps = {
  items: ShowcaseItem[];
  imageSrc: (file: string | null) => string | null;
  money: (n: number) => string;
  title: string;
  variant?: DisplayCarousel;
};

const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function SlideCarousel({ items, imageSrc, money, title }: CarouselProps) {
  const [index, setIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced() || items.length <= 1) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % items.length), 6000);
    return () => clearInterval(id);
  }, [items.length]);

  const scrollTo = (i: number) => {
    setIndex(i);
    trackRef.current?.scrollTo({ left: i * trackRef.current.clientWidth, behavior: reduced() ? "instant" : "smooth" });
  };

  return (
    <section className="dsp-flex dsp-flex-col dsp-gap-3" aria-label={title}>
      <h3 className="dsp-text-xl dsp-font-bold dsp-muted">{title}</h3>
      <div className="dsp-carousel slide dsp-overflow-hidden" role="list" ref={trackRef}>
        {items.map((item, i) => (
          <article key={item.image} className="dsp-flex dsp-flex-col dsp-items-center dsp-gap-2 dsp-p-4 dsp-card" role="listitem">
            <Photo src={imageSrc(item.image)} name={item.name} className="dsp-w-full aspect-square max-w-[200px]" />
            <p className="dsp-text-center dsp-text-2xl dsp-font-bold">{money(item.price)}</p>
            {item.was > item.price && (
              <p className="dsp-text-center dsp-faint line-through dsp-text-xl">{money(item.was)}</p>
            )}
            <p className="dsp-text-center dsp-muted truncate max-w-[200px]">{item.name}</p>
          </article>
        ))}
      </div>
      {items.length > 1 && (
        <div className="dsp-dots" role="tablist" aria-label="Carousel pages">
          {items.map((_, i) => (
            <button
              key={i}
              role="tab"
              aria-selected={i === index}
              aria-label={`Page ${i + 1}`}
              onClick={() => scrollTo(i)}
              className={`dsp-dot ${i === index ? "active" : ""}`}
            />
          ))}
        </div>
      )}
      {!reduced() && items.length > 1 && (
        <div className="dsp-flex dsp-justify-between dsp-absolute dsp-inset-0 dsp-p-4 dsp-pointer-events-none">
          <button
            onClick={() => scrollTo((index - 1 + items.length) % items.length)}
            className="dsp-pointer-events-auto dsp-flex dsp-items-center dsp-justify-center dsp-w-12 dsp-h-12 dsp-rounded-xl dsp-panel dsp-muted hover:dsp-fg"
            aria-label="Previous"
          >
            <ChevronLeft className="dsp-w-6 dsp-h-6" />
          </button>
          <button
            onClick={() => scrollTo((index + 1) % items.length)}
            className="dsp-pointer-events-auto dsp-flex dsp-items-center dsp-justify-center dsp-w-12 dsp-h-12 dsp-rounded-xl dsp-panel dsp-muted hover:dsp-fg"
            aria-label="Next"
          >
            <ChevronRight className="dsp-w-6 dsp-h-6" />
          </button>
        </div>
      )}
    </section>
  );
}

function FadeCarousel({ items, imageSrc, money, title }: CarouselProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduced() || items.length <= 1) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % items.length), 6000);
    return () => clearInterval(id);
  }, [items.length]);

  return (
    <section className="dsp-flex dsp-flex-col dsp-gap-3 dsp-relative" aria-label={title} style={{ minHeight: 320 }}>
      <h3 className="dsp-text-xl dsp-font-bold dsp-muted">{title}</h3>
      <div className="dsp-carousel fade dsp-flex-1 dsp-flex dsp-items-center dsp-justify-center" role="list">
        {items.map((item, i) => (
          <article
            key={item.image}
            data-active={i === index}
            className="dsp-flex dsp-flex-col dsp-items-center dsp-gap-2 dsp-p-6 dsp-card dsp-w-full dsp-max-w-md"
            role="listitem"
          >
            <Photo src={imageSrc(item.image)} name={item.name} className="dsp-w-full aspect-square max-w-[240px]" />
            <p className="dsp-text-center dsp-text-3xl dsp-font-bold">{money(item.price)}</p>
            {item.was > item.price && (
              <p className="dsp-text-center dsp-faint line-through dsp-text-xl">{money(item.was)}</p>
            )}
            <p className="dsp-text-center dsp-muted truncate max-w-[240px]">{item.name}</p>
          </article>
        ))}
      </div>
      {items.length > 1 && (
        <div className="dsp-dots" role="tablist" aria-label="Carousel pages">
          {items.map((_, i) => (
            <button
              key={i}
              role="tab"
              aria-selected={i === index}
              aria-label={`Page ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`dsp-dot ${i === index ? "active" : ""}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function CoverFlowCarousel({ items, imageSrc, money, title }: CarouselProps) {
  const [index, setIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced() || items.length <= 1) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % items.length), 7000);
    return () => clearInterval(id);
  }, [items.length]);

  const scrollTo = (i: number) => {
    setIndex(i);
    const track = trackRef.current;
    if (!track) return;
    const child = track.children[i] as HTMLElement;
    if (child) {
      track.scrollTo({ left: child.offsetLeft - track.clientWidth / 2 + child.clientWidth / 2, behavior: reduced() ? "instant" : "smooth" });
    }
  };

  return (
    <section className="dsp-flex dsp-flex-col dsp-gap-3" aria-label={title}>
      <h3 className="dsp-text-xl dsp-font-bold dsp-muted">{title}</h3>
      <div className="dsp-carousel coverflow dsp-overflow-hidden" role="list" ref={trackRef}>
        {items.map((item, i) => (
          <article
            key={item.image}
            data-active={i === index}
            className="dsp-flex dsp-flex-col dsp-items-center dsp-gap-2 dsp-p-4 dsp-card"
            role="listitem"
            onClick={() => scrollTo(i)}
          >
            <Photo src={imageSrc(item.image)} name={item.name} className="dsp-w-full aspect-square max-w-[220px]" />
            <p className="dsp-text-center dsp-text-2xl dsp-font-bold">{money(item.price)}</p>
            {item.was > item.price && (
              <p className="dsp-text-center dsp-faint line-through dsp-text-lg">{money(item.was)}</p>
            )}
            <p className="dsp-text-center dsp-muted truncate max-w-[220px]">{item.name}</p>
          </article>
        ))}
      </div>
      {items.length > 1 && (
        <div className="dsp-dots" role="tablist" aria-label="Carousel pages">
          {items.map((_, i) => (
            <button
              key={i}
              role="tab"
              aria-selected={i === index}
              aria-label={`Page ${i + 1}`}
              onClick={() => scrollTo(i)}
              className={`dsp-dot ${i === index ? "active" : ""}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function WallCarousel({ items, imageSrc, money, title }: CarouselProps) {
  return (
    <section className="dsp-flex dsp-flex-col dsp-gap-3" aria-label={title}>
      <h3 className="dsp-text-xl dsp-font-bold dsp-muted">{title}</h3>
      <div className="dsp-carousel wall dsp-flex-1 dsp-overflow-y-auto dsp-p-2" role="list">
        {items.map((item) => (
          <article key={item.image} className="dsp-flex dsp-flex-col dsp-items-center dsp-gap-2 dsp-p-3 dsp-card dsp-rounded-xl" role="listitem">
            <Photo src={imageSrc(item.image)} name={item.name} className="dsp-w-full aspect-square" />
            <p className="dsp-text-center dsp-text-xl dsp-font-bold">{money(item.price)}</p>
            {item.was > item.price && (
              <p className="dsp-text-center dsp-faint line-through dsp-text-base">{money(item.was)}</p>
            )}
            <p className="dsp-text-center dsp-muted truncate text-sm">{item.name}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

const carouselMap: Record<DisplayCarousel, React.FC<CarouselProps>> = {
  slide: SlideCarousel,
  fade: FadeCarousel,
  coverflow: CoverFlowCarousel,
  wall: WallCarousel,
};

export function ProductCarousel({ items, imageSrc, money, title, variant = "slide" }: CarouselProps) {
  const Component = carouselMap[variant] ?? SlideCarousel;
  return <Component items={items} imageSrc={imageSrc} money={money} title={title} />;
}