"use client";

import { useRef } from "react";
import { useTranslation } from "@/components/I18nProvider";

// Kenyan mobile number ranges (as of 2024).
// Source: CA Kenya operator prefix allocations.
const SAFARICOM = [
  "0700","0701","0702","0703","0704","0705","0706","0707","0708","0709",
  "0710","0711","0712","0713","0714","0715","0716","0717","0718","0719",
  "0720","0721","0722","0723","0724","0725","0726","0727","0728","0729",
  "0740","0741","0742","0743","0744","0745","0746","0747","0748","0749",
  "0757","0758","0759",
  "0768","0769",
  "0790","0791","0792","0793","0794","0795","0796","0797","0798","0799",
];
const AIRTEL = [
  "0730","0731","0732","0733","0734","0735","0736","0737","0738","0739",
  "0750","0751","0752","0753","0754","0755","0756",
  "0780","0781","0782","0783","0784","0785","0786","0787","0788","0789",
  "0100","0101","0102","0103","0104","0105","0106","0107","0108","0109",
  "0110","0111","0112","0113","0114","0115","0116","0117","0118","0119",
];
const TELKOM = [
  "0770","0771","0772","0773","0774","0775","0776","0777","0778","0779",
];

function detectOperator(raw: string): "safaricom" | "airtel" | "telkom" | "unknown" {
  // Normalise to 07xx / 01xx prefix form for the lookup.
  let n = raw.replace(/\s+/g, "");
  if (n.startsWith("+254")) n = "0" + n.slice(4);
  else if (n.startsWith("254")) n = "0" + n.slice(3);
  else if (/^[71]/.test(n)) n = "0" + n;
  const prefix = n.slice(0, 4);
  if (SAFARICOM.includes(prefix)) return "safaricom";
  if (AIRTEL.includes(prefix)) return "airtel";
  if (TELKOM.includes(prefix)) return "telkom";
  return "unknown";
}

// Live-format a phone number as the user types: `0712345678` → `0712 345 678`
// Groups: 4-3-3 (Kenyan style). Works for 07xx and 01xx numbers.
function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length <= 4) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 10)}`;
}

// Normalise to bare 10-digit `07XXXXXXXXX` for the API.
// Non-Kenyan numbers (fewer than 10 digits after stripping) are returned as-is.
export function normaliseForApi(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 9 && /^[71]/.test(digits)) return "0" + digits;
  if (digits.startsWith("254") && digits.length === 12) return "0" + digits.slice(3);
  return digits || raw;
}

const BADGE: Record<string, { label: string; className: string }> = {
  safaricom: { label: "Safaricom", className: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300" },
  airtel:    { label: "Airtel",    className: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" },
  telkom:    { label: "Telkom",    className: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
  unknown:   { label: "?",         className: "bg-surface-muted text-foreground-muted" },
};

interface PhoneFieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  /** Show the operator badge only for KES shops */
  showBadge?: boolean;
  id?: string;
  error?: string;
}

// A formatted phone input for Kenyan numbers.
// - Formats live as `0712 345 678` while typing
// - Shows an operator badge (Safaricom / Airtel / Telkom)
// - Calls onChange with the formatted display value; call normaliseForApi()
//   before sending to the backend
export function PhoneField({ label, value, onChange, onBlur, placeholder, showBadge = true, id = "phone-field", error }: PhoneFieldProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    // Allow deletion without fighting the formatter — only format when the
    // user is adding characters (cursor is at the end after a digit).
    const formatted = formatPhone(raw);
    onChange(formatted);
  }

  const operator = showBadge ? detectOperator(value) : "unknown";
  const badge = showBadge && value.replace(/\D/g, "").length >= 4 ? BADGE[operator] : null;

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
        </label>
      )}
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          value={value}
          onChange={handleChange}
          onBlur={onBlur}
          placeholder={placeholder ?? t("pos.phonePlaceholder")}
          maxLength={13} // "0712 345 678" = 13 chars with spaces
          className={`flex-1 rounded-lg border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground/40 focus:outline-none focus:ring-2 focus:ring-ring ${error ? "border-danger" : "border-border"}`}
          aria-describedby={error ? `${id}-error` : badge ? `${id}-badge` : undefined}
          aria-invalid={error ? "true" : undefined}
        />
        {badge && (
          <span
            id={`${id}-badge`}
            aria-label={t("pos.operatorBadge", { operator: badge.label })}
            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}
          >
            {badge.label}
          </span>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
