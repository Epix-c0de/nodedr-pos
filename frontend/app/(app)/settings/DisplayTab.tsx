"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { GripVertical, Plus, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { Select } from "@/components/ui/Select";
import { Toggle } from "@/components/ui/Toggle";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Bits";
import { useToast } from "@/components/Toast";
import { usePasswordConfirm } from "@/components/PasswordConfirm";
import { useTranslation } from "@/components/I18nProvider";
import { api, describeApiError } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { DISPLAY_TEMPLATES } from "@/lib/display";
import type { ShopSettings } from "@/lib/types";

interface Banner {
  id: number;
  title: string;
  subtitle: string | null;
  startTime: string;
  endTime: string;
  days: string;
  startDate: string | null;
  endDate: string | null;
  theme: string | null;
  active: boolean;
}

const DAYS = ["0", "1", "2", "3", "4", "5", "6"] as const;

function isBannerLive(b: Banner): boolean {
  if (!b.active) return false;
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const clock = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const overnight = b.endTime < b.startTime;
  const startDay = overnight && clock < b.endTime ? new Date(now.getTime() - 86400000) : now;
  const startKey = `${startDay.getFullYear()}-${pad(startDay.getMonth() + 1)}-${pad(startDay.getDate())}`;
  if (!b.days.includes(String(startDay.getDay()))) return false;
  if (b.startDate && startKey < b.startDate) return false;
  if (b.endDate && startKey > b.endDate) return false;
  return overnight ? clock >= b.startTime || clock < b.endTime : clock >= b.startTime && clock < b.endTime;
}

