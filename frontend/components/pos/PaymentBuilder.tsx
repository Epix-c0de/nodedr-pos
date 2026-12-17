"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "@/components/I18nProvider";
import { MpesaPrompt } from "./MpesaPrompt";
import { api, ApiError } from "@/lib/api";
import { round2 } from "@/lib/format";

// Quick-cash denominations shown as buttons. "Exact" is a sentinel (0).
const QUICK_CASH = [50, 100, 200, 500, 1000, 0] as const;

export type PaymentLine = {
  method: "CASH" | "MPESA" | "CARD" | "UPI" | "MPESA_CODE";
  amount: number;
  reference?: string;
  // STK payment id — set once Safaricom confirms.
  mpesaPaymentId?: number;
  // Internal UI state only — not sent to the server.
  _mpesaPaid?: { id: number; amount: number } | null;
};

interface Props {
  /** Total the customer must pay (collectTotal from settleBill). */
  total: number;
  /** True for KES shops — shows M-Pesa methods. */
  isKes: boolean;
  /** True for INR shops — shows UPI. */
  isUpi: boolean;
  /** True when a card terminal is configured. */
  isCard: boolean;
  /** Customer's phone, normalised (for the STK prompt). */
  phone: string;
  /** Currency symbol e.g. "KSh". */
  symbol: string;
  /** Called whenever the payment lines change so the parent can re-render totals. */
  onChange: (lines: PaymentLine[]) => void;
  lines: PaymentLine[];
}

