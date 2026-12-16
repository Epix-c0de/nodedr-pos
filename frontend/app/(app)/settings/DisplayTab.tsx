"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { Select } from "@/components/ui/Select";
import { Toggle } from "@/components/ui/Toggle";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/Toast";
import { usePasswordConfirm } from "@/components/PasswordConfirm";
import { useTranslation } from "@/components/I18nProvider";
import { api, describeApiError } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { DISPLAY_TEMPLATES, DISPLAY_CAROUSELS } from "@/lib/display";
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

// Brand colour, logo and receipt QR for the customer screen, plus timed banners.
export function DisplayTab({ settings }: { settings: ShopSettings }) {
  const { t } = useTranslation();
  const { show } = useToast();
  const qc = useQueryClient();
  const { withPasswordConfirm } = usePasswordConfirm();

  const [color, setColor] = useState(settings.brandColor ?? "#0a7f3f");
  const [colorSet, setColorSet] = useState(Boolean(settings.brandColor));
  const [whatsapp, setWhatsapp] = useState(settings.displayWhatsapp ?? "");
  const [receiptQr, setReceiptQr] = useState(settings.displayReceiptQr);
  const [standingTheme, setStandingTheme] = useState(settings.displayTheme ?? "classic");
  const [carousel, setCarousel] = useState(settings.displayCarousel ?? "slide");

  const save = useMutation({
    mutationFn: () =>
      withPasswordConfirm(t("dspSettings.confirmSave"), (confirmPassword) =>
        api.put("/settings", {
          brandColor: colorSet ? color : null,
          displayWhatsapp: whatsapp.trim() || null,
          displayReceiptQr: receiptQr,
          displayTheme: standingTheme === "classic" ? null : standingTheme,
          displayCarousel: carousel === "slide" ? null : carousel,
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
    mutationFn: (image: string) => withPasswordConfirm(t("dspSettings.confirmLogo"), (confirmPassword) => api.put("/settings/logo", { image, confirmPassword })),
    onSuccess: (r) => {
      if (!r) return;
      qc.invalidateQueries({ queryKey: queryKeys.shopSettings });
      show(t("dspSettings.logoSaved"), "success");
    },
    onError: (e) => show(describeApiError(e, t("dspSettings.saveFailed")), "error"),
  });
  const removeLogo = useMutation({
    mutationFn: () => withPasswordConfirm(t("dspSettings.confirmLogo"), (confirmPassword) => api.delete("/settings/logo", { confirmPassword })),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.shopSettings }),
  });

  function pickLogo(file: File | undefined) {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => typeof r.result === "string" && upload.mutate(r.result);
    r.readAsDataURL(file);
  }

  // ---- banners
  const { data: banners = [] } = useQuery({ queryKey: ["banners"], queryFn: () => api.get<Banner[]>("/banners") });
  const refresh = () => qc.invalidateQueries({ queryKey: ["banners"] });
  const empty = { title: "", subtitle: "", startTime: "17:00", endTime: "19:00", days: "0123456", startDate: "", endDate: "", theme: "" };
  const [form, setForm] = useState(empty);
  const add = useMutation({
    mutationFn: () => api.post("/banners", { ...form, subtitle: form.subtitle || null, startDate: form.startDate || null, endDate: form.endDate || null, theme: form.theme || null }),
    onSuccess: () => { setForm(empty); refresh(); },
    onError: (e) => show(describeApiError(e, t("dspSettings.saveFailed")), "error"),
  });
  const toggle = useMutation({ mutationFn: (b: Banner) => api.put(`/banners/${b.id}`, { active: !b.active }), onSuccess: refresh });
  const del = useMutation({ mutationFn: (id: number) => api.delete(`/banners/${id}`), onSuccess: refresh });
  const flipDay = (d: string) => setForm((f) => ({ ...f, days: f.days.includes(d) ? f.days.replace(d, "") : [...f.days, d].sort().join("") }));

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Card className="flex flex-col gap-4 p-6">
        <h2 className="text-base font-semibold">{t("dspSettings.brandTitle")}</h2>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="brand-color" className="text-sm font-medium">{t("dspSettings.color")}</label>
          <div className="flex items-center gap-3">
            <input id="brand-color" type="color" value={color} onChange={(e) => { setColor(e.target.value); setColorSet(true); }} className="h-10 w-16 cursor-pointer rounded border border-border bg-surface" />
            <code className="text-xs text-foreground-muted">{colorSet ? color : "—"}</code>
            {colorSet && <Button type="button" variant="secondary" onClick={() => setColorSet(false)}>×</Button>}
          </div>
          <p className="text-xs text-foreground-muted">{t("dspSettings.colorHint")}</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Select
            id="standing-theme"
            label={t("dspSettings.standingTheme")}
            value={standingTheme}
            onChange={(e) => setStandingTheme(e.target.value)}
            options={DISPLAY_TEMPLATES.map((d) => ({ value: d.id, label: t(d.labelKey) }))}
          />
          <p className="text-xs text-foreground-muted">{t("dspSettings.standingThemeHint")}</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Select
            id="display-carousel"
            label={t("dspSettings.carousel")}
            value={carousel}
            onChange={(e) => setCarousel(e.target.value)}
            options={DISPLAY_CAROUSELS.map((c) => ({ value: c.id, label: t(c.labelKey) }))}
          />
          <p className="text-xs text-foreground-muted">{t("dspSettings.carouselHint")}</p>
        </div>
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
      </Card>

      <Card className="flex flex-col gap-4 p-6">
        <h2 className="text-base font-semibold">{t("dspSettings.receiptTitle")}</h2>
        <Toggle label={t("dspSettings.receiptQr")} description={t("dspSettings.receiptQrHint")} checked={receiptQr} onChange={setReceiptQr} />
        <Field label={t("dspSettings.whatsapp")} value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} maxLength={30} placeholder="0712 345 678" inputMode="tel" />
        <div><Button onClick={() => save.mutate()} disabled={save.isPending}>{t("dspSettings.save")}</Button></div>
      </Card>

      <Card className="flex flex-col gap-4 p-6">
        <h2 className="text-base font-semibold">{t("dspSettings.bannersTitle")}</h2>
        <p className="text-sm text-foreground-muted">{t("dspSettings.bannersDesc")}</p>
        {banners.length === 0 ? (
          <p className="text-sm text-foreground-muted">{t("dspSettings.noBanners")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {banners.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                <span className="min-w-0">
                  <span className="block font-medium">{b.title}</span>
                  <span className="block text-xs text-foreground-muted">
                    {b.startTime}–{b.endTime} · {[...b.days].map((d) => t(`dspSettings.d${d}` as "dspSettings.d0")).join(" ")}
                    {b.theme ? ` · ${t(DISPLAY_TEMPLATES.find((x) => x.id === b.theme)?.labelKey ?? "dspSettings.themeKeep")}` : ""}
                    {b.startDate || b.endDate ? ` · ${b.startDate ?? "…"} → ${b.endDate ?? "…"}` : ""}
                    {!b.active && <span className="ml-1 font-medium text-amber-600">({t("dspSettings.paused")})</span>}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <Button type="button" variant="secondary" aria-pressed={b.active} onClick={() => toggle.mutate(b)}>
                    {b.active ? t("dspSettings.turnOff") : t("dspSettings.turnOn")}
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => del.mutate(b.id)}>{t("dspSettings.delete")}</Button>
                </span>
              </li>
            ))}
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
          <Select label={t("dspSettings.theme")} value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })} options={[{ value: "", label: t("dspSettings.themeKeep") }, ...DISPLAY_TEMPLATES.map((d) => ({ value: d.id, label: t(d.labelKey) }))]} />
          <div><Button type="submit" disabled={add.isPending || !form.title.trim() || !form.days}>{t("dspSettings.add")}</Button></div>
        </form>
      </Card>
    </div>
  );
}