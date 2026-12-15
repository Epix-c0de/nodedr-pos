"use client";

import { useState } from "react";
import { Smartphone, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "@/components/I18nProvider";
import { api, ApiError } from "@/lib/api";
import { usePoller } from "@/hooks/usePoller";

// Asks Safaricom to push an STK prompt to the customer's phone, then polls
// until they enter their PIN. The resulting payment id is sent with the
// sale; the server only trusts it after Safaricom's own callback has marked
// it PAID with the exact amount, so a tampered browser cannot claim an
// M-Pesa payment that never happened. `paid` carries the amount prompted
// for — the parent derives id validity from it (see pos/page.tsx).
//
// There is no cancel: Daraja prompts cannot be recalled, and a prompt the
// customer may still approve must keep being watched — the server expires
// unanswered prompts after the TTL and this component simply follows.
export function MpesaPrompt({
  amount,
  phone,
  paid,
  onPaid,
}: {
  amount: number;
  phone: string;
  paid: { id: number; amount: number } | null;
  onPaid: (p: { id: number; amount: number } | null) => void;
}) {
  const { t } = useTranslation();
  const [state, setState] = useState<"idle" | "waiting" | "failed">("idle");
  const [error, setError] = useState("");
  const poller = usePoller();

  async function start() {
    setError("");
    setState("waiting");
    try {
      const r = await api.post<{ id: number }>("/payments/mpesa/initiate", { amount, phone });
      poller.start(async () => {
        const s = await api.get<{ status: string }>(`/payments/mpesa/status/${r.id}`);
        if (s.status === "PAID") {
          poller.stop();
          setState("idle");
          onPaid({ id: r.id, amount });
        } else if (s.status === "FAILED" || s.status === "EXPIRED") {
          poller.stop();
          setState("failed");
          setError(t("mpesa.failed"));
        }
      }, 2000);
    } catch (e) {
      setState("failed");
      setError(e instanceof ApiError ? e.message : t("mpesa.failed"));
    }
  }

  // Success only while the id matches the amount on screen (the server
  // refuses a mismatch anyway — this just never shows a false "received").
  if (paid && paid.amount === amount) {
    return (
      <p className="flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2 text-sm font-medium text-success">
        <Smartphone className="h-4 w-4" aria-hidden="true" /> {t("mpesa.received")}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {state === "waiting" ? (
        <div className="flex items-center gap-2 rounded-lg bg-brand-soft px-3 py-2.5 text-sm text-brand" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {t("mpesa.waiting")}
        </div>
      ) : (
        <Button variant="secondary" disabled={!(amount > 0) || !phone} onClick={start}>
          <Smartphone className="h-4 w-4" aria-hidden="true" /> {t("mpesa.send")}
        </Button>
      )}
      {!phone && state === "idle" && (
        <p className="text-xs text-foreground-muted">{t("mpesa.phone")}</p>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
