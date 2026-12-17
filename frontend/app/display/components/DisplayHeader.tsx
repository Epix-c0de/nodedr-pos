"use client";

interface Props {
  shopName: string;
  tagline?: string | null;
  /** Right-hand status pill, e.g. "Till #02 · Idle Showcase". */
  status: string;
  brand?: { color: string | null; logo: string | null };
  imageSrc?: (file: string | null) => string | null;
  className?: string;
  /** Classes on the logo box — themes restyle it (christmas rounds it, …). */
  logoClassName?: string;
  /** aria-label for the status dot ("Sale complete", "M-Pesa paid", …). */
  dotLabel?: string;
}

/**
 * The store brand header from the reference: logo box, shop name with its
 * tagline, and a status pill with a live green dot.
 *
 * The logo falls back to the reference's three-rect mark, recoloured from
 * theme tokens rather than the classic palette's hardcoded hex values.
 */
export function DisplayHeader({
  shopName,
  tagline,
  status,
  brand,
  imageSrc,
  className = "",
  logoClassName = "",
  dotLabel = "Live showcase active",
}: Props) {
  const logo = brand?.logo && imageSrc ? imageSrc(brand.logo) : null;

  return (
    <header className={`flex items-center justify-between gap-gutter-md px-gutter-xs ${className}`}>
      <div className="flex items-center gap-gutter-md">
        <div
          className={`w-11 h-11 rounded flex items-center justify-center border border-light-primary overflow-hidden bg-light-primary ${logoClassName}`}
          style={brand?.color ? { backgroundColor: brand.color } : undefined}
          aria-hidden="true"
        >
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" className="h-full w-full object-cover" />
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="3" y="3" width="8" height="8" rx="1.5" fill="var(--color-light-on-primary)" />
              <rect x="13" y="3" width="8" height="8" rx="4" fill="var(--color-light-secondary)" />
              <rect x="3" y="13" width="18" height="8" rx="1.5" fill="var(--color-light-on-primary-container)" />
            </svg>
          )}
        </div>
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">{shopName}</h1>
          {tagline && (
            <p className="font-body text-body-md text-light-on-surface-variant">{tagline}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded-full">
        <span
          className="inline-block w-2.5 h-2.5 rounded-full bg-success"
          role="status"
          aria-label={dotLabel}
        />
        <span className="font-label text-label-sm text-light-on-surface-variant">{status}</span>
      </div>
    </header>
  );
}
