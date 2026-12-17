"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, UserCircle2 } from "lucide-react";
import { useTranslation } from "@/components/I18nProvider";
import { api } from "@/lib/api";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { PhoneField, normaliseForApi } from "./PhoneField";
import type { ShopSettings } from "@/lib/types";

// Lightweight shape returned by GET /api/customers/search —
// only the fields the checkout dropdown needs.
export interface CustomerHit {
  id: number;
  name: string;
  phone: string;
  totalDue: number;
  creditLimit: number | null;
  creditBalance: number;
  priceLevel: "RETAIL" | "WHOLESALE";
  loyaltyPoints: number;
}

interface Props {
  shop: ShopSettings | undefined;
  value: string;                        // the display value in the phone field
  onChange: (phone: string) => void;    // raw display value changed (typing)
  onSelect: (hit: CustomerHit) => void; // user clicked a search result
  onBlurLookup: () => void;             // user left the field → trigger full lookup
  showBadge: boolean;
}

function fmt(sym: string, n: number) {
  return `${sym} ${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function CustomerSearchDropdown({ shop, value, onChange, onSelect, onBlurLookup, showBadge }: Props) {
  const { t } = useTranslation();
  const sym = shop?.currencySymbol ?? "";
  const [results, setResults] = useState<CustomerHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Debounce the raw phone/name query by 200 ms — only fire once typing stops.
  const query = useDebouncedValue(value.trim(), 200);

  useEffect(() => {
    // Need at least 2 chars to avoid an overly-broad query.
    const q = normaliseForApi(query) || query;
    if (q.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    api
      .get<CustomerHit[]>(`/customers/search?q=${encodeURIComponent(q)}&limit=8`)
      .then((data) => {
        if (cancelled) return;
        setResults(data);
        setOpen(data.length > 0);
      })
      .catch(() => {
        if (!cancelled) setResults([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [query]);

  // Close the dropdown when the user clicks outside.
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleSelect(hit: CustomerHit) {
    setOpen(false);
    setResults([]);
    onSelect(hit);
  }

  const sym2 = shop?.currencySymbol ?? "";

  return (
    <div ref={containerRef} className="relative flex-1">
      <PhoneField
        id="pos-customer-phone"
        label={t("pos.phone")}
        value={value}
        showBadge={showBadge}
        onChange={(v) => {
          onChange(v);
        }}
        onBlur={onBlurLookup}
        placeholder={t("pos.phonePlaceholder")}
      />

      {/* Loading spinner inline */}
      {loading && (
        <span className="absolute right-3 top-9 text-foreground-muted">
          <Loader2 className="h-4 w-4 animate-spin" />
        </span>
      )}

      {/* Results dropdown */}
      {open && results.length > 0 && (
        <ul
          role="listbox"
          aria-label={t("pos.searchResults")}
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-xl border border-border bg-surface shadow-lg"
        >
          {results.map((hit) => {
            const overLimit =
              hit.creditLimit != null &&
              hit.totalDue > hit.creditLimit + 0.005;
            return (
              <li key={hit.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected="false"
                  onClick={() => handleSelect(hit)}
                  className="flex w-full items-start gap-3 px-3 py-2.5 text-left hover:bg-brand/5 focus:bg-brand/5 focus:outline-none"
                >
                  <UserCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-foreground-muted"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {hit.name}
                      {hit.priceLevel === "WHOLESALE" && (
                        <span className="ml-1.5 rounded-full bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand">
                          {t("credit.wholesale")}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-foreground-muted">{hit.phone}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    {hit.totalDue >= 0.01 && (
                      <p
                        className={`text-xs font-semibold ${overLimit ? "text-danger" : "text-warning"}`}
                        title={
                          hit.creditLimit != null
                            ? t("pos.searchDueLimit", {
                                due: fmt(sym2, hit.totalDue),
                                limit: fmt(sym2, hit.creditLimit),
                              })
                            : t("pos.searchDue", { amount: fmt(sym2, hit.totalDue) })
                        }
                      >
                        {t("pos.searchDueShort", { amount: fmt(sym2, hit.totalDue) })}
                      </p>
                    )}
                    {hit.creditBalance >= 0.01 && (
                      <p className="text-xs text-success">
                        {t("pos.searchCredit", { amount: fmt(sym2, hit.creditBalance) })}
                      </p>
                    )}
                    {hit.loyaltyPoints > 0 && (
                      <p className="text-xs text-foreground-muted">
                        {t("pos.searchPoints", { count: hit.loyaltyPoints })}
                      </p>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
