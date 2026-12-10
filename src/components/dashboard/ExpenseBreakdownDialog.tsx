"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Droplets,
  Fuel,
  Clock,
  Minus,
  Plus,
  Trash2,
} from "lucide-react";
import {
  formatMoney,
  formatMoneyValue,
} from "@/lib/format";
import { parseAmountInput, sanitizeAmountInput } from "@/lib/numbers";
import type { ExpenseAdjustment } from "@/lib/types";
import { cn } from "@/lib/cn";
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
  adjustments?: ExpenseAdjustment[];
  onAddAdjustment?: (amount: number, reason: string) => void | Promise<void>;
  onRemoveAdjustment?: (id: string) => void | Promise<void>;
  adjustmentSaving?: boolean;
  isOnline?: boolean;
  onClose: () => void;
}

function formatSignedMoney(value: number): string {
  return value < 0
    ? `-${formatMoney(Math.abs(value))}`
    : `+${formatMoney(value)}`;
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
  adjustments = [],
  onAddAdjustment,
  onRemoveAdjustment,
  adjustmentSaving = false,
  isOnline = true,
  onClose,
}: ExpenseBreakdownDialogProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const [fuelExpanded, setFuelExpanded] = useState(false);
  const [adjustType, setAdjustType] = useState<"add" | "minus">("add");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setFuelExpanded(false);
      setAdjustType("add");
      setAdjustAmount("");
      setAdjustReason("");
      setFormError(null);
    }
  }, [open]);

  const fuelAdjustments = adjustments.filter(
    (item) => item.category === "fuel",
  );
  const fuelAdjustmentTotal = fuelAdjustments.reduce(
    (total, item) => total + item.amount,
    0,
  );
  const parsedAmount = parseAmountInput(adjustAmount);
  const canSubmit =
    !!onAddAdjustment &&
    parsedAmount > 0 &&
    adjustReason.trim() !== "" &&
    !submitting &&
    !adjustmentSaving;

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
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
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
          <div>
            <button
              type="button"
              onClick={() => setFuelExpanded((value) => !value)}
              aria-expanded={fuelExpanded}
              className="flex w-full items-center justify-between gap-3 rounded-lg px-1 py-1 text-left text-sm transition hover:bg-slate-50"
            >
              <span className="flex items-center gap-2">
                <Fuel className="h-4 w-4 text-slate-400" aria-hidden />
                <span className="font-medium text-slate-700">Fuel</span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-slate-400 transition-transform",
                    fuelExpanded ? "rotate-180" : "",
                  )}
                  aria-hidden
                />
              </span>
              {totalDistance > 0 ? (
                <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <span className="tabular-nums">
                    {formatMoneyValue(totalDistance)} {DISTANCE_UNIT}
                  </span>
                  <span>×</span>
                  <span>
                    {formatMoneyValue(FUEL_RATE_PER_KM)}/{DISTANCE_UNIT}
                  </span>
                  <span>=</span>
                </span>
              ) : null}
              <span className="min-w-[64px] text-right font-medium tabular-nums text-slate-900">
                {formatMoney(totalFuel)}
              </span>
            </button>
            {fuelAdjustmentTotal !== 0 ? (
              <p className="px-1 pt-0.5 text-right text-[11px] text-slate-400">
                includes manual adjustments{" "}
                <span
                  className={cn(
                    "tabular-nums font-medium",
                    fuelAdjustmentTotal > 0
                      ? "text-rose-600"
                      : "text-emerald-600",
                  )}
                >
                  {formatSignedMoney(fuelAdjustmentTotal)}
                </span>
              </p>
            ) : null}

            {fuelExpanded ? (
              <div className="mt-2 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Fuel adjustments — {periodLabel}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Add or reduce fuel expense for this day, with a reason.
                  </p>
                </div>

                {fuelAdjustments.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No manual adjustments for this day yet.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {fuelAdjustments.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs"
                      >
                        <span className="min-w-0 break-words font-medium text-slate-700">
                          {item.reason || "Fuel adjustment"}
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <span
                            className={cn(
                              "font-semibold tabular-nums",
                              item.amount > 0
                                ? "text-rose-600"
                                : "text-emerald-600",
                            )}
                          >
                            {formatSignedMoney(item.amount)}
                          </span>
                          {onRemoveAdjustment ? (
                            <button
                              type="button"
                              disabled={adjustmentSaving || submitting}
                              onClick={() => void onRemoveAdjustment(item.id)}
                              className="rounded p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                              aria-label={`Delete adjustment: ${item.reason || "Fuel adjustment"}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden />
                            </button>
                          ) : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {fuelAdjustments.length > 0 ? (
                  <div className="flex items-baseline justify-between gap-2 border-t border-slate-200 pt-2 text-xs">
                    <span className="text-slate-500">
                      Manual fuel adjustments
                    </span>
                    <span
                      className={cn(
                        "font-semibold tabular-nums",
                        fuelAdjustmentTotal > 0
                          ? "text-rose-600"
                          : fuelAdjustmentTotal < 0
                            ? "text-emerald-600"
                            : "text-slate-700",
                      )}
                    >
                      {formatSignedMoney(fuelAdjustmentTotal)}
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
                          adjustType === "add"
                            ? "bg-rose-600 text-white"
                            : "text-slate-600 hover:bg-slate-50",
                        )}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                        Add expense
                      </button>
                      <button
                        type="button"
                        aria-pressed={adjustType === "minus"}
                        onClick={() => setAdjustType("minus")}
                        className={cn(
                          "flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium transition",
                          adjustType === "minus"
                            ? "bg-emerald-600 text-white"
                            : "text-slate-600 hover:bg-slate-50",
                        )}
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden />
                        Reduce expense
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
                            setAdjustAmount(
                              sanitizeAmountInput(event.target.value),
                            )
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
                          onChange={(event) =>
                            setAdjustReason(event.target.value)
                          }
                          placeholder="Reason (e.g. Extra fuel)"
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
                        You&apos;re offline — this saves on this device and
                        syncs when you reconnect.
                      </p>
                    ) : null}
                  </form>
                ) : null}
              </div>
            ) : null}
          </div>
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
            {fuelAdjustments.length > 0 ? (
              <div className="mt-2 flex items-baseline justify-between gap-2 text-xs text-slate-500">
                <span>Manual fuel adjustments</span>
                <span
                  className={cn(
                    "tabular-nums",
                    fuelAdjustmentTotal > 0
                      ? "text-rose-600"
                      : fuelAdjustmentTotal < 0
                        ? "text-emerald-600"
                        : "",
                  )}
                >
                  {formatSignedMoney(fuelAdjustmentTotal)}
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
