import type { DisplayState } from "@/lib/display";

export interface ShowcaseItem {
  id?: number;
  name: string;
  image: string | null;
  price: number;
  was: number;
  // Optional shelf-label details (see /api/display/showcase).
  category?: string | null;
  unit?: string | null;
}

export interface BannerInfo {
  id: number;
  title: string;
  subtitle: string | null;
  theme: string | null;
}

export interface DisplaySettings {
  tagline: string | null;
  darkMode: boolean;
  tillNumber: string | null;
  tickerMessages: string[];
  tickerSpeed: string;
  tickerPause: boolean;
  mpesaCarouselMode: string;
  mpesaProducts: number[];
  mpesaHeading: string | null;
  thankYouMessage: string | null;
  // Thank-you screen extras (Settings → Customer display).
  receiptQr: boolean;
  whatsapp: string | null;
}

export interface DisplayProps {
  state: DisplayState;
  showcase: ShowcaseItem[];
  banner: BannerInfo | null;
  brand: { color: string | null; logo: string | null };
  symbol: string;
  money: (n: number) => string;
  imageSrc: (file: string | null) => string | null;
  shopName: string;
  settings: DisplaySettings;
  keyQuery: string;
}

export type ThemeModule = {
  Idle: React.ComponentType<DisplayProps>;
  Checkout: React.ComponentType<DisplayProps>;
  ThankYou: React.ComponentType<DisplayProps>;
  Mpesa: React.ComponentType<DisplayProps>;
};
