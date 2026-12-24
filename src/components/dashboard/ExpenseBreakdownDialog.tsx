"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Droplets, Fuel, Clock } from "lucide-react";
import {
  formatMoney,
  formatMoneyValue,
  formatSignedMoney,
} from "@/lib/format";
import type {
  ExpenseAdjustment,
  ExpenseAdjustmentCategory,
} from "@/lib/types";
import { cn } from "@/lib/cn";
import { AdjustmentEditor } from "./AdjustmentEditor";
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

type ExpenseSectionCategory = Exclude<ExpenseAdjustmentCategory, "profit">;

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
  onAddAdjustment?: (
    amount: number,
    reason: string,
    category: ExpenseAdjustmentCategory,
  ) => void | Promise<void>;
  onRemoveAdjustment?: (id: string) => void | Promise<void>;
  adjustmentSaving?: boolean;
  isOnline?: boolean;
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
  const [expandedSection, setExpandedSection] =
    useState<ExpenseSectionCategory | null>(null);

  useEffect(() => {
    if (open) {
      setExpandedSection(null);
    }
  }, [open]);

  const sections: {
    category: ExpenseSectionCategory;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    ratePerKm: number;
    amount: number;
    editorTitle: string;
    editorDescription: string;
    totalLabel: string;
    emptyText: string;
    fallbackReason: string;
    reasonPlaceholder: string;
  }[] = [
    {
      category: "fuel",
      icon: Fuel,
      label: "Fuel",
      ratePerKm: FUEL_RATE_PER_KM,
      amount: totalFuel,
      editorTitle: `Fuel adjustments — ${periodLabel}`,
      editorDescription: "Add or reduce fuel expense for this day, with a reason.",
      totalLabel: "Manual fuel adjustments",
      emptyText: "No manual adjustments for this day yet.",
      fallbackReason: "Fuel adjustment",
      reasonPlaceholder: "Reason (e.g. Extra fuel)",
    },
    {
      category: "mobil",
      icon: Droplets,
      label: "Mobil (oil)",
      ratePerKm: MOBIL_RATE_PER_KM,
      amount: totalMobil,
      editorTitle: `Mobil adjustments — ${periodLabel}`,
      editorDescription:
        "Track the mobil (oil) amount for this day, with a reason. Paid in advance — this does not change total expenses or net profit.",
      totalLabel: "Manual mobil adjustments",
      emptyText: "No manual mobil adjustments for this day yet.",
      fallbackReason: "Mobil adjustment",
      reasonPlaceholder: "Reason (e.g. Mobil change)",
    },
    {
      category: "subscription",
      icon: Clock,
      label: "Uber subscription",
      ratePerKm: SUBSCRIPTION_PER_KM,
      amount: totalSubscription,
      editorTitle: `Uber subscription adjustments — ${periodLabel}`,
      editorDescription:
        "Track the Uber subscription amount for this day, with a reason. Paid in advance — this does not change total expenses or net profit.",
      totalLabel: "Manual subscription adjustments",
      emptyText: "No manual subscription adjustments for this day yet.",
      fallbackReason: "Subscription adjustment",
      reasonPlaceholder: "Reason (e.g. Subscription renewal)",
    },
  ];

  const sectionAdjustments = sections.map((section) => {
    const items = adjustments.filter(
      (item) => item.category === section.category,
    );
    return {
      ...section,
      items,
      total: items.reduce((sum, item) => sum + item.amount, 0),
    };
  });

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
          {sectionAdjustments.map((section) => (
            <ExpandableBreakdownRow
              key={section.category}
              icon={section.icon}
              label={section.label}
              ratePerKm={section.ratePerKm}
              distance={totalDistance}
              amount={section.amount}
              adjustmentTotal={section.total}
              expanded={expandedSection === section.category}
              onToggle={() =>
                setExpandedSection((current) =>
                  current === section.category ? null : section.category,
                )
              }
              editor={
                expandedSection === section.category ? (
                  <AdjustmentEditor
                    title={section.editorTitle}
                    description={section.editorDescription}
                    adjustments={section.items}
                    totalLabel={section.totalLabel}
                    emptyText={section.emptyText}
                    fallbackReason={section.fallbackReason}
                    addLabel="Add expense"
                    reduceLabel="Reduce expense"
                    reasonPlaceholder={section.reasonPlaceholder}
                    positiveTone="expense"
                    onAddAdjustment={
                      onAddAdjustment
                        ? (amount, reason) =>
                            onAddAdjustment(amount, reason, section.category)
                        : undefined
                    }
                    onRemoveAdjustment={onRemoveAdjustment}
                    adjustmentSaving={adjustmentSaving}
                    isOnline={isOnline}
                    resetKey={open}
                  />
                ) : null
              }
            />
          ))}
          <div className="border-t border-slate-200 pt-3">
            <div className="flex items-baseline justify-between gap-2 text-sm font-semibold text-slate-900">
              <span>Total expenses</span>
              <span className="tabular-nums">{formatMoney(totalExpenses)}</span>
            </div>
            {totalSubscription !== 0 ? (
              <div className="mt-2 flex items-baseline justify-between gap-2 text-xs text-slate-500">
                <span>Uber subscription (prepaid — not included above)</span>
                <span className="tabular-nums">
                  {formatMoney(totalSubscription)}
                </span>
              </div>
            ) : null}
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
            {sectionAdjustments
              .filter((section) => section.items.length > 0)
              .map((section) => (
                <div
                  key={section.category}
                  className="mt-2 flex items-baseline justify-between gap-2 text-xs text-slate-500"
                >
                  <span>{section.totalLabel}</span>
                  <span
                    className={cn(
                      "tabular-nums",
                      section.total > 0
                        ? "text-rose-600"
                        : section.total < 0
                          ? "text-emerald-600"
                          : "",
                    )}
                  >
                    {formatSignedMoney(section.total)}
                  </span>
                </div>
              ))}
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

function ExpandableBreakdownRow({
  icon: Icon,
  label,
  ratePerKm,
  distance,
  amount,
  adjustmentTotal,
  expanded,
  onToggle,
  editor,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  ratePerKm: number;
  distance: number;
  amount: number;
  adjustmentTotal: number;
  expanded: boolean;
  onToggle: () => void;
  editor: React.ReactNode;
}) {
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 rounded-lg px-1 py-1 text-left text-sm transition hover:bg-slate-50"
      >
        <span className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-slate-400" aria-hidden />
          <span className="font-medium text-slate-700">{label}</span>
          <ChevronDown
            className={cn(
              "h-4 w-4 text-slate-400 transition-transform",
              expanded ? "rotate-180" : "",
            )}
            aria-hidden
          />
        </span>
        {distance > 0 ? (
          <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <span className="tabular-nums">
              {formatMoneyValue(distance)} {DISTANCE_UNIT}
            </span>
            <span>×</span>
            <span>
              {formatMoneyValue(ratePerKm)}/{DISTANCE_UNIT}
            </span>
            <span>=</span>
          </span>
        ) : null}
        <span className="min-w-[64px] text-right font-medium tabular-nums text-slate-900">
          {formatMoney(amount)}
        </span>
      </button>
      {adjustmentTotal !== 0 ? (
        <p className="px-1 pt-0.5 text-right text-[11px] text-slate-400">
          includes manual adjustments{" "}
          <span
            className={cn(
              "tabular-nums font-medium",
              adjustmentTotal > 0 ? "text-rose-600" : "text-emerald-600",
            )}
          >
            {formatSignedMoney(adjustmentTotal)}
          </span>
        </p>
      ) : null}
      {expanded ? <div className="mt-2">{editor}</div> : null}
    </div>
  );
}
