"use client";

import {
  Banknote,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  Fuel,
  Gauge,
  Route,
  Star,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { ComponentType } from "react";
import type { MonthInfo, MonthlySummary } from "@/lib/types";
import { formatMoneyValue, formatNumber } from "@/lib/format";
import { CURRENCY_SYMBOL, DISTANCE_UNIT } from "@/lib/constants";
import { formatDateLabel, shiftMonth } from "@/lib/dates";
import { cn } from "@/lib/cn";

interface MonthlyReportProps {
  month: MonthInfo;
  summary: MonthlySummary;
  loading: boolean;
  error: string | null;
  onMonthChange: (monthValue: string) => void;
}

export function MonthlyReport({
  month,
  summary,
  loading,
  error,
  onMonthChange,
}: MonthlyReportProps) {
  const netTone =
    summary.netProfit < 0 ? "text-rose-600" : "text-emerald-600";
  const perKmTone =
    summary.profitPerKm < 0 ? "text-rose-600" : "text-emerald-600";
  const grossPerKmTone =
    summary.grossProfitPerKm < 0 ? "text-rose-600" : "text-emerald-600";

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <BarChart3 className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Monthly Performance
            </h2>
            <p className="text-xs text-slate-500">{month.label}</p>
          </div>
        </div>

        <div className="flex w-full items-center gap-1.5 sm:w-auto">
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonth(month.value, -1))}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <input
            type="month"
            value={month.value}
            onChange={(event) => {
              if (event.target.value) {
                onMonthChange(event.target.value);
              }
            }}
            className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 sm:flex-none"
            aria-label="Select report month"
          />
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonth(month.value, 1))}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>

      {error ? (
        <div className="m-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 p-4 sm:p-5 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="h-20 animate-pulse rounded-xl bg-slate-100"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 p-4 sm:p-5 lg:grid-cols-4">
          <MetricTile
            icon={Route}
            label="Total Distance"
            value={`${formatNumber(summary.totalDistance)} ${DISTANCE_UNIT}`}
          />
          <MetricTile
            icon={Clock}
            label="Total Trips"
            value={formatNumber(summary.tripCount)}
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
            icon={Droplets}
            label="Fuel"
            value={`${CURRENCY_SYMBOL}${formatMoneyValue(summary.totalFuel)}`}
          />
          <MetricTile
            icon={Droplets}
            label="Mobil"
            value={`${CURRENCY_SYMBOL}${formatMoneyValue(summary.totalMobil)}`}
          />
          <MetricTile
            icon={Clock}
            label="Subscription (prepaid)"
            value={`${CURRENCY_SYMBOL}${formatMoneyValue(summary.totalSubscription)}`}
          />
          <MetricTile
            icon={summary.netProfit < 0 ? TrendingDown : TrendingUp}
            label="Net Profit"
            value={`${CURRENCY_SYMBOL}${formatMoneyValue(summary.netProfit)}`}
            valueClassName={netTone}
          />
          <MetricTile
            icon={Gauge}
            label="Avg KM / Trip"
            value={`${formatNumber(summary.averageKmPerTrip)} ${DISTANCE_UNIT}`}
          />
          <MetricTile
            icon={Banknote}
            label="Avg Trip Value"
            value={`${CURRENCY_SYMBOL}${formatMoneyValue(summary.averageTripValue)}`}
          />
          <MetricTile
            icon={Fuel}
            label="Profit / KM"
            value={`${CURRENCY_SYMBOL}${formatMoneyValue(summary.profitPerKm)}/${DISTANCE_UNIT}`}
            valueClassName={perKmTone}
          />
          <MetricTile
            icon={Gauge}
            label="Gross / KM"
            value={`${CURRENCY_SYMBOL}${formatMoneyValue(summary.grossProfitPerKm)}/${DISTANCE_UNIT}`}
            valueClassName={grossPerKmTone}
          />
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-amber-700">
              <Star className="h-3.5 w-3.5" aria-hidden />
              Best Earning Day
            </div>
            {summary.bestEarningDay ? (
              <>
                <p className="mt-1.5 break-words text-sm font-semibold text-slate-900">
                  {formatDateLabel(summary.bestEarningDay.date)}
                </p>
                <p
                  className={cn(
                    "break-words text-sm font-semibold tabular-nums",
                    summary.bestEarningDay.netProfit < 0
                      ? "text-rose-600"
                      : "text-emerald-600",
                  )}
                >
                  {CURRENCY_SYMBOL}
                  {formatMoneyValue(summary.bestEarningDay.netProfit)}
                </p>
              </>
            ) : (
              <p className="mt-1.5 text-sm text-slate-500">No trips yet</p>
            )}
          </div>
        </div>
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
