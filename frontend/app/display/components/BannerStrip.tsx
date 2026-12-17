import type { BannerInfo } from "../themes/types";

interface Props {
  banner: BannerInfo;
  className?: string;
}

/**
 * The live promotional banner (reference: COMPONENT banner-info).
 *
 * Present on idle, checkout and thank-you whenever a timed banner is
 * running. Token classes only, so it repaints with the active theme.
 */
export function BannerStrip({ banner, className = "" }: Props) {
  return (
    <div
      role="region"
      aria-label="Live promotional banner"
      className={`w-full flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md bg-light-primary-container text-light-on-primary-container rounded border border-light-primary ${className}`}
    >
      <div className="flex items-center gap-gutter-md">
        <span className="material-symbols-outlined text-light-on-primary" aria-hidden="true">
          campaign
        </span>
        <div className="flex flex-wrap items-baseline gap-gutter-sm">
          <h2 className="font-title text-title-md text-light-on-primary">{banner.title}</h2>
          {banner.subtitle && (
            <p className="font-body text-body-md text-light-on-primary-container">
              {banner.subtitle}
            </p>
          )}
        </div>
      </div>
      <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-light-primary text-light-on-primary rounded-full">
        LIVE NOW
      </span>
    </div>
  );
}
