"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { Toggle } from "@/components/ui/Toggle";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/Toast";
import { usePasswordConfirm } from "@/components/PasswordConfirm";
import { useTranslation } from "@/components/I18nProvider";
import { api, ApiError, describeApiError } from "@/lib/api";

interface Status {
  enabled: boolean;
  keep: number;
  lastAt: string | null;
  folder: string;
  lastError: string | null;
  files: { name: string; size: number }[];
}

export function BackupTab() {
  const { t } = useTranslation();
  const { show } = useToast();
  const qc = useQueryClient();
  const { withPasswordConfirm } = usePasswordConfirm();
  const { data } = useQuery({ queryKey: ["backup"], queryFn: () => api.get<Status>("/backup") });
  const [keep, setKeep] = useState<string | null>(null);
  // Fixed once per visit, so rendering stays pure.
  const [twoDaysAgo] = useState(() => new Date(Date.now() - 2 * 86400000));
  const refresh = () => qc.invalidateQueries({ queryKey: ["backup"] });
  const failed = (e: unknown) => show(describeApiError(e, t("backup.failed")), "error");

  const save = useMutation({
    mutationFn: (patch: { enabled?: boolean }) => api.put("/backup", { enabled: patch.enabled ?? data!.enabled, keep: Number(keep ?? data!.keep) }),
    onSuccess: () => { show(t("backup.saved"), "success"); refresh(); },
    onError: failed,
  });
  const run = useMutation({ mutationFn: () => api.post("/backup/run", {}), onSuccess: () => { show(t("backup.done"), "success"); refresh(); }, onError: failed });

  async function download(name: string) {
    await withPasswordConfirm(t("backup.confirmDownload"), async (confirmPassword) => {
      const res = await fetch("/api/backup/download", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, confirmPassword }) });
      if (!res.ok) throw new ApiError((await res.json().catch(() => null))?.error || res.statusText, res.status);
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    });
  }

  if (!data) return null;
  const stale = !data.lastAt || new Date(data.lastAt) < twoDaysAgo;

  return (
    <Card className="flex max-w-2xl flex-col gap-4 p-6">
      <h2 className="text-base font-semibold">{t("backup.title")}</h2>
      <p className={`rounded-lg px-3 py-2 text-sm ${stale || data.lastError ? "bg-warning-soft text-warning" : "bg-success-soft text-success"}`}>
        {data.lastAt ? t("backup.lastAt", { time: new Date(data.lastAt).toLocaleString() }) : t("backup.never")}
        {data.lastError ? ` · ${data.lastError}` : ""}
      </p>
      <p className="rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning">{t("backup.offsite")}</p>
      <Toggle label={t("backup.daily")} description={t("backup.folder", { folder: data.folder })} checked={data.enabled} onChange={(enabled) => save.mutate({ enabled })} />
      <Field label={t("backup.keep")} type="number" min={1} max={365} value={keep ?? String(data.keep)} onChange={(e) => setKeep(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => run.mutate()} disabled={run.isPending}>{run.isPending ? t("backup.running") : t("backup.now")}</Button>
        <Button variant="secondary" onClick={() => save.mutate({})} disabled={save.isPending}>{t("backup.save")}</Button>
      </div>
      <ul className="divide-y divide-border">
        {data.files.map((f) => (
          <li key={f.name} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="min-w-0 truncate font-mono text-xs">{f.name}</span>
            <span className="flex shrink-0 items-center gap-3">
              <span className="text-foreground-muted">{(f.size / 1024 / 1024).toFixed(2)} MB</span>
              <Button variant="ghost" onClick={() => download(f.name)}>{t("backup.download")}</Button>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
