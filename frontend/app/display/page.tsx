"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import QRCode from "qrcode";
import { DISPLAY_CHANNEL, type DisplayState } from "@/lib/display";
import { useTranslation } from "@/components/I18nProvider";

type ShowcaseItem = { name: string; image: string; price: number; was: number };

// What /api/display/showcase returns: idle-screen products plus the shop's
// branding and the banner that is live right now (if any).
type ShowcaseData = {
  items: ShowcaseItem[];
  symbol?: string;
  brand?: { color: string | null; logo: string | null };
  whatsapp?: string | null;
  receiptQr?: boolean;
  // Standing template from Settings; a live banner's theme overrides it.
  defaultTheme?: string | null;
  banner?: { id: number; title: string; subtitle: string | null; theme: string | null } | null;
};

// Background a live banner's `theme` forces on the whole screen. Ids match
// DISPLAY_TEMPLATES (lib/display.ts) and THEMES (backend routes/banners.js).
// All stay dark enough for the screen's white text.
const THEME_BG: Record<string, string> = {
  classic: "bg-[var(--green-950)]",
  glass: "bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950",
  "glass-sunset": "bg-gradient-to-br from-orange-950 via-rose-950 to-purple-950",
  "glass-pearl": "bg-gradient-to-br from-zinc-600 via-zinc-800 to-zinc-900",
  "glass-festive": "bg-gradient-to-br from-red-950 via-emerald-950 to-red-950",
  "glass-blackfriday": "bg-gradient-to-br from-neutral-950 via-black to-neutral-900",
};

