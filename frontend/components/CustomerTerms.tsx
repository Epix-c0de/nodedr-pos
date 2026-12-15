"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/Toast";
import { useTranslation } from "@/components/I18nProvider";
import { useSaver } from "@/app/(app)/settings/useSaver";
import { api, describeApiError } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import type { Customer, ShopSettings } from "@/lib/types";

const toLimit = (v: string) => (v.trim() === "" ? null : Number(v));

// The shop-wide limit, for customers without their own.
export function DefaultCreditLimit({ settings }: { settings: ShopSettings }) {
  const { t } = useTranslation();
  const save = useSaver();
  const [value, setValue] = useState(settings.defaultCreditLimit == null ? "" : String(settings.defaultCreditLimit));
  return (
    <Card className="flex flex-wrap items-end gap-3 p-5">
      <div className="min-w-56 flex-1">
        <Field label={t("credit.defaultLimit")} type="number" min={0} step="1" placeholder={t("credit.noLimit")} value={value} onChange={(e) => setValue(e.target.value)} />
      </div>
      <Button variant="secondary" onClick={() => save({ defaultCreditLimit: toLimit(value) })}>{t("credit.save")}</Button>
    </Card>
  );
}

export function CustomerTermsModal({ customer, onClose }: { customer: Customer; onClose: () => void }) {
  const { t } = useTranslation();
  const { show } = useToast();
  const qc = useQueryClient();
  const [limit, setLimit] = useState(customer.creditLimit == null ? "" : String(customer.creditLimit));
  const [level, setLevel] = useState(customer.priceLevel);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.put(`/customers/${customer.id}`, { creditLimit: toLimit(limit), priceLevel: level });
      show(t("credit.saved"), "success");
      qc.invalidateQueries({ queryKey: queryKeys.customers });
      onClose();
    } catch (err) {
      show(describeApiError(err, t("credit.failed")), "error");
    }
  }

  return (
    <Modal title={t("credit.termsTitle", { name: customer.name })} onClose={onClose} size="sm">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label={t("credit.limit")} type="number" min={0} step="1" placeholder={t("credit.useShopLimit")} value={limit} onChange={(e) => setLimit(e.target.value)} />
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t("credit.priceLevel")}
          <select value={level} onChange={(e) => setLevel(e.target.value as Customer["priceLevel"])} className="rounded-lg border border-border bg-surface px-3 py-2.5 text-sm">
            <option value="RETAIL">{t("credit.retail")}</option>
            <option value="WHOLESALE">{t("credit.wholesale")}</option>
          </select>
        </label>
        <div><Button type="submit">{t("credit.save")}</Button></div>
      </form>
    </Modal>
  );
}