function fmt(sym: string, n: number) {
  return `${sym} ${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Remaining amount not yet covered by the current payment lines. */
export function remaining(total: number, lines: PaymentLine[]): number {
  const covered = lines.reduce((s, l) => s + l.amount, 0);
  return round2(Math.max(0, total - covered));
}

/** Change due from the CASH tender(s) beyond their portion of the total. */
export function cashChange(total: number, lines: PaymentLine[]): number {
  const cashTotal = lines.filter((l) => l.method === "CASH").reduce((s, l) => s + l.amount, 0);
  const nonCash = lines.filter((l) => l.method !== "CASH").reduce((s, l) => s + l.amount, 0);
  const cashOwed = round2(Math.max(0, total - nonCash));
  return round2(Math.max(0, cashTotal - cashOwed));
}

export function PaymentBuilder({ total, isKes, isUpi, isCard, phone, symbol, onChange, lines }: Props) {
  const { t } = useTranslation();
  const rem = remaining(total, lines);
  const change = cashChange(total, lines);

  // M-Pesa code entry state
  const [mpesaCode, setMpesaCode] = useState("");
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeError, setCodeError] = useState("");

  function addCash(amount: number) {
    const fill = amount === 0 ? rem : amount; // 0 = "Exact"
    if (fill <= 0) return;
    // Merge into an existing CASH line if one exists, otherwise add a new one.
    const existing = lines.find((l) => l.method === "CASH");
    if (existing) {
      onChange(lines.map((l) => l.method === "CASH" ? { ...l, amount: round2(l.amount + fill) } : l));
    } else {
      onChange([...lines, { method: "CASH", amount: fill }]);
    }
  }

  function addMpesa() {
    // Add an M-Pesa STK line for the remaining amount.
    if (rem <= 0) return;
    if (lines.some((l) => l.method === "MPESA")) return; // only one STK at a time
    onChange([...lines, { method: "MPESA", amount: rem, _mpesaPaid: null }]);
  }

  async function verifyCode() {
    const code = mpesaCode.trim().toUpperCase();
    if (!code) return;
    setCodeLoading(true);
    setCodeError("");
    try {
      const r = await api.get<{ id: number; amount: number; receipt: string; phone: string }>(
        `/payments/mpesa/verify-code/${encodeURIComponent(code)}`
      );
      // Add an MPESA_CODE line with the verified amount.
      onChange([...lines, {
        method: "MPESA_CODE",
        amount: r.amount,
        reference: r.receipt,
        mpesaPaymentId: r.id,
      }]);
      setMpesaCode("");
    } catch (e) {
      setCodeError(e instanceof ApiError ? e.message : t("paymentBuilder.codeFailed"));
    } finally {
      setCodeLoading(false);
    }
  }

  function removeLine(idx: number) {
    onChange(lines.filter((_, i) => i !== idx));
  }

  function updateMpesaPaid(idx: number, paid: { id: number; amount: number } | null) {
    onChange(lines.map((l, i) => i === idx ? { ...l, _mpesaPaid: paid, mpesaPaymentId: paid?.id } : l));
  }

  return (
    <div className="flex flex-col gap-3">

      {/* ── Added tenders ── */}
      {lines.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {lines.map((l, i) => (
            <li key={i} className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2">
              <span className="flex-1 text-sm">
                <span className="font-medium capitalize">{l.method.replace("_", " ")}</span>
                {l.reference && <span className="ml-1 font-mono text-xs text-foreground-muted">{l.reference}</span>}
              </span>
              <span className="tabular text-sm font-semibold">{fmt(symbol, l.amount)}</span>

              {/* M-Pesa STK inline prompt */}
              {l.method === "MPESA" && (
                <div className="ml-2">
                  {l._mpesaPaid ? (
                    <span className="flex items-center gap-1 text-xs font-medium text-success">
                      <CheckCircle2 className="h-3.5 w-3.5" /> {t("mpesa.received")}
                    </span>
                  ) : (
                    <MpesaPrompt
                      amount={l.amount}
                      phone={phone}
                      paid={l._mpesaPaid ?? null}
                      onPaid={(p) => updateMpesaPaid(i, p)}
                    />
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => removeLine(i)}
                className="text-foreground/40 hover:text-danger"
                aria-label={t("paymentBuilder.removeLine")}
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* ── Change / remaining ── */}
      {change > 0 && (
        <p className="rounded-xl bg-success/10 px-3 py-2 text-sm font-semibold text-success">
          {t("paymentBuilder.change")}: {fmt(symbol, change)}
        </p>
      )}
      {rem > 0 && lines.length > 0 && (
        <p className="rounded-xl bg-warning/10 px-3 py-2 text-sm font-medium text-warning">
          {t("paymentBuilder.stillOwed")}: {fmt(symbol, rem)}
        </p>
      )}

      {/* ── Cash quick-buttons ── */}
      <div className="flex flex-col gap-1.5">
        <p className="text-xs font-medium text-foreground-muted">{t("paymentBuilder.cash")}</p>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_CASH.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => addCash(d)}
              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium hover:border-brand hover:bg-brand/5"
            >
              {d === 0 ? t("paymentBuilder.exact") : `${symbol} ${d}`}
            </button>
          ))}
        </div>
      </div>

      {/* ── M-Pesa STK button (KES only) ── */}
      {isKes && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium text-foreground-muted">{t("paymentBuilder.mpesa")}</p>
          <Button
            variant="secondary"
            disabled={rem <= 0 || lines.some((l) => l.method === "MPESA")}
            onClick={addMpesa}
          >
            <Smartphone className="h-4 w-4" aria-hidden="true" />
            {t("paymentBuilder.addMpesa")} {rem > 0 ? fmt(symbol, rem) : ""}
          </Button>
        </div>
      )}

      {/* ── M-Pesa code entry (KES only) ── */}
      {isKes && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium text-foreground-muted">{t("paymentBuilder.mpesaCode")}</p>
          <div className="flex gap-2">
            <input
              type="text"
              value={mpesaCode}
              onChange={(e) => { setMpesaCode(e.target.value.toUpperCase()); setCodeError(""); }}
              onKeyDown={(e) => e.key === "Enter" && verifyCode()}
              placeholder="QGH7XK2LMN"
              maxLength={20}
              className="flex-1 rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm uppercase placeholder:normal-case placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-ring"
              aria-label={t("paymentBuilder.mpesaCodeAria")}
            />
            <Button variant="secondary" disabled={!mpesaCode.trim() || codeLoading} onClick={verifyCode}>
              {codeLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : t("paymentBuilder.verify")}
            </Button>
          </div>
          {codeError && <p role="alert" className="text-xs text-danger">{codeError}</p>}
        </div>
      )}
    </div>
  );
}
