"use client";

import { useEffect, useRef } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { formatMoney, formatSignedMoney } from "@/lib/format";
import type { ExpenseAdjustment } from "@/lib/types";
import { cn } from "@/lib/cn";
import { AdjustmentEditor } from "./AdjustmentEditor";

interface NetProfitDialogProps {
  open: boolean;
  totalFare: number;
  totalExpenses: number;
  netProfit: number;
  periodLabel: string;
  adjustments?: ExpenseAdjustment[];
  onAddAdjustment?: (amount: number, reason: string) => void | Promise<void>;
  onRemoveAdjustment?: (id: string) => void | Promise<void>;
  adjustmentSaving?: boolean;
  isOnline?: boolean;
  onClose: () => void;
}

export function NetProfitDialog({
  open,
  totalFare,
  totalExpenses,
  netProfit,
  periodLabel,
  adjustments = [],
  onAddAdjustment,
  onRemoveAdjustment,
  adjustmentSaving = false,
  isOnline = true,
  onClose,
}: NetProfitDialogProps) {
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

  const subtotal = totalFare - totalExpenses;
  const profitAdjustments = adjustments.filter(
    (item) => item.category === "profit",
  );
  const profitAdjustmentTotal = profitAdjustments.reduce(
    (total, item) => total + item.amount,
    0,
  );
  const NetIcon = netProfit < 0 ? TrendingDown : TrendingUp;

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
        aria-labelledby="net-profit-title"
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
              netProfit < 0
                ? "bg-rose-50 text-rose-600"
                : "bg-emerald-50 text-emerald-600",
            )}
          >
            <NetIcon className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2
              id="net-profit-title"
              className="text-base font-semibold text-slate-900"
            >
              Net Profit
            </h2>
            <p className="mt-1 text-sm text-slate-500">{periodLabel}</p>
          </div>
        </div>

        <div className="mt-6 space-y-2.5 text-sm">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-slate-700">Total fare</span>
            <span className="tabular-nums font-medium text-slate-900">
              {formatMoney(totalFare)}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-slate-700">Total expenses</span>
            <span className="tabular-nums font-medium text-slate-900">
              -{formatMoney(totalExpenses)}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2 border-t border-slate-100 pt-2.5 text-slate-500">
            <span>Fare − expenses</span>
            <span className="tabular-nums">{formatMoney(subtotal)}</span>
          </div>
          {profitAdjustments.length > 0 ? (
            <div className="flex items-baseline justify-between gap-2 text-slate-500">
              <span>Manual profit adjustments</span>
              <span
                className={cn(
                  "tabular-nums font-medium",
                  profitAdjustmentTotal > 0
                    ? "text-emerald-600"
                    : profitAdjustmentTotal < 0
                      ? "text-rose-600"
                      : "",
                )}
              >
                {formatSignedMoney(profitAdjustmentTotal)}
              </span>
            </div>
          ) : null}
          <div className="flex items-baseline justify-between gap-2 border-t border-slate-200 pt-3 text-base font-semibold">
            <span className="text-slate-900">Net profit</span>
            <span
              className={cn(
                "tabular-nums",
                netProfit < 0 ? "text-rose-600" : "text-emerald-600",
              )}
            >
              {formatMoney(netProfit)}
            </span>
          </div>
        </div>

        <div className="mt-5">
          <AdjustmentEditor
            title={`Net profit adjustments — ${periodLabel}`}
            description="Add or reduce net profit for this day, with a reason. Expenses stay unchanged."
            adjustments={profitAdjustments}
            totalLabel="Manual profit adjustments"
            emptyText="No manual profit adjustments for this day yet."
            fallbackReason="Profit adjustment"
            addLabel="Add profit"
            reduceLabel="Reduce profit"
            reasonPlaceholder="Reason (e.g. Tip received)"
            positiveTone="profit"
            onAddAdjustment={onAddAdjustment}
            onRemoveAdjustment={onRemoveAdjustment}
            adjustmentSaving={adjustmentSaving}
            isOnline={isOnline}
            resetKey={open}
          />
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
