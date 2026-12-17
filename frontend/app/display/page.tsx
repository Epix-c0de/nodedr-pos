"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { DISPLAY_CHANNEL, type DisplayState, type DisplayTemplate, isDisplayTemplate, resolveSeasonalTemplate } from "@/lib/display";
import { getTheme, themeClass } from "./themes";
import type { ShowcaseItem, BannerInfo, DisplaySettings } from "./themes/types";
import "./display.css";

// What /api/display/showcase returns.
type ShowcaseData = {
  items: ShowcaseItem[];
  shopName?: string;
  symbol?: string;
  brand?: { color: string | null; logo: string | null };
  whatsapp?: string | null;
  receiptQr?: boolean;
  defaultTheme?: string | null;
  banner?: BannerInfo | null;
  // New v2 fields
  tagline?: string | null;
  darkMode?: boolean;
  tillNumber?: string | null;
  tickerMessages?: string[] | null;
  tickerSpeed?: string | null;
  tickerPause?: boolean;
  mpesaCarouselMode?: string | null;
  mpesaProducts?: number[] | null;
  mpesaHeading?: string | null;
  thankYouMessage?: string | null;
  seasonalAuto?: boolean;
};

export default function CustomerDisplay() {
  const [s, setS] = useState<DisplayState | null>(null);
  const [link, setLink] = useState<"local" | "connecting" | "live" | "offline" | "invalid">("local");

  // Same-browser window via BroadcastChannel.
  useEffect(() => {
    const ch = new BroadcastChannel(DISPLAY_CHANNEL);
    ch.onmessage = (e: MessageEvent<DisplayState>) => setS(e.data);
    return () => ch.close();
  }, []);

  // Remote device via polling.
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
        if (res.status === 403) { setLink("invalid"); return; }
        if (!res.ok) throw new Error(String(res.status));
        const d = await res.json() as { seq: number; changed: boolean; state?: DisplayState | null };
        since = d.seq;
        if (d.changed) setS(d.state ?? null);
        setLink("live");
      } catch { setLink("offline"); }
      if (!stopped) timer = setTimeout(tick, 1000);
    }
    tick();
    return () => { stopped = true; clearTimeout(timer); };
  }, []);

  // Showcase + settings (refetch every 30 s so banners flip on/off).
  const [showcase, setShowcase] = useState<ShowcaseItem[] | null>(null);
  const [shopSymbol, setShopSymbol] = useState("");
  const [showcaseShopName, setShowcaseShopName] = useState("");
  const [brand, setBrand] = useState<{ color: string | null; logo: string | null }>({ color: null, logo: null });
  const [banner, setBanner] = useState<BannerInfo | null>(null);
  const [rawTheme, setRawTheme] = useState<DisplayTemplate>("classic");
  const [dspSettings, setDspSettings] = useState<DisplaySettings>({
    tagline: null, darkMode: false, tillNumber: null,
    tickerMessages: [], tickerSpeed: "normal", tickerPause: true,
    mpesaCarouselMode: "showcase", mpesaProducts: [], mpesaHeading: null,
    thankYouMessage: null, receiptQr: true, whatsapp: null,
  });
  const [seasonalAuto, setSeasonalAuto] = useState(true);

  const key = useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("key") ?? "",
    () => null,
  );
  const keyQuery = key ? `?key=${encodeURIComponent(key)}` : "";
  const imageSrc = (file: string | null) => (file && key !== null ? `/api/display/image/${file}${keyQuery}` : null);

  useEffect(() => {
    if (key === null) return;
    let cancelled = false;
    const load = () =>
      fetch(`/api/display/showcase${keyQuery}`)
        .then((r) => (r.ok ? r.json() : ({} as ShowcaseData)))
        .then((d: ShowcaseData) => {
          if (cancelled) return;
          setShowcase(d.items ?? []);
          setShopSymbol(d.symbol ?? "");
          setShowcaseShopName(d.shopName ?? "");
          setBrand(d.brand ?? { color: null, logo: null });
          setBanner(d.banner ?? null);
          setRawTheme((d.defaultTheme as DisplayTemplate) ?? "classic");
          setSeasonalAuto(d.seasonalAuto !== false);
          setDspSettings({
            tagline: d.tagline ?? null,
            darkMode: d.darkMode ?? false,
            tillNumber: d.tillNumber ?? null,
            tickerMessages: d.tickerMessages ?? [],
            tickerSpeed: d.tickerSpeed ?? "normal",
            tickerPause: d.tickerPause !== false,
            mpesaCarouselMode: d.mpesaCarouselMode ?? "showcase",
            mpesaProducts: d.mpesaProducts ?? [],
            mpesaHeading: d.mpesaHeading ?? null,
            thankYouMessage: d.thankYouMessage ?? null,
            receiptQr: d.receiptQr !== false,
            whatsapp: d.whatsapp ?? null,
          });
        })
        .catch(() => {});
    load();
    const refresh = setInterval(load, 30_000);
    return () => { cancelled = true; clearInterval(refresh); };
  }, [key, keyQuery]);

  // Resolve the active look: a live banner's explicit theme wins, then the
  // seasonal auto-switch, then the standing template.
  const activeTheme =
    banner?.theme && isDisplayTemplate(banner.theme)
      ? banner.theme
      : resolveSeasonalTemplate(rawTheme, seasonalAuto);
  const theme = getTheme(activeTheme);

  const symbol = s?.symbol || shopSymbol;
  const money = (n: number) =>
    `${symbol} ${n.toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const shopName = s?.shopName || showcaseShopName;

  const sharedProps = {
    state: s ?? { shopName: "", symbol, lines: [], subtotal: 0, discount: 0, tax: 0, total: 0 },
    showcase: showcase ?? [],
    banner: banner ?? null,
    brand,
    symbol,
    money,
    imageSrc,
    shopName,
    settings: dspSettings,
    keyQuery,
  };

  // Invalid link
  if (link === "invalid") {
    return (
      <DisplayRoot theme={activeTheme} dark={dspSettings.darkMode}>
        <main className="flex h-dvh items-center justify-center bg-light-surface text-light-on-surface p-8 text-center">
          <p className="text-title-lg text-light-on-surface-variant">
            This display link is not valid. Open it again from the POS &quot;Customer Display&quot; button.
          </p>
        </main>
      </DisplayRoot>
    );
  }

  const idle = !s || (s.lines.length === 0 && !s.thankYou);

  // Thank-you
  if (s?.thankYou) {
    return (
      <DisplayRoot theme={activeTheme} dark={dspSettings.darkMode}>
        <theme.ThankYou {...sharedProps} />
      </DisplayRoot>
    );
  }

  // M-Pesa waiting, confirmed or rejected — the screen shows the matching panel
  if (s?.mpesa === "waiting" || s?.mpesa === "paid" || s?.mpesa === "failed") {
    return (
      <DisplayRoot theme={activeTheme} dark={dspSettings.darkMode}>
        <theme.Mpesa {...sharedProps} />
      </DisplayRoot>
    );
  }

  // Active cart
  if (!idle) {
    return (
      <DisplayRoot theme={activeTheme} dark={dspSettings.darkMode}>
        <theme.Checkout {...sharedProps} />
      </DisplayRoot>
    );
  }

  // Idle showcase
  return (
    <DisplayRoot theme={activeTheme} dark={dspSettings.darkMode}>
      <theme.Idle {...sharedProps} />
    </DisplayRoot>
  );
}

/**
 * Every screen is wrapped so tokens.css can scope the active palette
 * (.dsp-theme-*) and display.css can scope display-only overrides
 * (.dsp-root) without either leaking into the POS.
 *
 * `dark` comes from Settings → Customer display → Dark mode; the
 * `dark:` variant (see tokens.css) matches this class.
 */
function DisplayRoot({
  theme,
  dark,
  children,
}: {
  theme: string;
  dark: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`dsp-root ${themeClass(theme)}${dark ? " dark" : ""} bg-light-surface text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface`}
    >
      {children}
    </div>
  );
}

