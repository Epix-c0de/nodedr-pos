"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { PageHeader, StatCard } from "@/components/ui/Bits";
import { useToast } from "@/components/Toast";
import { useTranslation } from "@/components/I18nProvider";
import { useShopSettings } from "@/hooks/useShopSettings";
import { useMe } from "@/hooks/useAuth";
import { api, describeApiError } from "@/lib/api";
import { isAdmin } from "@/lib/perm";
import { currencySymbolOf, formatMoney } from "@/lib/format";
import type { TranslationKey } from "@/lib/i18n";

interface Day { date: string; sales: number; grossProfit: number; expenses: number; netProfit: number }
interface Expense { id: number; date: string; category: string; amount: number; note: string | null; paidBy: "CASH" | "MPESA" | "BANK" | "STOCK" }
interface Report { totals: Omit<Day, "date">; daily: Day[]; expenses: Expense[] }

const CATEGORIES: TranslationKey[] = ["expenses.rent", "expenses.power", "expenses.water", "expenses.transport", "expenses.wages", "expenses.airtime", "expenses.licence", "expenses.other"];
const PAID_BY: Record<Expense["paidBy"], TranslationKey> = { CASH: "expenses.cash", MPESA: "expenses.mpesa", BANK: "expenses.bank", STOCK: "expenses.stock" };

export default function ExpensesPage() {
  const { t } = useTranslation();
  const { show } = useToast();
  const qc = useQueryClient();
  const { data: shop } = useShopSettings();
  const { data: me } = useMe();
  const money = (n: number) => formatMoney(n, currencySymbolOf(shop));
  const { data } = useQuery({ queryKey: ["expenses"], queryFn: () => api.get<Report>("/expenses") });
  const empty = { category: "", amount: "", note: "", paidBy: "CASH", date: "" };
  const [form, setForm] = useState(empty);
  const refresh = () => qc.invalidateQueries({ queryKey: ["expenses"] });
  const failed = (e: unknown) => show(describeApiError(e, t("expenses.failed")), "error");

  const add = useMutation({
    mutationFn: () => api.post("/expenses", { category: form.category, amount: Number(form.amount), paidBy: form.paidBy, ...(form.note ? { note: form.note } : {}), ...(form.date ? { date: form.date } : {}) }),
    onSuccess: () => { show(t("expenses.saved"), "success"); setForm(empty); refresh(); },
    onError: failed,
  });
  const remove = useMutation({ mutationFn: (id: number) => api.delete(`/expenses/${id}`), onSuccess: refresh, onError: failed });

  const today = data?.daily[0];
  const activeDays = data?.daily.filter((d) => d.sales !== 0 || d.expenses !== 0) ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("expenses.title")} subtitle={t("expenses.subtitle")} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <StatCard accent label={t("expenses.todayNet")} value={money(today?.netProfit ?? 0)} />
        <StatCard label={t("expenses.monthSales")} value={money(data?.totals.sales ?? 0)} />
        <StatCard label={t("expenses.monthExpenses")} value={money(data?.totals.expenses ?? 0)} />
        <StatCard label={t("expenses.monthNet")} value={money(data?.totals.netProfit ?? 0)} />
      </div>

      <Card className="p-5">
        <h2 className="mb-4 text-base font-semibold">{t("expenses.addTitle")}</h2>
        <form className="grid grid-cols-1 gap-4 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <Field label={t("expenses.category")} required list="expense-categories" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <datalist id="expense-categories">{CATEGORIES.map((k) => <option key={k} value={t(k)} />)}</datalist>
          <Field label={t("expenses.amount")} type="number" min={0} step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t("expenses.paidBy")}
            <select value={form.paidBy} onChange={(e) => setForm({ ...form, paidBy: e.target.value })} className="rounded-lg border border-border bg-surface px-3 py-2.5 text-sm">
              {(["CASH", "MPESA", "BANK"] as const).map((m) => <option key={m} value={m}>{t(PAID_BY[m])}</option>)}
            </select>
          </label>
          <Field label={t("expenses.date")} type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <Field label={t("expenses.note")} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          <div className="self-end"><Button type="submit" disabled={add.isPending}>{t("expenses.save")}</Button></div>
        </form>
      </Card>

      <Card className="p-5">
        <h2 className="text-base font-semibold">{t("expenses.dailyTitle")}</h2>
        <p className="mb-3 text-xs text-foreground-muted">{t("expenses.formula")}</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-max text-left text-sm">
            <thead>
              <tr className="text-xs uppercase text-foreground/50">
                <th className="py-2 pr-4">{t("expenses.date")}</th>
                <th className="py-2 pr-4 text-right">{t("expenses.sales")}</th>
                <th className="py-2 pr-4 text-right">{t("expenses.gross")}</th>
                <th className="py-2 pr-4 text-right">{t("expenses.spent")}</th>
                <th className="py-2 text-right">{t("expenses.net")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {activeDays.map((d) => (
                <tr key={d.date}>
                  <td className="py-2 pr-4">{d.date}</td>
                  <td className="tabular py-2 pr-4 text-right">{money(d.sales)}</td>
                  <td className="tabular py-2 pr-4 text-right">{money(d.grossProfit)}</td>
                  <td className="tabular py-2 pr-4 text-right">{money(d.expenses)}</td>
                  <td className={`tabular py-2 text-right font-semibold ${d.netProfit < 0 ? "text-danger" : ""}`}>{money(d.netProfit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 text-base font-semibold">{t("expenses.listTitle")}</h2>
        {!data?.expenses.length ? (
          <p className="text-sm text-foreground-muted">{t("expenses.none")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.expenses.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{x.category}</p>
                  <p className="truncate text-foreground-muted">{x.date} · {t(PAID_BY[x.paidBy])}{x.note ? ` · ${x.note}` : ""}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tabular">{money(x.amount)}</span>
                  {isAdmin(me) && (
                    <button type="button" aria-label={t("expenses.deleteAria", { name: x.category })} onClick={() => window.confirm(t("expenses.confirmDelete")) && remove.mutate(x.id)} className="text-foreground/40 hover:text-danger">
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