// A product photo, or the item's initial when it has none (or it fails to load).
function Photo({ src, name, className }: { src: string | null; name: string; className: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span aria-hidden="true" className={`flex items-center justify-center rounded-xl bg-white/10 text-5xl font-semibold text-white/40 ${className}`}>
        {name.trim().charAt(0).toUpperCase()}
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={name} onError={() => setFailed(true)} className={`rounded-xl bg-white object-contain ${className}`} />;
}

// Second-screen display for the customer. Mirrors the cashier's cart via
// BroadcastChannel (same browser, same machine) — open it from POS Checkout
// and drag the window to the customer-facing monitor.
export default function CustomerDisplay() {
  const [s, setS] = useState<DisplayState | null>(null);
  const { t } = useTranslation();

  const [link, setLink] = useState<"local" | "connecting" | "live" | "offline" | "invalid">("local");

  // Same-browser window: instant updates over BroadcastChannel.
  useEffect(() => {
    const ch = new BroadcastChannel(DISPLAY_CHANNEL);
    ch.onmessage = (e: MessageEvent<DisplayState>) => setS(e.data);
    return () => ch.close();
  }, []);

  // Another device (phone / tablet / other PC): /display?key=… polls the
  // server once a second; an unchanged cart costs a few bytes.
  useEffect(() => {
    const key = new URLSearchParams(window.location.search).get("key");
    if (!key) return;
    const viewer = Math.random().toString(36).slice(2, 10);
    let since = 0;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    setLink("connecting");
    async function tick() {
      try {
        const res = await fetch(`/api/display/state?key=${encodeURIComponent(key!)}&since=${since}&v=${viewer}`, { cache: "no-store" });
        if (res.status === 403) {
          setLink("invalid");
          return; // wrong link — stop polling
        }
        if (!res.ok) throw new Error(String(res.status));
        const d = (await res.json()) as { seq: number; changed: boolean; state?: DisplayState | null };
        since = d.seq;
        if (d.changed) setS(d.state ?? null);
        setLink("live");
      } catch {
        setLink("offline");
      }
      if (!stopped) timer = setTimeout(tick, 1000);
    }
    tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, []);

  const [qr, setQr] = useState<string | null>(null);
  const upiUri = s?.upiUri ?? null;
  useEffect(() => {
    let cancelled = false;
    if (!upiUri) {
      setQr(null);
      return;
    }
    QRCode.toDataURL(upiUri, { margin: 1, width: 480, errorCorrectionLevel: "M" })
      .then((d) => !cancelled && setQr(d))
      .catch(() => !cancelled && setQr(null));
    return () => {
      cancelled = true;
    };
  }, [upiUri]);

  // The QR may include a previous balance, so show the exact amount it encodes.
  const qrAmount = upiUri ? Number(new URLSearchParams(upiUri.split("?")[1] ?? "").get("am")) || (s?.total ?? 0) : 0;

  // Idle screen: rotate through the shop's own product photos, offers first.
  // Also where the shop branding and the live banner come from — refetched
  // every 30s so a banner starting or ending appears without a reload.
  const [showcase, setShowcase] = useState<ShowcaseItem[]>([]);
  const [slide, setSlide] = useState(0);
  const [shopSymbol, setShopSymbol] = useState("");
  const [brand, setBrand] = useState<{ color: string | null; logo: string | null }>({ color: null, logo: null });
  const [whatsapp, setWhatsapp] = useState<string | null>(null);
  const [defaultTheme, setDefaultTheme] = useState<string | null>(null);
  const [banner, setBanner] = useState<ShowcaseData["banner"]>(null);

  // Read the link key once mounted; "" means the same-browser window.
  const key = useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("key") ?? "",
    () => null,
  );
  const keyQuery = key ? `?key=${encodeURIComponent(key)}` : "";
  const imageSrc = (file: string | null) => (file && key !== null ? `/api/display/image/${file}${keyQuery}` : null);

  const linesNow = s?.lines ?? [];
  const idle = !s || (linesNow.length === 0 && !s.thankYou);

  // The line the cashier touched last: a new product, or a raised quantity.
  // Adjusted during render (React's "state derived from props" pattern) —
  // an effect doing this trips react-hooks/set-state-in-effect.
  const [lastId, setLastId] = useState<number | null>(null);
  const [seen, setSeen] = useState<Map<number, number>>(new Map());
  const seenDiffers = linesNow.some((l) => (seen.get(l.id) ?? 0) !== l.qty) || seen.size !== linesNow.length;
  if (seenDiffers) {
    const bumped = linesNow.filter((l) => l.qty > (seen.get(l.id) ?? 0)).pop();
    setSeen(new Map(linesNow.map((l) => [l.id, l.qty])));
    if (bumped) setLastId(bumped.id);
  }
  const featured = s?.lines.find((l) => l.id === lastId) ?? s?.lines[s.lines.length - 1];

  // Keep the newest line visible on a long bill.
  const activeRow = useRef<HTMLLIElement>(null);
  useEffect(() => {
    // Braces matter: newer browsers return a Promise here, which is not a cleanup function.
    activeRow.current?.scrollIntoView({ block: "nearest" });
  }, [s, lastId]);

  useEffect(() => {
    if (key === null) return;
    let cancelled = false;
    const load = () =>
      fetch(`/api/display/showcase${keyQuery}`)
        .then((r) => (r.ok ? r.json() : { items: [] }))
        .then((d: ShowcaseData) => {
          if (cancelled) return;
          setShowcase(d.items ?? []);
          setShopSymbol(d.symbol ?? "");
          setBrand(d.brand ?? { color: null, logo: null });
          setWhatsapp(d.whatsapp ?? null);
          setDefaultTheme(d.defaultTheme ?? null);
          setBanner(d.banner ?? null);
        })
        .catch(() => {});
    load();
    const refresh = setInterval(load, 30_000); // a banner flips on/off by the clock
    const rotate = setInterval(() => setSlide((n) => n + 1), 6000);
    return () => {
      cancelled = true;
      clearInterval(refresh);
      clearInterval(rotate);
    };
  }, [key, keyQuery]);
  const promo = showcase.length ? showcase[slide % showcase.length] : null;

  const symbol = s?.symbol || shopSymbol;
  const money = (n: number) =>
    `${symbol} ${symbol === "KSh" ? n.toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : n.toFixed(2)}`;
  const savings = s ? s.discount + s.lines.reduce((sum, l) => sum + Math.max(0, l.was - l.price) * l.qty, 0) : 0;

  // While a banner is live its theme restyles the whole screen; otherwise the
  // standing template from Settings (null = classic green). "glass-brand"
  // tints the glass with the shop's brand colour.
  const theme = banner?.theme ?? defaultTheme ?? "classic";
  const bgClass = THEME_BG[theme] ?? THEME_BG.classic;
  const brandTint =
    theme === "glass-brand" && brand.color
      ? { backgroundImage: `linear-gradient(135deg, ${brand.color}26 0%, transparent 55%), linear-gradient(135deg, #02160b 0%, ${brand.color}1f 100%)` }
      : undefined;

  return (
    <main className={`flex h-dvh flex-col overflow-hidden p-4 text-white sm:p-8 ${bgClass}`} style={brandTint}>
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {brand.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/display/image/${brand.logo}${keyQuery}`}
              alt=""
              className="h-9 w-9 shrink-0 rounded-lg bg-white object-contain p-0.5"
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          )}
          <h1 className="truncate text-2xl font-semibold tracking-tight">{s?.shopName || t("display.welcome")}</h1>
        </div>
        <p className="shrink-0 text-sm text-white/60">
          {link === "offline" && <span className="mr-3 text-amber-300">{t("display.reconnecting")}</span>}
          {new Date().toLocaleDateString(s?.vat ? "en-KE" : undefined)}
        </p>
      </header>

      {/* Timed banner ("Happy hour 5-7pm") — only while lib/banners.js says it is live. */}
      {banner && (
        <div role="status" className="mt-3 flex flex-col items-center gap-0.5 rounded-2xl bg-white/10 px-4 py-2.5 text-center ring-1 ring-white/20 backdrop-blur-sm">
          <p className="text-lg font-semibold tracking-tight sm:text-xl">{banner.title}</p>
          {banner.subtitle && <p className="text-sm text-white/70">{banner.subtitle}</p>}
        </div>
      )}

      {link === "invalid" && (
        <div role="alert" className="flex flex-1 items-center justify-center text-center">
          <p className="max-w-md text-2xl text-white/80">{t("display.invalidLink")}</p>
        </div>
      )}

      {link === "invalid" ? null : s?.thankYou ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-5xl font-semibold tracking-tight">{t("display.thankYou")}</p>
          <p className="text-lg text-white/70">{t("display.visitAgain")}</p>
        </div>
      ) : upiUri ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <p className="text-2xl text-white/70">{t("display.scanToPay")}</p>
          <p className="tabular text-6xl font-semibold tracking-[-0.03em]">{money(qrAmount)}</p>
          <div className="rounded-3xl bg-white p-5">
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt={t("display.qrPaymentAlt", { amount: money(qrAmount) })} width={320} height={320} />
            ) : (
              <div className="h-80 w-80 animate-pulse rounded bg-neutral-200" />
            )}
          </div>
          <p className="text-sm text-white/60">{t("display.amountPrefilled")}</p>
        </div>
      ) : idle ? (
        promo ? (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 pt-4 text-center">
            <Photo key={promo.image} src={imageSrc(promo.image)} name={promo.name} className="min-h-0 w-full max-w-3xl flex-1" />
            {promo.was > promo.price && (
              <span className="rounded-full bg-amber-300 px-4 py-1 text-lg font-semibold text-neutral-900">{t("display.offer")}</span>
            )}
            <p className="text-3xl font-semibold sm:text-4xl">{promo.name}</p>
            {symbol && (
              <p className="tabular text-3xl">
                {promo.was > promo.price && <s className="mr-3 text-white/50">{money(promo.was)}</s>}
                {money(promo.price)}
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center text-center">
            <p className="text-3xl text-white/70">{t("display.hello")}</p>
          </div>
        )
      ) : (
        <div className="mt-4 flex min-h-0 flex-1 flex-col gap-4 landscape:flex-row landscape:gap-8">
          {/* M-Pesa: the customer is told to check their phone the moment the
              cashier picks the method, and celebrations when the server has
              confirmed Safaricom's callback (never before). */}
          {s!.mpesa === "waiting" && (
            <p role="status" className="rounded-2xl bg-amber-300 px-4 py-3 text-center text-xl font-semibold text-neutral-900 sm:text-2xl">
              {t("display.mpesaCheckPhone")}
            </p>
          )}
          {s!.mpesa === "paid" && (
            <p role="status" className="rounded-2xl bg-emerald-400 px-4 py-3 text-center text-xl font-semibold text-neutral-900 sm:text-2xl">
              {t("display.mpesaPaid")}
            </p>
          )}
          {featured && (
            <section aria-label={t("display.justAdded")} className="flex min-h-0 flex-[2] flex-col rounded-3xl bg-white/5 p-4 landscape:flex-1 sm:p-6">
              <p className="text-sm uppercase tracking-widest text-white/50">{t("display.justAdded")}</p>
              <Photo key={featured.id} src={imageSrc(featured.image)} name={featured.name} className="my-3 min-h-0 w-full flex-1" />
              <p className="line-clamp-2 text-2xl font-semibold sm:text-4xl">{featured.name}</p>
              <p className="tabular mt-1 text-xl sm:text-2xl">
                {featured.was > featured.price && <s className="mr-3 text-white/50">{money(featured.was)}</s>}
                {money(featured.price)}
                <span className="text-white/60"> × {featured.qty}{featured.unit ? ` ${featured.unit}` : ""}</span>
              </p>
            </section>
          )}
          <div className="flex min-h-0 flex-[3] flex-col gap-3 landscape:flex-[1.2]">
            <p className="text-sm text-white/50">{t("display.itemCount", { count: s!.lines.length })}</p>
            <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto" aria-label={t("display.items")}>
              {s!.lines.map((l) => (
                <li key={l.id} ref={l.id === featured?.id ? activeRow : undefined} className={`flex items-center gap-3 rounded-lg px-2 py-2 ${l.id === featured?.id ? "bg-white/10" : ""}`}>
                  <Photo src={imageSrc(l.image)} name={l.name} className="h-14 w-14 shrink-0 text-xl" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-lg">{l.name}</span>
                    <span className="tabular block text-sm text-white/60">{l.qty}{l.unit ? ` ${l.unit}` : ""} × {money(l.price)}</span>
                  </span>
                  <span className="tabular text-right text-lg font-medium">{money(l.total)}</span>
                </li>
              ))}
            </ul>
            <footer className="rounded-2xl bg-white/10 p-4 sm:p-6">
              {s!.discount > 0 && (
                <p className="tabular flex justify-between text-lg text-white/70">
                  <span>{t("display.discount")}</span>
                  <span>- {money(s!.discount)}</span>
                </p>
              )}
              {savings > 0.005 && (
                <p className="tabular flex justify-between text-lg text-amber-300">
                  <span>{t("display.youSave")}</span>
                  <span>{money(savings)}</span>
                </p>
              )}
              {s!.tax > 0 && (
                <p className="tabular flex justify-between text-lg text-white/70">
                  <span>{t(s!.vat ? "display.vatIncluded" : "display.gstIncluded")}</span>
                  <span>{money(s!.tax)}</span>
                </p>
              )}
              <p className="tabular mt-1 flex flex-wrap justify-between gap-x-4 text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
                <span>{t("display.total")}</span>
                <span className="ml-auto">{money(s!.total)}</span>
              </p>
            </footer>
          </div>
        </div>
      )}
    </main>
  );
}
