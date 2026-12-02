"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_EXPENSE_RATE,
  EXPENSE_RATE_STORAGE_KEY,
} from "@/lib/constants";
import { sanitizeRateInput } from "@/lib/numbers";

export function useExpenseRate() {
  const [expenseRate, setExpenseRateState] = useState(DEFAULT_EXPENSE_RATE);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(EXPENSE_RATE_STORAGE_KEY);
      if (stored !== null) {
        const parsed = Number(stored);
        if (Number.isFinite(parsed) && parsed >= 0) {
          setExpenseRateState(Math.round(parsed * 100) / 100);
        }
      }
    } catch {
      // Ignore unavailable storage.
    }
  }, []);

  const setExpenseRate = useCallback((raw: string | number) => {
    const next = sanitizeRateInput(String(raw));
    setExpenseRateState(next);
    try {
      window.localStorage.setItem(EXPENSE_RATE_STORAGE_KEY, String(next));
    } catch {
      // Ignore unavailable storage.
    }
  }, []);

  return { expenseRate, setExpenseRate };
}
