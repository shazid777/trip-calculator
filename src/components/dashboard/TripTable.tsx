"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CloudUpload,
  Plus,
  RefreshCw,
  Route,
  Trash2,
} from "lucide-react";
import type { TripRow } from "@/hooks/useDailyTrips";
import type { SummaryMetrics } from "@/lib/types";
import { calculateTripFinancials, roundMoney, safeDivide } from "@/lib/calculations";
import { formatMoney, formatNumber, formatProfitPerKm, formatProfitPercentage, formatSignedMoney } from "@/lib/format";
import { CURRENCY_SYMBOL, DISTANCE_UNIT } from "@/lib/constants";
import { parseAmountInput } from "@/lib/numbers";
import { cn } from "@/lib/cn";
import { ConfirmDialog } from "./ConfirmDialog";

interface TripTableProps {
  rows: TripRow[];
  loading: boolean;
  loadError: string | null;
  expenseRate: number;
  /** Adjusted day totals (incl. manual fuel/mobil/profit adjustments and
   * Dec 5/6 credits; subscription is prepaid/tracking-only). When given,
   * the totals footer shows these instead of the raw per-trip sums. */
  summary?: SummaryMetrics;
  onUpdate: (key: string, field: "distance" | "fare", raw: string) => void;
  onAdd: () => string;
  onDelete: (key: string) => Promise<void>;
  onBlurRow: (key: string) => void;
  onReload: () => void;
}

interface FocusTarget {
  key: string;
  field: "distance" | "fare";
}

function rowFinancials(row: TripRow, expenseRate: number) {
  const distance = parseAmountInput(row.distance);
  const fare = parseAmountInput(row.fare);
  const rate = row.persisted ? (row.expenseRate ?? expenseRate) : expenseRate;
  const { expense, netProfit, grossProfitPerKm, fuelCost } =
    calculateTripFinancials(distance, fare);
  const profitPercentage = roundMoney(safeDivide(netProfit, fare) * 100);
  return {
    distance,
    fare,
    rate,
    expense,
    netProfit,
    grossProfitPerKm,
    fuelCost,
    profitPercentage,
  };
}

