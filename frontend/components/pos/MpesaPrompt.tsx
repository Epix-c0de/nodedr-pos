"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, RefreshCw, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "@/components/I18nProvider";
import { api, ApiError } from "@/lib/api";
import { usePoller } from "@/hooks/usePoller";
import type { TranslationKey } from "@/lib/i18n";

// STK prompt TTL from Daraja is 60 seconds. We keep our own UI countdown
// so the customer and cashier both know how long they have.
const TTL_SECONDS = 60;
// Resend is blocked for the first 30 s — enough time for the first prompt to
// arrive, while still letting the cashier recover from a wrong number.
const RESEND_HOLDOFF = 30;

// Safaricom ResultCode → human-readable explanation.
// Codes from Daraja documentation + observed production values.
function mapResultCode(code: number | null, desc: string | null, t: (k: TranslationKey) => string): string {
  switch (code) {
    case 0:    return t("mpesa.received");
    case 1:    return t("mpesa.errWrongPin");
    case 1001: return t("mpesa.errInsufficientFunds");
    case 1032: return t("mpesa.errCancelled");
    case 1037: return t("mpesa.errInsufficientFunds");
    case 1022:
    case 1023:
    case 1024: return t("mpesa.errExpired");
    default:   return desc || t("mpesa.failed");
  }
}

export function MpesaPrompt({
  amount,
  phone,
  paid,
  onPaid,
  onFail,
}: {
  amount: number;
  phone: string;
  paid: { id: number; amount: number; receipt?: string | null } | null;
  onPaid: (p: { id: number; amount: number; receipt?: string | null } | null) => void;
  /** Customer-display hook: reason while the prompt is failed, null when it is pending again. */
  onFail?: (reason: string | null) => void;
}) {
  const { t } = useTranslation();
  const [state, setState] = useState<"idle" | "waiting" | "failed">("idle");
  const [failReason, setFailReason] = useState("");
  // Countdown seconds remaining (null = not running).
  const [countdown, setCountdown] = useState<number | null>(null);
  // Seconds since the current prompt was sent (drives the resend holdoff).
  const [sentSecsAgo, setSentSecsAgo] = useState(0);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const poller = usePoller();

  function clearCountdown() {
    if (countdownRef.current) clearInterval(countdownRef.current);
    countdownRef.current = null;
  }

  useEffect(() => () => clearCountdown(), []);

  function startCountdown() {
    clearCountdown();
    setCountdown(TTL_SECONDS);
    setSentSecsAgo(0);
    let elapsed = 0;
    countdownRef.current = setInterval(() => {
      elapsed += 1;
      setSentSecsAgo(elapsed);
      setCountdown((c) => {
        if (c == null || c <= 1) {
          clearCountdown();
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  }

  async function send() {
    setFailReason("");
    setState("waiting");
    onFail?.(null);
    startCountdown();
    try {
      const r = await api.post<{ id: number }>("/payments/mpesa/initiate", { amount, phone });
      poller.start(async () => {
        const s = await api.get<{ status: string; receipt?: string | null; resultDesc?: string; resultCode?: number }>(
          `/payments/mpesa/status/${r.id}`,
        );
        if (s.status === "PAID") {
          poller.stop();
          clearCountdown();
          setState("idle");
          setCountdown(null);
          onFail?.(null);
          onPaid({ id: r.id, amount, receipt: s.receipt ?? null });
        } else if (s.status === "FAILED" || s.status === "EXPIRED") {
          poller.stop();
          clearCountdown();
          setState("failed");
          setCountdown(null);
          const reason = mapResultCode(s.resultCode ?? null, s.resultDesc ?? null, t);
          setFailReason(reason);
          onFail?.(reason);
        }
      }, 2000);
    } catch (e) {
      poller.stop();
      clearCountdown();
      setState("failed");
      setCountdown(null);
      const reason = e instanceof ApiError ? e.message : t("mpesa.failed");
      setFailReason(reason);
      onFail?.(reason);
    }
  }

  function resend() {
    poller.stop();
    clearCountdown();
    setState("idle");
    setCountdown(null);
    // Fire immediately after resetting — avoids a double-click window.
    send();
  }

  // Paid state: show a persistent success strip.
  if (paid && paid.amount === amount) {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2.5 text-sm font-medium text-success">
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        {t("mpesa.received")}
      </div>
    );
  }

  const canResend = sentSecsAgo >= RESEND_HOLDOFF;
  const formattedPhone = phone || "—";

  return (
    <div className="flex flex-col gap-2">
      {state === "waiting" && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-1.5 rounded-lg bg-brand/5 px-3 py-2.5 text-sm text-brand"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
              {t("mpesa.sentTo", { phone: formattedPhone })}
            </span>
            {countdown != null && countdown > 0 && (
              <span className="tabular shrink-0 font-mono text-xs text-brand/60">
                {String(Math.floor(countdown / 60)).padStart(2, "0")}:{String(countdown % 60).padStart(2, "0")}
              </span>
            )}
            {countdown === 0 && (
              <span className="text-xs text-foreground-muted">{t("mpesa.expired")}</span>
            )}
          </div>
          <div className="flex items-center gap-2 pt-0.5">
            <span className="text-xs text-brand/60">{t("mpesa.steps")}</span>
            <button
              type="button"
              onClick={resend}
              disabled={!canResend}
              className={`ml-auto flex items-center gap-1 text-xs font-medium ${canResend ? "text-brand hover:underline" : "cursor-not-allowed text-foreground/30"}`}
              title={canResend ? t("mpesa.resend") : t("mpesa.resendHoldoff", { secs: RESEND_HOLDOFF - sentSecsAgo })}
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              {t("mpesa.resend")}
              {!canResend && (
                <span className="tabular font-mono">({RESEND_HOLDOFF - sentSecsAgo}s)</span>
              )}
            </button>
          </div>
        </div>
      )}

      {state === "failed" && (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-lg bg-danger/5 px-3 py-2.5 text-sm"
        >
          <p className="font-medium text-danger">{failReason}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={resend}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {t("mpesa.resend")}
            </Button>
          </div>
        </div>
      )}

      {state === "idle" && (
        <Button
          variant="secondary"
          disabled={!(amount > 0) || !phone}
          onClick={send}
        >
          <Smartphone className="h-4 w-4" aria-hidden="true" />
          {t("mpesa.send")}
        </Button>
      )}

      {!phone && state === "idle" && (
        <p className="text-xs text-foreground-muted">{t("mpesa.phone")}</p>
      )}
    </div>
  );
}
