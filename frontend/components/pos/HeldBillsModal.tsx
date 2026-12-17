"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Bits";
import { api, describeApiError } from "@/lib/api";
import { useToast } from "@/components/Toast";
import { useTranslation } from "@/components/I18nProvider";
import { queryKeys } from "@/lib/queryKeys";
import type { CartItem } from "@/lib/types";
import type { TranslationKey } from "@/lib/i18n";

interface HeldSale {
  id: number;
  holdName: string | null;
  createdAt: string;
  cart: string; // JSON
}

interface ParsedCart {
  lines: CartItem[];
  customerName?: string;
  customerPhone?: string;
  customerId?: number | null;
}

function timeAgo(iso: string, t: (k: TranslationKey, p?: Record<string, string | number>) => string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return t("pos.heldAt", { time: `${diff}s ago` });
  if (diff < 3600) return t("pos.heldAt", { time: `${Math.floor(diff / 60)}m ago` });
  return t("pos.heldAt", { time: `${Math.floor(diff / 3600)}h ago` });
}

interface Props {
  onRestore: (cart: ParsedCart) => void;
  onClose: () => void;
}

export function HeldBillsModal({ onRestore, onClose }: Props) {
  const { t } = useTranslation();
  const { show } = useToast();
  const qc = useQueryClient();

  const { data: held = [], isLoading } = useQuery({
    queryKey: queryKeys.heldSales,
    queryFn: () => api.get<HeldSale[]>("/held-sales"),
  });

  const discard = useMutation({
    mutationFn: (id: number) => api.delete(`/held-sales/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.heldSales }),
    onError: (e) => show(describeApiError(e, t("pos.holdFailed")), "error"),
  });

  function handleResume(h: HeldSale) {
    if (!window.confirm(t("pos.resumeConfirm"))) return;
    try {
      const parsed: ParsedCart = JSON.parse(h.cart);
      onRestore(parsed);
      // Remove from server after successful restore.
      discard.mutate(h.id);
      onClose();
    } catch {
      show(t("pos.resumeFailed"), "error");
    }
  }

  function handleDiscard(h: HeldSale) {
    if (!window.confirm(t("pos.discardHeld"))) return;
    discard.mutate(h.id);
  }

  return (
    <Modal title={t("pos.heldBills")} onClose={onClose} size="sm">
      {isLoading ? (
        <p className="py-8 text-center text-sm text-foreground-muted">{t("customers.loading")}</p>
      ) : held.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-8 w-8" />}
          title={t("pos.noHeldBills")}
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {held.map((h) => {
            let lines: CartItem[] = [];
            try { lines = (JSON.parse(h.cart) as ParsedCart).lines ?? []; } catch { /* ignore */ }
            return (
              <li key={h.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {h.holdName || t("pos.heldItems", { count: lines.length })}
                  </p>
                  <p className="text-xs text-foreground-muted">
                    {timeAgo(h.createdAt, t)}
                    {lines.length > 0 && !h.holdName && ""}
                    {h.holdName && (
                      <span className="ml-1 text-foreground-muted">
                        · {t("pos.heldItems", { count: lines.length })}
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button variant="secondary" onClick={() => handleResume(h)}>
                    {t("pos.resume")}
                  </Button>
                  <button
                    type="button"
                    onClick={() => handleDiscard(h)}
                    className="text-foreground/40 hover:text-danger"
                    aria-label={t("pos.discard")}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
