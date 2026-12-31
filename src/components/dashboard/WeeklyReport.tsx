"use client";

import { useState } from "react";
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  Clock,
  Fuel,
  Gauge,
  Route,
  Star,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { ComponentType } from "react";
import type { WeeklySummary } from "@/lib/types";
import {
  formatDistance,
  formatMoneyValue,
  formatNumber,
  formatProfitPerKm,
} from "@/lib/format";
import { CURRENCY_SYMBOL, DISTANCE_UNIT } from "@/lib/constants";
import { formatDateLabel } from "@/lib/dates";
import { cn } from "@/lib/cn";

interface WeeklyReportProps {
  summary: WeeklySummary;
  loading: boolean;
  error: string | null;
}

export function WeeklyReport({
  summary,
  loading,
  error,
}: WeeklyReportProps) {
  const [expandedWeek, setExpandedWeek] = useState<number | null>(null);

  const netTone =
    summary.netProfit < 0 ? "text-rose-600" : "text-emerald-600";
  const perKmTone =
    summary.profitPerKm < 0 ? "text-rose-600" : "text-emerald-600";

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <BarChart3 className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Weekly Performance
            </h2>
            <p className="text-xs text-slate-500">
              Week-by-week breakdown for this month
            </p>
          </div>
        </div>
      </div>

      {error ? (
        <div className="m-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : loading ? (
        <div className="grid grid-cols-2 gap-3 p-4 sm:p-5 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="h-20 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : summary.weeks.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <CalendarDays className="h-5 w-5" aria-hidden />
          </span>
          <p className="mt-3 text-sm font-medium text-slate-700">
            No weekly data for this month
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Record trips to build your weekly review.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 p-4 sm:p-5 lg:grid-cols-4">
            <MetricTile
              icon={Route}
              label="Total Distance"
              value={`${formatNumber(summary.totalDistance)} ${DISTANCE_UNIT}`}
            />
            <MetricTile
              icon={Clock}
              label="Total Trips"
              value={formatNumber(summary.totalTrips)}
            />
            <MetricTile
              icon={Wallet}
              label="Total Fare"
              value={`${CURRENCY_SYMBOL}${formatMoneyValue(summary.totalFare)}`}
            />
            <MetricTile
              icon={Fuel}
              label="Total Expenses"
              value={`${CURRENCY_SYMBOL}${formatMoneyValue(summary.totalExpenses)}`}
            />
            <MetricTile
              icon={summary.netProfit < 0 ? TrendingDown : TrendingUp}
              label="Net Profit"
              value={`${CURRENCY_SYMBOL}${formatMoneyValue(summary.netProfit)}`}
              valueClassName={netTone}
            />
            <MetricTile
              icon={Gauge}
              label="Profit / KM"
              value={`${CURRENCY_SYMBOL}${formatMoneyValue(summary.profitPerKm ?? 0)}/${DISTANCE_UNIT}`}
              valueClassName={perKmTone}
            />
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-amber-700">
                <Star className="h-3.5 w-3.5" aria-hidden />
                Best Week
              </div>
              {summary.bestWeek ? (
                <>
                  <p className="mt-1.5 break-words text-sm font-semibold text-slate-900">
                    Week {summary.bestWeek.weekNumber}
                    {" · "}
                    {summary.bestWeek.label}
                  </p>
                  <p
                    className={cn(
                      "break-words text-sm font-semibold tabular-nums",
                      summary.bestWeek.netProfit < 0
                        ? "text-rose-600"
                        : "text-emerald-600",
                    )}
                  >
                    {CURRENCY_SYMBOL}
                    {formatMoneyValue(summary.bestWeek.netProfit)}
                  </p>
                </>
              ) : (
                <p className="mt-1.5 text-sm text-slate-500">No data</p>
              )}
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-rose-700">
                <TrendingDown className="h-3.5 w-3.5" aria-hidden />
                Worst Week
              </div>
              {summary.worstWeek ? (
                <>
                  <p className="mt-1.5 break-words text-sm font-semibold text-slate-900">
                    Week {summary.worstWeek.weekNumber}
                    {" · "}
                    {summary.worstWeek.label}
                  </p>
                  <p
                    className={cn(
                      "break-words text-sm font-semibold tabular-nums",
                      summary.worstWeek.netProfit < 0
                        ? "text-rose-600"
                        : "text-emerald-600",
                    )}
                  >
                    {CURRENCY_SYMBOL}
                    {formatMoneyValue(summary.worstWeek.netProfit)}
                  </p>
                </>
              ) : (
                <p className="mt-1.5 text-sm text-slate-500">No data</p>
              )}
            </div>
          </div>

          <div className="border-t border-slate-100 px-4 pb-4">
            {summary.weeks.map((week) => {
              const isExpanded = expandedWeek === week.weekNumber;
              return (
                <div
                  key={week.weekNumber}
                  className="border border-slate-200 rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedWeek(isExpanded ? null : week.weekNumber)
                    }
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left bg-slate-50 hover:bg-slate-100 transition"
                    aria-expanded={isExpanded}
                  >
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-sm font-medium text-blue-600">
                        Week {week.weekNumber}
                        <ChevronDown
                          className={cn(
                            "h-3.5 w-3.5 shrink-0 transition-transform",
                            isExpanded ? "rotate-180" : "",
                          )}
                          aria-hidden
                        />
                      </span>
                      <span className="text-xs text-slate-500">
                        {week.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm font-semibold tabular-nums">
                      <span className={cn(week.netProfit < 0 ? "text-rose-600" : "text-emerald-600")}>
                        {CURRENCY_SYMBOL}{formatMoneyValue(week.netProfit)}
                      </span>
                    </div>
                  </button>
                  {isExpanded && (
                    <div className="border-t border-slate-100 px-4 py-3">
                      <div className="grid grid-cols-2 gap-4 text-xs text-slate-500">
                        <span>
                          Trips{" "}
                          <span className="font-medium tabular-nums text-slate-700">
                            {formatNumber(week.tripCount)}
                          </span>
                        </span>
                        <span className="text-right">
                          Distance{" "}
                          <span className="font-medium tabular-nums text-slate-700">
                            {formatDistance(week.totalDistance)}
                          </span>
                        </span>
                        <span>
                          Fare{" "}
                          <span className="font-medium tabular-nums text-slate-700">
                            {formatMoneyValue(week.totalFare)}
                          </span>
                        </span>
                        <span className="text-right">
                          Avg Trip Value{" "}
                          <span className="font-medium tabular-nums text-slate-700">
                            {formatMoneyValue(week.averageTripValue)}
                          </span>
                        </span>
                        <span>
                          Expenses{" "}
                          <span className="font-medium tabular-nums text-slate-700">
                            {formatMoneyValue(week.totalExpenses)}
                          </span>
                        </span>
                        <span className="text-right">
                          Net Profit{" "}
                          <span
                            className={cn(
                              "font-medium tabular-nums",
                              week.netProfit < 0
                                ? "text-rose-600"
                                : "text-emerald-600",
                            )}
                          >
                            {formatMoneyValue(week.netProfit)}
                          </span>
                        </span>
                        <span className="col-span-2">
                          Profit/KM{" "}
                          <span
                            className={cn(
                              "font-medium tabular-nums",
                              week.profitPerKm < 0
                                ? "text-rose-600"
                                : "text-slate-700",
                            )}
                          >
                            {formatProfitPerKm(week.profitPerKm)}
                          </span>
                        </span>
                      </div>

                      {week.bestDay || week.worstDay || week.bestKmDay || week.worstKmDay ? (
                        <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                          <div className="col-span-2 rounded-lg border border-slate-200 p-2">
                            <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                              <Star className="h-3 w-3" aria-hidden />
                              Best Day
                            </div>
                            <p className="mt-1 break-words text-sm font-semibold text-slate-900">
                              {formatDateLabel(week.bestDay?.date ?? "—")}
                            </p>
                            <p className="text-sm font-semibold tabular-nums text-emerald-600">
                              {CURRENCY_SYMBOL}
                              {formatMoneyValue(
                                week.bestDay?.netProfit ?? 0,
                              )}
                            </p>
                          </div>
                          <div className="col-span-2 rounded-lg border border-slate-200 p-2">
                            <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                              <TrendingDown className="h-3 w-3" aria-hidden />
                              Worst Day
                            </div>
                            <p className="mt-1 break-words text-sm font-semibold text-slate-900">
                              {formatDateLabel(week.worstDay?.date ?? "—")}
                            </p>
                            <p className="text-sm font-semibold tabular-nums text-rose-600">
                              {CURRENCY_SYMBOL}
                              {formatMoneyValue(
                                week.worstDay?.netProfit ?? 0,
                              )}
                            </p>
                          </div>
                          <div className="rounded-lg border border-slate-200 p-2">
                            <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                              <Route className="h-3 w-3" aria-hidden />
                              Best KM
                            </div>
                            <p className="mt-1 break-words text-sm font-semibold text-slate-900">
                              {formatDateLabel(week.bestKmDay?.date ?? "—")}
                            </p>
                            <p className="text-sm font-semibold tabular-nums text-emerald-600">
                              {formatProfitPerKm(
                                week.bestKmDay?.grossProfitPerKm ?? 0,
                              )}
                            </p>
                          </div>
                          <div className="rounded-lg border border-slate-200 p-2">
                            <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                              <TrendingDown className="h-3 w-3" aria-hidden />
                              Worst KM
                            </div>
                            <p className="mt-1 break-words text-sm font-semibold text-slate-900">
                              {formatDateLabel(week.worstKmDay?.date ?? "—")}
                            </p>
                            <p className="text-sm font-semibold tabular-nums text-rose-600">
                              {formatProfitPerKm(
                                week.worstKmDay?.grossProfitPerKm ?? 0,
                              )}
                            </p>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

function MetricTile({
  icon: Icon,
  label,
  value,
  valueClassName,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 p-3">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
        <Icon className="h-3.5 w-3.5 text-slate-400" aria-hidden />
        {label}
      </div>
      <p
        className={cn(
          "mt-1.5 break-words text-sm font-semibold leading-tight tracking-tight tabular-nums text-slate-900 sm:text-base",
          valueClassName,
        )}
      >
        {value}
      </p>
    </div>
  );
}
