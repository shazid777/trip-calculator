"use client";

import { useEffect, useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { formatSignedMoney } from "@/lib/format";
import { parseAmountInput, sanitizeAmountInput } from "@/lib/numbers";
import type { ExpenseAdjustment } from "@/lib/types";
import { cn } from "@/lib/cn";

interface AdjustmentEditorProps {
  title: string;
  description: string;
  adjustments: ExpenseAdjustment[];
  totalLabel: string;
  emptyText: string;
  fallbackReason: string;
  addLabel: string;
  reduceLabel: string;
  reasonPlaceholder: string;
  /** "expense": positive = rose (cost up). "profit": positive = emerald (gain up). */
  positiveTone: "expense" | "profit";
  onAddAdjustment?: (amount: number, reason: string) => void | Promise<void>;
  onRemoveAdjustment?: (id: string) => void | Promise<void>;
  adjustmentSaving?: boolean;
  isOnline?: boolean;
  /** Change this (e.g. dialog open state) to reset the form. */
  resetKey?: unknown;
}

export function AdjustmentEditor({
  title,
  description,
  adjustments,
  totalLabel,
  emptyText,
  fallbackReason,
  addLabel,
  reduceLabel,
  reasonPlaceholder,
  positiveTone,
  onAddAdjustment,
  onRemoveAdjustment,
  adjustmentSaving = false,
  isOnline = true,
  resetKey,
}: AdjustmentEditorProps) {
  const [adjustType, setAdjustType] = useState<"add" | "minus">("add");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setAdjustType("add");
    setAdjustAmount("");
    setAdjustReason("");
    setFormError(null);
  }, [resetKey]);

  const total = adjustments.reduce((sum, item) => sum + item.amount, 0);
  const parsedAmount = parseAmountInput(adjustAmount);
  const canSubmit =
    !!onAddAdjustment &&
    parsedAmount > 0 &&
    adjustReason.trim() !== "" &&
    !submitting &&
    !adjustmentSaving;

  const amountClass = (value: number) =>
    value === 0
      ? "text-slate-700"
      : positiveTone === "expense"
        ? value > 0
          ? "text-rose-600"
          : "text-emerald-600"
        : value > 0
          ? "text-emerald-600"
          : "text-rose-600";

  const addActiveClass =
    positiveTone === "expense" ? "bg-rose-600 text-white" : "bg-emerald-600 text-white";
  const reduceActiveClass =
    positiveTone === "expense" ? "bg-emerald-600 text-white" : "bg-rose-600 text-white";

  async function handleSubmitAdjustment(event: React.FormEvent) {
    event.preventDefault();
    if (!onAddAdjustment) return;
    const amount = parseAmountInput(adjustAmount);
    const reason = adjustReason.trim();
    if (amount <= 0) {
      setFormError("Enter an amount greater than 0.");
      return;
    }
    if (!reason) {
      setFormError("Add a short reason for this adjustment.");
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      await onAddAdjustment(adjustType === "add" ? amount : -amount, reason);
      setAdjustAmount("");
      setAdjustReason("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {title}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-400">{description}</p>
      </div>

      {adjustments.length === 0 ? (
        <p className="text-xs text-slate-400">{emptyText}</p>
      ) : (
        <ul className="space-y-1.5">
          {adjustments.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs"
            >
              <span className="min-w-0 break-words font-medium text-slate-700">
                {item.reason || fallbackReason}
              </span>
              <span className="flex shrink-0 items-center gap-1.5">
                <span className={cn("font-semibold tabular-nums", amountClass(item.amount))}>
                  {formatSignedMoney(item.amount)}
                </span>
                {onRemoveAdjustment ? (
                  <button
                    type="button"
                    disabled={adjustmentSaving || submitting}
                    onClick={() => void onRemoveAdjustment(item.id)}
                    className="rounded p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                    aria-label={`Delete adjustment: ${item.reason || fallbackReason}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      )}

      {adjustments.length > 0 ? (
        <div className="flex items-baseline justify-between gap-2 border-t border-slate-200 pt-2 text-xs">
          <span className="text-slate-500">{totalLabel}</span>
          <span className={cn("font-semibold tabular-nums", amountClass(total))}>
            {formatSignedMoney(total)}
          </span>
        </div>
      ) : null}

      {onAddAdjustment ? (
        <form onSubmit={handleSubmitAdjustment} className="space-y-2.5">
          <div
            className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-white p-1"
            role="group"
            aria-label="Adjustment type"
          >
            <button
              type="button"
              aria-pressed={adjustType === "add"}
              onClick={() => setAdjustType("add")}
              className={cn(
                "flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium transition",
                adjustType === "add" ? addActiveClass : "text-slate-600 hover:bg-slate-50",
              )}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden />
              {addLabel}
            </button>
            <button
              type="button"
              aria-pressed={adjustType === "minus"}
              onClick={() => setAdjustType("minus")}
              className={cn(
                "flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium transition",
                adjustType === "minus"
                  ? reduceActiveClass
                  : "text-slate-600 hover:bg-slate-50",
              )}
            >
              <Minus className="h-3.5 w-3.5" aria-hidden />
              {reduceLabel}
            </button>
          </div>

          <div className="grid grid-cols-[110px_1fr] gap-2">
            <label className="block">
              <span className="sr-only">Amount (BDT)</span>
              <input
                type="text"
                inputMode="decimal"
                value={adjustAmount}
                onChange={(event) =>
                  setAdjustAmount(sanitizeAmountInput(event.target.value))
                }
                placeholder="Amount ৳"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm tabular-nums outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </label>
            <label className="block">
              <span className="sr-only">Reason</span>
              <input
                type="text"
                value={adjustReason}
                maxLength={200}
                onChange={(event) => setAdjustReason(event.target.value)}
                placeholder={reasonPlaceholder}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </label>
          </div>

          {formError ? (
            <p role="alert" className="text-xs text-rose-600">
              {formError}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting || adjustmentSaving
              ? "Adding…"
              : `Add ${adjustType === "add" ? "+" : "−"} adjustment`}
          </button>
          {!isOnline ? (
            <p className="text-[11px] text-slate-400">
              You&apos;re offline — this saves on this device and syncs when
              you reconnect.
            </p>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}
