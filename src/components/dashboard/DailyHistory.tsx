"use client";

import { CalendarDays, ChevronRight, History } from "lucide-react";
import type { DailyHistoryRow, SummaryMetrics } from "@/lib/types";
import {
  formatDistance,
  formatMoney,
  formatNumber,
  formatProfitPerKm,
} from "@/lib/format";
import { formatDateLabel } from "@/lib/dates";
import { cn } from "@/lib/cn";

interface DailyHistoryProps {
  days: DailyHistoryRow[];
  totals: SummaryMetrics;
  loading: boolean;
  onSelectDate: (date: string) => void;
}

export function DailyHistory({
  days,
  totals,
  loading,
  onSelectDate,
}: DailyHistoryProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <History className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Daily Performance History
            </h2>
            <p className="text-xs text-slate-500">
              One row per working day
            </p>
          </div>
        </div>
        <span className="hidden text-xs text-slate-400 sm:block">
          Tap a date to open it
        </span>
      </div>

      {loading ? (
        <div className="space-y-2 p-4 sm:p-5">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-10 animate-pulse rounded-lg bg-slate-100"
            />
          ))}
        </div>
      ) : days.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <CalendarDays className="h-5 w-5" aria-hidden />
          </span>
          <p className="mt-3 text-sm font-medium text-slate-700">
            No performance data for this month
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Record trips to build your daily history.
          </p>
        </div>
      ) : (
        <>
          <div className="divide-y divide-slate-100 md:hidden">
            {days.map((day) => (
              <button
                key={day.date}
                type="button"
                onClick={() => onSelectDate(day.date)}
                className="flex w-full flex-col gap-2 px-4 py-3 text-left transition hover:bg-slate-50/70"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-blue-600">
                    {formatDateLabel(day.date)}
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-sm font-semibold tabular-nums",
                      day.netProfit < 0 ? "text-rose-600" : "text-emerald-600",
                    )}
                  >
                    {formatMoney(day.netProfit)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span>
                    Trips{" "}
                    <span className="font-medium tabular-nums text-slate-700">
                      {formatNumber(day.tripCount)}
                    </span>
                  </span>
                  <span className="text-right">
                    Distance{" "}
                    <span className="font-medium tabular-nums text-slate-700">
                      {formatDistance(day.totalDistance)}
                    </span>
                  </span>
                  <span>
                    Fare{" "}
                    <span className="font-medium tabular-nums text-slate-700">
                      {formatMoney(day.totalFare)}
                    </span>
                  </span>
                  <span className="text-right">
                    Avg Trip Value{" "}
                    <span className="font-medium tabular-nums text-slate-700">
                      {formatMoney(day.averageTripValue)}
                    </span>
                  </span>
                  <span className="text-right">
                    Expenses{" "}
                    <span className="font-medium tabular-nums text-slate-700">
                      {formatMoney(day.totalExpenses)}
                    </span>
                  </span>
                  <span className="col-span-2">
                    Profit/KM{" "}
                    <span
                      className={cn(
                        "font-medium tabular-nums",
                        day.profitPerKm < 0
                          ? "text-rose-600"
                          : "text-slate-700",
                      )}
                    >
                      {formatProfitPerKm(day.profitPerKm)}
                    </span>
                  </span>
                  <span className="col-span-2">
                    Gross/KM{" "}
                    <span
                      className={cn(
                        "font-medium tabular-nums",
                        day.grossProfitPerKm < 0
                          ? "text-rose-600"
                          : "text-slate-700",
                      )}
                    >
                      {formatProfitPerKm(day.grossProfitPerKm)}
                    </span>
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="border-t border-slate-100 bg-slate-50 px-4 py-3 md:hidden">
            <div className="flex items-center justify-between gap-3 text-sm font-semibold text-slate-800">
              <span>Month total</span>
              <span
                className={cn(
                  "tabular-nums",
                  totals.netProfit < 0 ? "text-rose-600" : "text-emerald-600",
                )}
              >
                {formatMoney(totals.netProfit)}
              </span>
            </div>
            <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-500">
              <span>
                Trips{" "}
                <span className="font-medium tabular-nums text-slate-700">
                  {formatNumber(totals.tripCount)}
                </span>
              </span>
              <span className="text-right">
                Distance{" "}
                <span className="font-medium tabular-nums text-slate-700">
                  {formatDistance(totals.totalDistance)}
                </span>
              </span>
              <span>
                Fare{" "}
                <span className="font-medium tabular-nums text-slate-700">
                  {formatMoney(totals.totalFare)}
                </span>
              </span>
              <span className="text-right">
                Avg Trip Value{" "}
                <span className="font-medium tabular-nums text-slate-700">
                  {formatMoney(totals.averageTripValue)}
                </span>
              </span>
              <span className="text-right">
                Expenses{" "}
                <span className="font-medium tabular-nums text-slate-700">
                  {formatMoney(totals.totalExpenses)}
                </span>
              </span>
              <span className="col-span-2">
                Profit/KM{" "}
                <span
                  className={cn(
                    "font-medium tabular-nums",
                    totals.profitPerKm < 0
                      ? "text-rose-600"
                      : "text-slate-700",
                  )}
                >
                  {formatProfitPerKm(totals.profitPerKm)}
                </span>
              </span>
              <span className="col-span-2">
                Gross/KM{" "}
                <span
                  className={cn(
                    "font-medium tabular-nums",
                    totals.grossProfitPerKm < 0
                      ? "text-rose-600"
                      : "text-slate-700",
                  )}
                >
                  {formatProfitPerKm(totals.grossProfitPerKm)}
                </span>
              </span>
            </div>
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[680px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500">
                <th className="border-b border-slate-100 px-4 py-2.5 font-semibold">
                  Date
                </th>
                <th className="border-b border-slate-100 px-3 py-2.5 text-right font-semibold">
                  Trips
                </th>
                <th className="border-b border-slate-100 px-3 py-2.5 text-right font-semibold">
                  Total KM
                </th>
                <th className="border-b border-slate-100 px-3 py-2.5 text-right font-semibold">
                  Fare
                </th>
                <th className="border-b border-slate-100 px-3 py-2.5 text-right font-semibold">
                  Avg Trip Value
                </th>
                <th className="border-b border-slate-100 px-3 py-2.5 text-right font-semibold">
                  Expenses
                </th>
                <th className="border-b border-slate-100 px-3 py-2.5 text-right font-semibold">
                  Net Profit
                </th>
                <th className="border-b border-slate-100 px-4 py-2.5 text-right font-semibold">
                  Profit/KM
                </th>
                <th className="border-b border-slate-100 px-4 py-2.5 text-right font-semibold">
                  Gross/KM
                </th>
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr key={day.date} className="transition hover:bg-slate-50/70">
                  <td className="border-b border-slate-100 px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => onSelectDate(day.date)}
                      className="inline-flex items-center gap-1.5 font-medium text-blue-600 hover:text-blue-700 hover:underline"
                    >
                      {formatDateLabel(day.date)}
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </td>
                  <td className="border-b border-slate-100 px-3 py-2.5 text-right tabular-nums text-slate-700">
                    {formatNumber(day.tripCount)}
                  </td>
                  <td className="border-b border-slate-100 px-3 py-2.5 text-right tabular-nums text-slate-700">
                    {formatDistance(day.totalDistance)}
                  </td>
                  <td className="border-b border-slate-100 px-3 py-2.5 text-right tabular-nums text-slate-700">
                    {formatMoney(day.totalFare)}
                  </td>
                  <td className="border-b border-slate-100 px-3 py-2.5 text-right tabular-nums text-slate-700">
                    {formatMoney(day.averageTripValue)}
                  </td>
                  <td className="border-b border-slate-100 px-3 py-2.5 text-right tabular-nums text-slate-700">
                    {formatMoney(day.totalExpenses)}
                  </td>
                  <td
                    className={cn(
                      "border-b border-slate-100 px-3 py-2.5 text-right font-semibold tabular-nums",
                      day.netProfit < 0 ? "text-rose-600" : "text-emerald-600",
                    )}
                  >
                    {formatMoney(day.netProfit)}
                  </td>
                  <td
                    className={cn(
                      "border-b border-slate-100 px-4 py-2.5 text-right font-medium tabular-nums",
                      day.profitPerKm < 0
                        ? "text-rose-600"
                        : "text-slate-700",
                    )}
                  >
                    {formatProfitPerKm(day.profitPerKm)}
                  </td>
                  <td
                    className={cn(
                      "border-b border-slate-100 px-4 py-2.5 text-right font-medium tabular-nums",
                      day.grossProfitPerKm < 0
                        ? "text-rose-600"
                        : "text-slate-700",
                    )}
                  >
                    {formatProfitPerKm(day.grossProfitPerKm)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 text-sm font-semibold text-slate-800">
                <td className="px-4 py-3">Month total</td>
                <td className="px-3 py-3 text-right tabular-nums">
                  {formatNumber(totals.tripCount)}
                </td>
                <td className="px-3 py-3 text-right tabular-nums">
                  {formatDistance(totals.totalDistance)}
                </td>
                <td className="px-3 py-3 text-right tabular-nums">
                  {formatMoney(totals.totalFare)}
                </td>
                <td className="px-3 py-3 text-right tabular-nums">
                  {formatMoney(totals.averageTripValue)}
                </td>
                <td className="px-3 py-3 text-right tabular-nums">
                  {formatMoney(totals.totalExpenses)}
                </td>
                <td
                  className={cn(
                    "px-3 py-3 text-right tabular-nums",
                    totals.netProfit < 0
                      ? "text-rose-600"
                      : "text-emerald-600",
                  )}
                >
                  {formatMoney(totals.netProfit)}
                </td>
                <td
                  className={cn(
                    "px-4 py-3 text-right tabular-nums",
                    totals.profitPerKm < 0 ? "text-rose-600" : "text-slate-800",
                  )}
                >
                  {formatProfitPerKm(totals.profitPerKm)}
                </td>
                <td
                  className={cn(
                    "px-4 py-3 text-right tabular-nums",
                    totals.grossProfitPerKm < 0 ? "text-rose-600" : "text-slate-800",
                  )}
                >
                  {formatProfitPerKm(totals.grossProfitPerKm)}
                </td>
              </tr>
            </tfoot>
          </table>
          </div>
        </>
      )}
    </section>
  );
}