export function TripTable({
  rows,
  loading,
  loadError,
  expenseRate,
  summary,
  onUpdate,
  onAdd,
  onDelete,
  onBlurRow,
  onReload,
}: TripTableProps) {
  const [focusTarget, setFocusTarget] = useState<FocusTarget | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    key: string;
    number: number;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const blurTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ignoreNextBlur = useRef(false);

  const calculatedRows = useMemo(
    () => rows.map((row) => ({ row, ...rowFinancials(row, expenseRate) })),
    [rows, expenseRate],
  );

  const totals = useMemo(
    () =>
      calculatedRows.reduce(
        (accumulator, item) => ({
          distance: accumulator.distance + item.distance,
          fare: accumulator.fare + item.fare,
          expense: accumulator.expense + item.expense,
          netProfit: accumulator.netProfit + item.netProfit,
        }),
        { distance: 0, fare: 0, expense: 0, netProfit: 0 },
      ),
    [calculatedRows],
  );

  const totalsGrossPerKm = useMemo(
    () => {
      const { distance: totalDistance, fare: totalFare } = totals;
      return roundMoney(safeDivide(totalFare, totalDistance));
    },
    [totals],
  );

  // Footer shows the adjusted day totals when provided (manual per-day
  // adjustments + Dec 5/6 credits are already deducted/added in `summary`),
  // so deducting an expense here raises the footer Net Profit by the same
  // amount. `adjustmentDelta` explains any gap vs. the raw row sums.
  const displayTotals = summary
    ? {
        distance: summary.totalDistance,
        fare: summary.totalFare,
        expense: summary.totalExpenses,
        netProfit: summary.netProfit,
      }
    : totals;
  const expenseDelta = roundMoney(displayTotals.expense - totals.expense);
  const netProfitDelta = roundMoney(displayTotals.netProfit - totals.netProfit);
  const hasAdjustmentDelta = expenseDelta !== 0 || netProfitDelta !== 0;
  const adjustmentNote = `Includes day adjustments vs trip rows: expenses ${formatSignedMoney(expenseDelta)} · net profit ${formatSignedMoney(netProfitDelta)}`;

  useEffect(() => {
    if (!focusTarget) {
      return;
    }
    const elements = document.querySelectorAll<HTMLInputElement>(
      `[data-trip-key="${focusTarget.key}"][data-trip-field="${focusTarget.field}"]`,
    );
    for (const element of elements) {
      if (element.getClientRects().length > 0) {
        element.focus();
        element.select();
        break;
      }
    }
    return () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current);
        blurTimeoutRef.current = null;
      }
    };
  }, [focusTarget]);

  useEffect(() => {
    return () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current);
      }
    };
  }, []);

  function handleAdd() {
    const key = onAdd();
    setFocusTarget({ key, field: "distance" });
  }

  function handleEnter(
    event: React.KeyboardEvent<HTMLInputElement>,
    row: TripRow,
    index: number,
    field: "distance" | "fare",
  ) {
    if (event.key !== "Enter") {
      return;
    }
    event.preventDefault();
    ignoreNextBlur.current = true;
    if (field === "distance") {
      setFocusTarget({ key: row.key, field: "fare" });
      return;
    }
    const nextRow = rows[index + 1];
    if (nextRow) {
      setFocusTarget({ key: nextRow.key, field: "distance" });
    } else {
      handleAdd();
    }
  }

  function focusNextInput(
    currentKey: string,
    currentField: "distance" | "fare",
    currentIndex: number,
  ) {
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
    if (currentField === "distance") {
      setFocusTarget({ key: currentKey, field: "fare" });
      return;
    }
    const nextRow = rows[currentIndex + 1];
    if (nextRow) {
      setFocusTarget({ key: nextRow.key, field: "distance" });
    } else {
      handleAdd();
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) {
      return;
    }
    setDeleting(true);
    try {
      await onDelete(pendingDelete.key);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Route className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Daily Trips
            </h2>
            <p className="text-xs text-slate-500">
              {rows.length} trip{rows.length === 1 ? "" : "s"} recorded
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Add Trip
        </button>
      </div>

      {loadError ? (
        <div className="m-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={onReload}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden />
            Retry
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-2 p-4 sm:p-5">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-11 animate-pulse rounded-lg bg-slate-100"
            />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Route className="h-6 w-6" aria-hidden />
          </span>
          <h3 className="mt-3 text-sm font-semibold text-slate-800">
            No trips for this date
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Add your first trip to start calculating distance, expenses, and
            profit automatically.
          </p>
          <button
            type="button"
            onClick={handleAdd}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add your first trip
          </button>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500">
                  <th className="w-20 border-b border-slate-100 px-4 py-2.5 font-semibold">
                    Trip No.
                  </th>
                  <th className="border-b border-slate-100 px-3 py-2.5 font-semibold">
                    Travel Distance ({DISTANCE_UNIT})
                  </th>
                  <th className="border-b border-slate-100 px-3 py-2.5 font-semibold">
                    Fare ({CURRENCY_SYMBOL})
                  </th>
                  <th className="border-b border-slate-100 px-3 py-2.5 text-right font-semibold">
                    Expense ({CURRENCY_SYMBOL})
                  </th>
                  <th className="border-b border-slate-100 px-3 py-2.5 text-right font-semibold">
                    Net Profit ({CURRENCY_SYMBOL})
                  </th>
                  <th className="border-b border-slate-100 px-3 py-2.5 text-right font-semibold">
                    Gross / KM
                  </th>
                  <th className="border-b border-slate-100 px-3 py-2.5 text-right font-semibold">
                    Profit %
                  </th>
                  <th className="w-16 border-b border-slate-100 px-4 py-2.5 text-right font-semibold">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {calculatedRows.map(
                  ({
                    row,
                    expense,
                    netProfit,
                    grossProfitPerKm,
                    fuelCost,
                    profitPercentage,
                  }, index) => (
                    <tr key={row.key} className="group">
                      <td className="border-b border-slate-100 px-4 py-1.5 text-sm font-medium text-slate-500">
                        {calculatedRows.length - index}
                      </td>
                      <td className="border-b border-slate-100 px-3 py-1.5">
                        <input
                          type="text"
                          inputMode="decimal"
                          enterKeyHint="done"
                          value={row.distance}
                          placeholder="0.00"
                          data-trip-key={row.key}
                          data-trip-field="distance"
                          aria-label={`Distance for trip ${index + 1}`}
                          onChange={(event) =>
                            onUpdate(row.key, "distance", event.target.value)
                          }
                          onBlur={() => {
                            onBlurRow(row.key);
                            ignoreNextBlur.current = false;
                            blurTimeoutRef.current = setTimeout(() => {
                              if (ignoreNextBlur.current) {
                                ignoreNextBlur.current = false;
                                return;
                              }
                              const active = document.activeElement as
                                | HTMLElement
                                | null;
                              const isTripInput =
                                active?.dataset.tripKey &&
                                active?.dataset.tripField;
                              if (!isTripInput) {
                                focusNextInput(row.key, "distance", index);
                              }
                            }, 100);
                          }}
                          onKeyDown={(event) =>
                            handleEnter(event, row, index, "distance")
                          }
                          className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-right text-sm tabular-nums text-slate-800 outline-none transition hover:border-slate-200 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
                        />
                      </td>
                      <td className="border-b border-slate-100 px-3 py-1.5">
                        <input
                          type="text"
                          inputMode="decimal"
                          enterKeyHint="done"
                          value={row.fare}
                          placeholder="0.00"
                          data-trip-key={row.key}
                          data-trip-field="fare"
                          aria-label={`Fare for trip ${index + 1}`}
                          onChange={(event) =>
                            onUpdate(row.key, "fare", event.target.value)
                          }
                          onBlur={() => {
                            onBlurRow(row.key);
                            ignoreNextBlur.current = false;
                            blurTimeoutRef.current = setTimeout(() => {
                              if (ignoreNextBlur.current) {
                                ignoreNextBlur.current = false;
                                return;
                              }
                              const active = document.activeElement as
                                | HTMLElement
                                | null;
                              const isTripInput =
                                active?.dataset.tripKey &&
                                active?.dataset.tripField;
                              if (!isTripInput) {
                                focusNextInput(row.key, "fare", index);
                              }
                            }, 100);
                          }}
                          onKeyDown={(event) =>
                            handleEnter(event, row, index, "fare")
                          }
                          className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-right text-sm tabular-nums text-slate-800 outline-none transition hover:border-slate-200 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
                        />
                      </td>
                    <td className="border-b border-slate-100 px-3 py-1.5 text-right tabular-nums text-slate-700">
                      <span className="block">{formatMoney(expense)}</span>
                      <span className="block text-[11px] text-slate-400">
                        {formatMoney(fuelCost)} fuel
                      </span>
                    </td>
                      <td
                        className={cn(
                          "border-b border-slate-100 px-3 py-1.5 text-right text-sm font-semibold tabular-nums",
                          netProfit < 0 ? "text-rose-600" : "text-emerald-600",
                        )}
                      >
                        {formatMoney(netProfit)}
                      </td>
                      <td
                        className="border-b border-slate-100 px-3 py-1.5 text-right text-sm tabular-nums text-slate-700"
                      >
                        {formatProfitPerKm(grossProfitPerKm)}
                      </td>
                      <td
                        className="border-b border-slate-100 px-3 py-1.5 text-right text-sm tabular-nums text-slate-700"
                      >
                        {formatProfitPercentage(profitPercentage)}
                      </td>
                      <td className="border-b border-slate-100 px-4 py-1.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setPendingDelete({
                              key: row.key,
                              number: calculatedRows.length - index,
                            })
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                          aria-label={`Delete trip ${index + 1}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 text-sm font-semibold text-slate-800">
                  <td className="px-4 py-3">Total</td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatNumber(displayTotals.distance)} {DISTANCE_UNIT}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatMoney(displayTotals.fare)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatMoney(displayTotals.expense)}
                  </td>
                  <td
                    className={cn(
                      "px-3 py-3 text-right tabular-nums",
                      displayTotals.netProfit < 0
                        ? "text-rose-600"
                        : "text-emerald-600",
                    )}
                  >
                    {formatMoney(displayTotals.netProfit)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-slate-700">
                    {formatProfitPerKm(totalsGrossPerKm)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-slate-700">
                    {formatProfitPercentage(
                      roundMoney(
                        safeDivide(
                          displayTotals.netProfit,
                          displayTotals.fare,
                        ) * 100,
                      ),
                    )}
                  </td>
                  <td />
                </tr>
                {hasAdjustmentDelta ? (
                  <tr className="bg-slate-50">
                    <td
                      colSpan={7}
                      className="px-4 pb-3 pt-0 text-right text-[11px] font-normal text-slate-400"
                    >
                      {adjustmentNote}
                    </td>
                  </tr>
                ) : null}
              </tfoot>
            </table>
          </div>

          <div className="space-y-2 p-4 md:hidden">
            {calculatedRows.map(
              ({
                row,
                expense,
                netProfit,
                grossProfitPerKm,
                fuelCost,
                profitPercentage,
              }, index) => (
                <div
                  key={row.key}
                  className="rounded-xl border border-slate-200 bg-white p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Trip {calculatedRows.length - index}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete({
                          key: row.key,
                          number: calculatedRows.length - index,
                        })
                      }
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Delete trip ${index + 1}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-500">
                      Distance ({DISTANCE_UNIT})
                      <input
                        type="text"
                        inputMode="decimal"
                        enterKeyHint="done"
                        value={row.distance}
                        placeholder="0.00"
                        data-trip-key={row.key}
                        data-trip-field="distance"
                        aria-label={`Distance for trip ${index + 1}`}
                        onChange={(event) =>
                          onUpdate(row.key, "distance", event.target.value)
                        }
                        onBlur={() => {
                          onBlurRow(row.key);
                          ignoreNextBlur.current = false;
                          blurTimeoutRef.current = setTimeout(() => {
                            if (ignoreNextBlur.current) {
                              ignoreNextBlur.current = false;
                              return;
                            }
                            const active = document.activeElement as
                              | HTMLElement
                              | null;
                            const isTripInput =
                              active?.dataset.tripKey &&
                              active?.dataset.tripField;
                            if (!isTripInput) {
                              focusNextInput(row.key, "distance", index);
                            }
                          }, 100);
                        }}
                        onKeyDown={(event) =>
                          handleEnter(event, row, index, "distance")
                        }
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-right text-sm tabular-nums text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-500">
                      Fare ({CURRENCY_SYMBOL})
                      <input
                        type="text"
                        inputMode="decimal"
                        enterKeyHint="done"
                        value={row.fare}
                        placeholder="0.00"
                        data-trip-key={row.key}
                        data-trip-field="fare"
                        aria-label={`Fare for trip ${index + 1}`}
                        onChange={(event) =>
                          onUpdate(row.key, "fare", event.target.value)
                        }
                        onBlur={() => {
                          onBlurRow(row.key);
                          ignoreNextBlur.current = false;
                          blurTimeoutRef.current = setTimeout(() => {
                            if (ignoreNextBlur.current) {
                              ignoreNextBlur.current = false;
                              return;
                            }
                            const active = document.activeElement as
                              | HTMLElement
                              | null;
                            const isTripInput =
                              active?.dataset.tripKey &&
                              active?.dataset.tripField;
                            if (!isTripInput) {
                              focusNextInput(row.key, "fare", index);
                            }
                          }, 100);
                        }}
                        onKeyDown={(event) =>
                          handleEnter(event, row, index, "fare")
                        }
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-right text-sm tabular-nums text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      />
                    </label>
                  </div>
                  <div className="mt-2 flex flex-col gap-1 text-xs sm:flex-row sm:items-center sm:justify-between">
                  <span className="min-w-0 break-words tabular-nums text-slate-500">
                    Expense{" "}
                    <span className="font-medium text-slate-700">
                      {formatMoney(expense)}
                    </span>{" "}
                    <span className="text-slate-400">
                      {formatMoney(fuelCost)} fuel
                    </span>
                  </span>
                    <span
                      className={cn(
                        "break-words font-semibold tabular-nums",
                        netProfit < 0 ? "text-rose-600" : "text-emerald-600",
                      )}
                    >
                      Net {formatMoney(netProfit)}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      Gross{" "}
                      <span className="font-medium text-slate-700">
                        {formatProfitPerKm(grossProfitPerKm)}
                      </span>
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      Profit{" "}
                      <span className="font-medium text-slate-700">
                        {formatProfitPercentage(profitPercentage)}
                      </span>
                    </span>
                  </div>
                </div>
              ),
            )}
            <div className="rounded-xl bg-slate-50 p-3 text-sm font-semibold text-slate-800">
              <div className="flex items-baseline justify-between gap-2">
                <span>Total distance</span>
                <span className="tabular-nums">
                  {formatNumber(displayTotals.distance)} {DISTANCE_UNIT}
                </span>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span>Total fare</span>
                <span className="tabular-nums">
                  {formatMoney(displayTotals.fare)}
                </span>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span>Total expense</span>
                <span className="tabular-nums">
                  {formatMoney(displayTotals.expense)}
                </span>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span>Net profit</span>
                <span
                  className={cn(
                    "tabular-nums",
                    displayTotals.netProfit < 0
                      ? "text-rose-600"
                      : "text-emerald-600",
                  )}
                >
                  {formatMoney(displayTotals.netProfit)}
                </span>
              </div>
              {hasAdjustmentDelta ? (
                <p className="mt-1.5 text-right text-[11px] font-normal text-slate-400">
                  {adjustmentNote}
                </p>
              ) : null}
            </div>
          </div>
        </>
      )}

      <div className="flex items-center gap-1.5 border-t border-slate-100 px-4 py-2.5 text-xs text-slate-400 sm:px-5">
        <CloudUpload className="h-3.5 w-3.5" aria-hidden />
        Changes save to the cloud automatically.
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={`Delete trip ${pendingDelete?.number ?? ""}?`}
        description="This trip will be permanently removed and all daily and monthly totals will be recalculated."
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!deleting) {
            setPendingDelete(null);
          }
        }}
      />
    </section>
  );
}
