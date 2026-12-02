"use client";

import { useEffect, useState } from "react";
import { Fuel } from "lucide-react";
import { CURRENCY_SYMBOL, DISTANCE_UNIT } from "@/lib/constants";
import { parseAmountInput, sanitizeAmountInput } from "@/lib/numbers";

interface ExpenseRateFieldProps {
  value: number;
  onChange: (raw: string) => void;
}

export function ExpenseRateField({ value, onChange }: ExpenseRateFieldProps) {
  const [text, setText] = useState(() => String(value));

  useEffect(() => {
    if (parseAmountInput(text) !== value) {
      setText(String(value));
    }
    // Only react to external value changes, not to the text being typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
        Expense rate ({CURRENCY_SYMBOL}/{DISTANCE_UNIT})
      </span>
      <div className="relative">
        <Fuel
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden
        />
        <input
          type="text"
          inputMode="decimal"
          enterKeyHint="done"
          value={text}
          onChange={(event) => {
            const sanitized = sanitizeAmountInput(event.target.value);
            setText(sanitized);
            onChange(sanitized);
          }}
          onBlur={() => {
            if (text.trim() === "") {
              setText("0");
              onChange("0");
            }
          }}
          aria-label={`Expense rate in ${CURRENCY_SYMBOL} per ${DISTANCE_UNIT}`}
          className="h-9 w-32 rounded-lg border border-slate-200 bg-white pl-9 pr-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        />
      </div>
      <span className="text-[11px] leading-4 text-slate-400">
        Applies to new trips only
      </span>
    </div>
  );
}