export function DisplayTab({ settings }: { settings: ShopSettings }) {
  const { t } = useTranslation();
  const { show } = useToast();
  const qc = useQueryClient();
  const { withPasswordConfirm } = usePasswordConfirm();

  // ── Card 1: Brand + template ──────────────────────────────────────────────
  const [color, setColor] = useState(settings.brandColor ?? "#0a7f3f");
  const [colorSet, setColorSet] = useState(Boolean(settings.brandColor));
  const [standingTheme, setStandingTheme] = useState(settings.displayTheme ?? "classic");
  const [tagline, setTagline] = useState(settings.displayTagline ?? "");
  const [tillNumber, setTillNumber] = useState(settings.displayTillNumber ?? "");
  const [darkMode, setDarkMode] = useState(settings.displayDarkMode ?? false);
  const [seasonalAuto, setSeasonalAuto] = useState(settings.displaySeasonalAuto !== false);

  // ── Card 2: Ticker ────────────────────────────────────────────────────────
  const parseMessages = (raw: string | null): string[] => {
    try { return raw ? JSON.parse(raw) : []; } catch { return []; }
  };
  const [tickerMessages, setTickerMessages] = useState<string[]>(parseMessages(settings.displayTickerMessages ?? null));
  const [tickerDraft, setTickerDraft] = useState("");
  const [tickerSpeed, setTickerSpeed] = useState(settings.displayTickerSpeed ?? "normal");
  const [tickerPause, setTickerPause] = useState(settings.displayTickerPause !== false);

  // ── Card 3: Receipt + WhatsApp ────────────────────────────────────────────
  const [whatsapp, setWhatsapp] = useState(settings.displayWhatsapp ?? "");
  const [receiptQr, setReceiptQr] = useState(settings.displayReceiptQr);
  const [thankYouMessage, setThankYouMessage] = useState(settings.displayThankYouMessage ?? "");

  // ── Card 4: M-Pesa waiting carousel ──────────────────────────────────────
  const [mpesaMode, setMpesaMode] = useState(settings.displayMpesaCarouselMode ?? "showcase");
  const [mpesaHeading, setMpesaHeading] = useState(settings.displayMpesaHeading ?? "");

  const save = useMutation({
    mutationFn: () =>
      withPasswordConfirm(t("dspSettings.confirmSave"), (confirmPassword) =>
        api.put("/settings", {
          brandColor: colorSet ? color : null,
          displayWhatsapp: whatsapp.trim() || null,
          displayReceiptQr: receiptQr,
          displayTheme: standingTheme === "classic" ? null : standingTheme,
          displayTagline: tagline.trim() || null,
          displayTillNumber: tillNumber.trim() || null,
          displayDarkMode: darkMode,
          displaySeasonalAuto: seasonalAuto,
          displayTickerMessages: tickerMessages.length > 0 ? JSON.stringify(tickerMessages) : null,
          displayTickerSpeed: tickerSpeed,
          displayTickerPause: tickerPause,
          displayThankYouMessage: thankYouMessage.trim() || null,
          displayMpesaCarouselMode: mpesaMode,
          displayMpesaHeading: mpesaHeading.trim() || null,
          confirmPassword,
        }),
      ),
    onSuccess: (r) => {
      if (!r) return;
      qc.invalidateQueries({ queryKey: queryKeys.shopSettings });
      show(t("dspSettings.saved"), "success");
    },
    onError: (e) => show(describeApiError(e, t("dspSettings.saveFailed")), "error"),
  });

  const upload = useMutation({
    mutationFn: (image: string) =>
      withPasswordConfirm(t("dspSettings.confirmLogo"), (confirmPassword) =>
        api.put("/settings/logo", { image, confirmPassword }),
      ),
    onSuccess: (r) => {
      if (!r) return;
      qc.invalidateQueries({ queryKey: queryKeys.shopSettings });
      show(t("dspSettings.logoSaved"), "success");
    },
    onError: (e) => show(describeApiError(e, t("dspSettings.saveFailed")), "error"),
  });

  const removeLogo = useMutation({
    mutationFn: () =>
      withPasswordConfirm(t("dspSettings.confirmLogo"), (confirmPassword) =>
        api.delete("/settings/logo", { confirmPassword }),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.shopSettings }),
  });

  function pickLogo(file: File | undefined) {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => typeof r.result === "string" && upload.mutate(r.result);
    r.readAsDataURL(file);
  }

  function addTickerMessage() {
    const msg = tickerDraft.trim();
    if (!msg || tickerMessages.length >= 8) return;
    setTickerMessages((prev) => [...prev, msg]);
    setTickerDraft("");
  }

  // ── Banners ───────────────────────────────────────────────────────────────
  const { data: banners = [] } = useQuery({
    queryKey: ["banners"],
    queryFn: () => api.get<Banner[]>("/banners"),
    refetchInterval: 60_000,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["banners"] });
  const emptyForm = { title: "", subtitle: "", startTime: "17:00", endTime: "19:00", days: "0123456", startDate: "", endDate: "", theme: "" };
  const [form, setForm] = useState(emptyForm);

  const add = useMutation({
    mutationFn: () => api.post("/banners", { ...form, subtitle: form.subtitle || null, startDate: form.startDate || null, endDate: form.endDate || null, theme: form.theme || null }),
    onSuccess: () => { setForm(emptyForm); refresh(); },
    onError: (e) => show(describeApiError(e, t("dspSettings.saveFailed")), "error"),
  });
  const toggle = useMutation({ mutationFn: (b: Banner) => api.put(`/banners/${b.id}`, { active: !b.active }), onSuccess: refresh });
  const del = useMutation({ mutationFn: (id: number) => api.delete(`/banners/${id}`), onSuccess: refresh });
  const flipDay = (d: string) => setForm((f) => ({ ...f, days: f.days.includes(d) ? f.days.replace(d, "") : [...f.days, d].sort().join("") }));

  const darkModeThemes = ["blackfriday", "newyear"];
  const showDarkToggle = darkModeThemes.includes(standingTheme);

  return (
    <div className="flex max-w-2xl flex-col gap-6">

      {/* ── Card 1: Brand, template, logo ── */}
      <Card className="flex flex-col gap-5 p-6">
        <h2 className="text-base font-semibold">{t("dspSettings.brandTitle")}</h2>

        {/* Visual template picker */}
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">{t("dspSettings.standingTheme")}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {DISPLAY_TEMPLATES.map((tmpl) => (
              <button
                key={tmpl.id}
                type="button"
                onClick={() => setStandingTheme(tmpl.id)}
                className={`flex flex-col overflow-hidden rounded-xl border-2 text-left transition-all ${standingTheme === tmpl.id ? "border-primary shadow-sm" : "border-border hover:border-primary/40"}`}
              >
                {/* Colour swatch */}
                <div
                  className="h-12 w-full"
                  style={{ background: tmpl.previewBg }}
                  aria-hidden="true"
                />
                <div className="px-2 py-1.5">
                  <p className="text-xs font-medium text-foreground">{t(tmpl.labelKey)}</p>
                  {standingTheme === tmpl.id && (
                    <span className="text-[10px] font-semibold text-primary">Selected</span>
                  )}
                </div>
              </button>
            ))}
          </div>
          <p className="text-xs text-foreground-muted">{t("dspSettings.standingThemeHint")}</p>
        </div>

        {/* Dark mode (Black Friday + NYE only) */}
        {showDarkToggle && (
          <Toggle
            label={t("dspSettings.darkMode")}
            description={t("dspSettings.darkModeHint")}
            checked={darkMode}
            onChange={setDarkMode}
          />
        )}

        {/* Seasonal auto-switch */}
        <Toggle
          label={t("dspSettings.seasonalAuto")}
          description={t("dspSettings.seasonalAutoHint")}
          checked={seasonalAuto}
          onChange={setSeasonalAuto}
        />

        {/* Brand colour */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="brand-color" className="text-sm font-medium">{t("dspSettings.color")}</label>
          <div className="flex items-center gap-3">
            <input id="brand-color" type="color" value={color} onChange={(e) => { setColor(e.target.value); setColorSet(true); }} className="h-10 w-16 cursor-pointer rounded border border-border bg-surface" />
            <code className="text-xs text-foreground-muted">{colorSet ? color : "—"}</code>
            {colorSet && <Button type="button" variant="secondary" onClick={() => setColorSet(false)}>×</Button>}
          </div>
          <p className="text-xs text-foreground-muted">{t("dspSettings.colorHint")}</p>
        </div>

        {/* Tagline */}
        <Field label={t("dspSettings.tagline")} value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={120} placeholder={t("dspSettings.taglinePlaceholder")} />

        {/* Till number */}
        <Field label={t("dspSettings.tillNumber")} value={tillNumber} onChange={(e) => setTillNumber(e.target.value)} maxLength={30} placeholder="Till #01" />

        {/* Logo */}
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">{t("dspSettings.logo")}</p>
          <div className="flex flex-wrap items-center gap-3">
            {settings.logoFile && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/display/image/${settings.logoFile}`} alt="" className="h-14 w-14 rounded-lg border border-border bg-white object-contain p-1" />
            )}
            <label className="inline-flex cursor-pointer items-center rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
              {t("dspSettings.logoUpload")}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { pickLogo(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
            {settings.logoFile && <Button type="button" variant="secondary" onClick={() => removeLogo.mutate()}>{t("dspSettings.logoRemove")}</Button>}
          </div>
          <p className="text-xs text-foreground-muted">{t("dspSettings.logoHint")}</p>
        </div>

        <div className="pt-1">
          <Button onClick={() => save.mutate()} disabled={save.isPending}>{t("dspSettings.save")}</Button>
        </div>
      </Card>

      {/* ── Card 2: Scrolling ticker ── */}
      <Card className="flex flex-col gap-4 p-6">
        <h2 className="text-base font-semibold">{t("dspSettings.tickerTitle")}</h2>
        <p className="text-sm text-foreground-muted">{t("dspSettings.tickerDesc")}</p>

        {/* Message list */}
        {tickerMessages.length > 0 && (
          <ul className="flex flex-col gap-1.5">
            {tickerMessages.map((msg, i) => (
              <li key={i} className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm">
                <GripVertical className="h-4 w-4 shrink-0 text-foreground-muted" aria-hidden="true" />
                <span className="flex-1 truncate">{msg}</span>
                <button type="button" onClick={() => setTickerMessages((prev) => prev.filter((_, j) => j !== i))} className="text-foreground/40 hover:text-danger" aria-label={`Remove: ${msg}`}>
                  <X className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Add message */}
        {tickerMessages.length < 8 && (
          <div className="flex gap-2">
            <input
              type="text"
              value={tickerDraft}
              onChange={(e) => setTickerDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTickerMessage())}
              placeholder={t("dspSettings.tickerPlaceholder")}
              maxLength={120}
              className="flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              aria-label={t("dspSettings.tickerAddAria")}
            />
            <Button type="button" variant="secondary" onClick={addTickerMessage} disabled={!tickerDraft.trim()}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t("dspSettings.tickerAdd")}
            </Button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Select
            label={t("dspSettings.tickerSpeed")}
            value={tickerSpeed}
            onChange={(e) => setTickerSpeed(e.target.value)}
            options={[
              { value: "slow", label: t("dspSettings.tickerSlow") },
              { value: "normal", label: t("dspSettings.tickerNormal") },
              { value: "fast", label: t("dspSettings.tickerFast") },
            ]}
          />
          <div className="flex flex-col justify-end">
            <Toggle label={t("dspSettings.tickerPause")} checked={tickerPause} onChange={setTickerPause} />
          </div>
        </div>

        <div className="pt-1">
          <Button onClick={() => save.mutate()} disabled={save.isPending}>{t("dspSettings.save")}</Button>
        </div>
      </Card>

      {/* ── Card 3: Receipt + WhatsApp + thank-you ── */}
      <Card className="flex flex-col gap-4 p-6">
        <h2 className="text-base font-semibold">{t("dspSettings.receiptTitle")}</h2>
        <Toggle label={t("dspSettings.receiptQr")} description={t("dspSettings.receiptQrHint")} checked={receiptQr} onChange={setReceiptQr} />
        <div className="flex flex-col gap-1.5">
          <Field label={t("dspSettings.whatsapp")} value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} maxLength={30} placeholder="0712 345 678" inputMode="tel" />
          <p className="text-xs text-foreground-muted">{t("dspSettings.whatsappHint")}</p>
        </div>
        <Field
          label={t("dspSettings.thankYouMessage")}
          value={thankYouMessage}
          onChange={(e) => setThankYouMessage(e.target.value)}
          maxLength={160}
          placeholder={t("dspSettings.thankYouPlaceholder")}
        />
        <div className="pt-1">
          <Button onClick={() => save.mutate()} disabled={save.isPending}>{t("dspSettings.save")}</Button>
        </div>
      </Card>

      {/* ── Card 4: M-Pesa "while you wait" carousel ── */}
      <Card className="flex flex-col gap-4 p-6">
        <h2 className="text-base font-semibold">{t("dspSettings.mpesaCarouselTitle")}</h2>
        <p className="text-sm text-foreground-muted">{t("dspSettings.mpesaCarouselDesc")}</p>
        <Select
          label={t("dspSettings.mpesaCarouselMode")}
          value={mpesaMode}
          onChange={(e) => setMpesaMode(e.target.value)}
          options={[
            { value: "showcase", label: t("dspSettings.mpesaShowcase") },
            { value: "pinned",   label: t("dspSettings.mpesaPinned") },
          ]}
        />
        <Field
          label={t("dspSettings.mpesaHeading")}
          value={mpesaHeading}
          onChange={(e) => setMpesaHeading(e.target.value)}
          maxLength={80}
          placeholder={t("dspSettings.mpesaHeadingPlaceholder")}
        />
        <div className="pt-1">
          <Button onClick={() => save.mutate()} disabled={save.isPending}>{t("dspSettings.save")}</Button>
        </div>
      </Card>

      {/* ── Card 5: Timed banners ── */}
      <Card className="flex flex-col gap-4 p-6">
        <h2 className="text-base font-semibold">{t("dspSettings.bannersTitle")}</h2>
        <p className="text-sm text-foreground-muted">{t("dspSettings.bannersDesc")}</p>

        {banners.length === 0 ? (
          <p className="text-sm text-foreground-muted">{t("dspSettings.noBanners")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {banners.map((b) => {
              const live = isBannerLive(b);
              return (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-medium">
                      {b.title}
                      {live && <Badge tone="good">{t("dspSettings.live")}</Badge>}
                      {!b.active && <Badge tone="neutral">{t("dspSettings.paused")}</Badge>}
                    </span>
                    <span className="mt-0.5 block text-xs text-foreground-muted">
                      {b.startTime}–{b.endTime}
                      {" · "}{[...b.days].map((d) => t(`dspSettings.d${d}` as "dspSettings.d0")).join(" ")}
                      {b.theme ? ` · ${t(DISPLAY_TEMPLATES.find((x) => x.id === b.theme)?.labelKey ?? "dspSettings.themeKeep")}` : ""}
                      {b.startDate || b.endDate ? ` · ${b.startDate ?? "…"} → ${b.endDate ?? "…"}` : ""}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <Button type="button" variant="secondary" disabled={toggle.isPending} aria-pressed={b.active} onClick={() => toggle.mutate(b)}>
                      {b.active ? t("dspSettings.turnOff") : t("dspSettings.turnOn")}
                    </Button>
                    <Button type="button" variant="secondary" disabled={del.isPending} onClick={() => del.mutate(b.id)}>
                      {t("dspSettings.delete")}
                    </Button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        <form className="flex flex-col gap-3 border-t border-border pt-4" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <Field label={t("dspSettings.bannerTitle")} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={80} required placeholder="Happy hour — 10% off bread" />
          <Field label={t("dspSettings.bannerSubtitle")} value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} maxLength={160} />
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("dspSettings.from")} type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} required />
            <Field label={t("dspSettings.to")} type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} required />
            <Field label={t("dspSettings.startDate")} type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            <Field label={t("dspSettings.endDate")} type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">{t("dspSettings.days")}</legend>
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((d) => (
                <label key={d} className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${form.days.includes(d) ? "border-primary bg-primary/10 font-medium" : "border-border"}`}>
                  <input type="checkbox" className="sr-only" checked={form.days.includes(d)} onChange={() => flipDay(d)} />
                  {t(`dspSettings.d${d}` as "dspSettings.d0")}
                </label>
              ))}
            </div>
          </fieldset>
          <Select
            label={t("dspSettings.theme")}
            value={form.theme}
            onChange={(e) => setForm({ ...form, theme: e.target.value })}
            options={[
              { value: "", label: t("dspSettings.themeKeep") },
              ...DISPLAY_TEMPLATES.map((d) => ({ value: d.id, label: t(d.labelKey) })),
            ]}
          />
          <div>
            <Button type="submit" disabled={add.isPending || !form.title.trim() || !form.days}>{t("dspSettings.add")}</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
