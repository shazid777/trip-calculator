"use client";

import { useEffect, useRef } from "react";
import { Fuel, Droplets, Clock } from "lucide-react";
import {
  formatMoney,
  formatMoneyValue,
} from "@/lib/format";
import {
  DISTANCE_UNIT,
  DEC5_ADJUSTMENT_DATE,
  DEC5_FUEL_ADJUSTMENT,
  DEC6_ADJUSTMENT_DATE,
  DEC6_FUEL_ADJUSTMENT,
  FUEL_RATE_PER_KM,
  MOBIL_RATE_PER_KM,
  SUBSCRIPTION_PER_KM,
} from "@/lib/constants";

interface ExpenseBreakdownDialogProps {
  open: boolean;
  totalDistance: number;
  totalFuel: number;
  totalMobil: number;
  totalSubscription: number;
  totalExpenses: number;
  periodLabel: string;
  selectedDate: string;
  onClose: () => void;
}

export function ExpenseBreakdownDialog({
  open,
  totalDistance,
  totalFuel,
  totalMobil,
  totalSubscription,
  totalExpenses,
  periodLabel,
  selectedDate,
  onClose,
}: ExpenseBreakdownDialogProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => cancelRef.current?.focus(), 0);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const focusable = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((element) => element.getClientRects().length > 0);

      if (focusable.length === 0) {
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !dialogRef.current?.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialogRef.current?.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocusedRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-breakdown-title"
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <Fuel className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2
              id="expense-breakdown-title"
              className="text-base font-semibold text-slate-900"
            >
              Expense Breakdown
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {periodLabel}
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <BreakdownRow
            icon={Fuel}
            label="Fuel"
            rate={`${formatMoneyValue(FUEL_RATE_PER_KM)}/${DISTANCE_UNIT}`}
            distance={totalDistance}
            amount={totalFuel}
          />
          <BreakdownRow
            icon={Droplets}
            label="Mobil (oil)"
            rate={`${formatMoneyValue(MOBIL_RATE_PER_KM)}/${DISTANCE_UNIT}`}
            distance={totalDistance}
            amount={totalMobil}
          />
          <BreakdownRow
            icon={Clock}
            label="Uber subscription"
            rate={`${formatMoneyValue(SUBSCRIPTION_PER_KM)}/${DISTANCE_UNIT}`}
            distance={totalDistance}
            amount={totalSubscription}
          />
          <div className="border-t border-slate-200 pt-3">
            <div className="flex items-baseline justify-between gap-2 text-sm font-semibold text-slate-900">
              <span>Total expenses</span>
              <span className="tabular-nums">{formatMoney(totalExpenses)}</span>
            </div>
            {selectedDate === DEC5_ADJUSTMENT_DATE ? (
              <div className="mt-2 flex items-baseline justify-between gap-2 text-xs text-slate-500">
                <span>Previous addition (fuel)</span>
                <span className="tabular-nums">
                  -{formatMoneyValue(DEC5_FUEL_ADJUSTMENT)}
                </span>
              </div>
            ) : null}
            {selectedDate === DEC6_ADJUSTMENT_DATE ? (
              <div className="mt-2 flex items-baseline justify-between gap-2 text-xs text-slate-500">
                <span>Previous fuel carry forward</span>
                <span className="tabular-nums">
                  -{formatMoneyValue(DEC6_FUEL_ADJUSTMENT)}
                </span>
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-6">
          <button
            ref={cancelRef}
            type="button"
            onClick={onClose}
            className="flex w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

function BreakdownRow({
  icon: Icon,
  label,
  rate,
  distance,
  amount,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  rate: string;
  distance: number;
  amount: number;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-slate-400" aria-hidden />
        <span className="font-medium text-slate-700">{label}</span>
      </div>
      {distance > 0 ? (
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
          <span className="tabular-nums">{formatMoneyValue(distance)} {DISTANCE_UNIT}</span>
          <span>×</span>
          <span>{rate}</span>
          <span>=</span>
        </div>
      ) : null}
      <span className="text-right tabular-nums font-medium text-slate-900 min-w-[64px]">
        {formatMoney(amount)}
      </span>
    </div>
  );
}
