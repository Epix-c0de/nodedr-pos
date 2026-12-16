"use client";

export const runtime = 'edge';

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Badge, EmptyState, PageHeader } from "@/components/ui/Bits";
import { useToast } from "@/components/Toast";
import { useTranslation } from "@/components/I18nProvider";
import { useProducts } from "@/hooks/useProducts";
import { useExpiring } from "@/hooks/useStock";
import { api, describeApiError } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";

interface BulkRow {
  id: number;
  name: string;
  unit: string | null;
  stock: number;
  unitsPerParent: number;
  parent: { id: number; name: string; unit: string | null; stock: number };
}

export default function StockPage() {
  const { t } = useTranslation();
  const { show } = useToast();
  const qc = useQueryClient();
  const [days, setDays] = useState(60);
  const { data: expiring } = useExpiring(days);
  const { data: bulk } = useQuery({ queryKey: ["stock", "bulk"], queryFn: () => api.get<BulkRow[]>("/stock/bulk") });
  const { data: products } = useProducts();
  const [form, setForm] = useState({ productId: "", quantity: "", expiryDate: "", code: "", addStock: true });
  const [packs, setPacks] = useState<Record<number, string>>({});

  const done = (message: string) => {
    show(message, "success");
    qc.invalidateQueries({ queryKey: ["stock"] });
    qc.invalidateQueries({ queryKey: queryKeys.products });
  };
  const failed = (e: unknown) => show(describeApiError(e, t("stock.failed")), "error");

  const addBatch = useMutation({
    mutationFn: () => api.post("/stock/batches", { productId: Number(form.productId), quantity: Number(form.quantity), expiryDate: form.expiryDate, ...(form.code ? { code: form.code } : {}), addStock: form.addStock }),
    onSuccess: () => {
      done(t("stock.batchSaved"));
      setForm({ productId: "", quantity: "", expiryDate: "", code: "", addStock: true });
    },
    onError: failed,
  });
  const writeOff = useMutation({ mutationFn: (id: number) => api.post(`/stock/batches/${id}/write-off`, {}), onSuccess: () => done(t("stock.writtenOff")), onError: failed });
  const convert = useMutation({
    mutationFn: (row: BulkRow) => api.post("/stock/convert", { childId: row.id, packs: Number(packs[row.id] || 1) }),
    onSuccess: () => {
      done(t("stock.converted"));
      setPacks({});
    },
    onError: failed,
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("stock.title")} subtitle={t("stock.subtitle")} />

      <Card className="flex flex-col gap-4 p-5">
        <h2 className="text-base font-semibold">{t("stock.bulkTitle")}</h2>
        {!bulk?.length ? (
          <p className="text-sm text-foreground-muted">{t("stock.bulkEmpty")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {bulk.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{row.parent.name} → {row.name}</p>
                  <p className="text-foreground-muted">
                    {t("stock.bulkLine", { per: row.unitsPerParent, unit: row.unit ?? "", packs: row.parent.stock, loose: row.stock })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input type="number" min={0} step="1" aria-label={t("stock.packsAria", { name: row.parent.name })} placeholder="1" value={packs[row.id] ?? ""} onChange={(e) => setPacks({ ...packs, [row.id]: e.target.value })} className="tabular w-20 rounded-lg border border-border bg-surface px-2 py-1.5" />
                  <Button variant="secondary" disabled={convert.isPending || row.parent.stock <= 0} onClick={() => convert.mutate(row)}>{t("stock.open")}</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="flex flex-col gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">{t("stock.expiryTitle")}</h2>
          <select aria-label={t("stock.window")} value={days} onChange={(e) => setDays(Number(e.target.value))} className="rounded-lg border border-border bg-surface px-3 py-2 text-sm">
            {[7, 30, 60, 180, 3650].map((d) => (
              <option key={d} value={d}>{d === 3650 ? t("stock.allDates") : t("stock.withinDays", { days: d })}</option>
            ))}
          </select>
        </div>
        {!expiring?.length ? (
          <EmptyState title={t("stock.nothingExpiring")} />
        ) : (
          <ul className="divide-y divide-border">
            {expiring.map((b) => (
              <li key={b.batchId} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-medium">{b.name}{b.code ? ` · ${b.code}` : ""}</p>
                  <p className="text-foreground-muted">{t("stock.left", { count: b.remaining, unit: b.unit ?? "" })}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={b.expired ? "bad" : "warn"}>{b.expired ? t("stock.expired") : t("stock.expires")} {b.expiryDate}</Badge>
                  <Button variant="ghost" disabled={writeOff.isPending} onClick={() => window.confirm(t("stock.confirmWriteOff", { count: b.remaining, name: b.name })) && writeOff.mutate(b.batchId)}>{t("stock.writeOff")}</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="mb-4 text-base font-semibold">{t("stock.addTitle")}</h2>
        <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); addBatch.mutate(); }}>
          <label className="flex flex-col gap-1.5 text-sm font-medium sm:col-span-2">
            {t("stock.product")}
            <select required value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} className="rounded-lg border border-border bg-surface px-3 py-2.5 text-sm">
              <option value="">{t("stock.choose")}</option>
              {(products ?? []).map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </label>
          <Field label={t("stock.quantity")} type="number" min={0} step="0.001" required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          <Field label={t("stock.expiryDate")} type="date" required value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
          <Field label={t("stock.batchCode")} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          <label className="flex items-center gap-2 self-end pb-2.5 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-[var(--brand)]" checked={form.addStock} onChange={(e) => setForm({ ...form, addStock: e.target.checked })} />
            {t("stock.addStock")}
          </label>
          <div><Button type="submit" disabled={addBatch.isPending}>{t("stock.save")}</Button></div>
        </form>
      </Card>
    </div>
  );
}
