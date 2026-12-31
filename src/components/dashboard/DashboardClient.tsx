"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AlertCircle, CheckCircle2, CloudOff, X } from "lucide-react";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useDailyTrips } from "@/hooks/useDailyTrips";
import { useMonthlyTrips } from "@/hooks/useMonthlyTrips";
import { useExpenseRate } from "@/hooks/useExpenseRate";
import { useExpenseAdjustments } from "@/hooks/useExpenseAdjustments";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import type { WeeklySummary } from "@/lib/types";
import {
  applyDec5FuelAdjustment,
  applyDec5FuelAdjustmentToMonthly,
  applyDec6FuelAdjustment,
  applyDec6FuelAdjustmentToMonthly,
  applyExpenseAdjustments,
  applyExpenseAdjustmentsToMonthly,
  calculateTripFinancials,
  summarizeMonth,
  summarizeTrips,
  summarizeWeeks,
} from "@/lib/calculations";
import { parseAmountInput } from "@/lib/numbers";
import { DEC5_ADJUSTMENT_DATE, DEC6_ADJUSTMENT_DATE } from "@/lib/constants";
import { downloadCsv } from "@/lib/csv";
import {
  formatDateLabel,
  getMonthInfo,
  getMonthValueFromDate,
  monthValueToDateValue,
  todayDateValue,
} from "@/lib/dates";
import { DashboardHeader } from "./DashboardHeader";
import { DateSelector } from "./DateSelector";
import { ExpenseRateField } from "./ExpenseRateField";
import { ExportButtons } from "./ExportButtons";
import { SummaryCards } from "./SummaryCards";
import { TripTable } from "./TripTable";
import { MonthlyReport } from "./MonthlyReport";
import { WeeklyReport } from "./WeeklyReport";
import { DailyHistory } from "./DailyHistory";
import { ExpenseBreakdownDialog } from "./ExpenseBreakdownDialog";
import { NetProfitDialog } from "./NetProfitDialog";
import { cn } from "@/lib/cn";

interface DashboardClientProps {
  userId: string;
  email: string;
  initialDate: string;
}

interface ToastState {
  type: "error" | "success";
  message: string;
}

export function DashboardClient({
  userId,
  email,
  initialDate,
}: DashboardClientProps) {
  const [client, setClient] = useState<SupabaseClient<Database> | null>(null);
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [reportMonthValue, setReportMonthValue] = useState(() =>
    getMonthValueFromDate(initialDate),
  );
  const [refreshToken, setRefreshToken] = useState(0);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [expenseBreakdownOpen, setExpenseBreakdownOpen] = useState(false);
  const [netProfitOpen, setNetProfitOpen] = useState(false);

  const { isOnline } = useOnlineStatus();

  const dateEditedRef = useRef(false);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const swRegisteredRef = useRef(false);

  const { expenseRate, setExpenseRate } = useExpenseRate();

  useEffect(() => {
    if (swRegisteredRef.current || typeof window === "undefined") {
      return;
    }
    swRegisteredRef.current = true;
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        if (registration.waiting) {
          registration.waiting.postMessage("skipWaiting");
        }
      })
      .catch(() => {
        // Service worker registration failed; app still works without it.
      });
  }, []);

  useEffect(() => {
    try {
      setClient(getSupabaseBrowserClient());
    } catch (error) {
      setToast({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to initialize the cloud connection.",
      });
    }
  }, []);

  useEffect(() => {
    if (dateEditedRef.current) {
      return;
    }
    const clientToday = todayDateValue();
    setSelectedDate((current) => (current === clientToday ? current : clientToday));
  }, []);

  const showError = useCallback((message: string) => {
    setToast({ type: "error", message });
  }, []);

  const scheduleMonthlyRefresh = useCallback(() => {
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
    }
    refreshTimerRef.current = setTimeout(() => {
      setRefreshToken((token) => token + 1);
    }, 500);
  }, []);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const {
    rows: dailyRows,
    loading: dailyLoading,
    loadError: dailyError,
    saveState,
    lastSavedAt,
    updateRow,
    addRow,
    removeRow,
    flush: flushDaily,
    saveRowNow,
    retry: retrySave,
    reload: reloadDaily,
  } = useDailyTrips({
    client,
    userId,
    date: selectedDate,
    expenseRate,
    isOnline,
    onChanged: scheduleMonthlyRefresh,
    onError: showError,
  });

  useEffect(() => {
    setReportMonthValue(getMonthValueFromDate(selectedDate));
  }, [selectedDate]);

  const reportMonth = useMemo(
    () => getMonthInfo(monthValueToDateValue(reportMonthValue)),
    [reportMonthValue],
  );

  const {
    trips: monthlyTrips,
    loading: monthlyLoading,
    error: monthlyError,
  } = useMonthlyTrips({
    client,
    userId,
    start: reportMonth.start,
    end: reportMonth.end,
    refreshToken,
    isOnline,
  });

  const {
    daily: dailyAdjustments,
    monthly: monthlyAdjustments,
    saving: adjustmentSaving,
    addAdjustment,
    removeAdjustment,
  } = useExpenseAdjustments({
    client,
    userId,
    date: selectedDate,
    start: reportMonth.start,
    end: reportMonth.end,
    refreshToken,
    isOnline,
    onChanged: scheduleMonthlyRefresh,
    onError: showError,
  });

  const summary = useMemo(() => {
    const calculable = dailyRows
      .filter(
        (row) =>
          row.persisted ||
          row.distance.trim() !== "" ||
          row.fare.trim() !== "",
      )
      .map((row) => ({
        distance: parseAmountInput(row.distance),
        fare: parseAmountInput(row.fare),
        expense_rate: row.persisted
          ? (row.expenseRate ?? expenseRate)
          : expenseRate,
      }));
    let result = summarizeTrips(calculable);
    result = applyDec5FuelAdjustment(result, selectedDate);
    result = applyDec6FuelAdjustment(result, selectedDate);
    result = applyExpenseAdjustments(result, dailyAdjustments);
    return result;
  }, [dailyRows, expenseRate, selectedDate, dailyAdjustments]);

  const monthlySummary = useMemo(() => {
    let result = summarizeMonth(monthlyTrips);
    if (
      reportMonth.start <= DEC5_ADJUSTMENT_DATE &&
      DEC5_ADJUSTMENT_DATE <= reportMonth.end
    ) {
      result = applyDec5FuelAdjustmentToMonthly(result);
    }
    if (
      reportMonth.start <= DEC6_ADJUSTMENT_DATE &&
      DEC6_ADJUSTMENT_DATE <= reportMonth.end
    ) {
      result = applyDec6FuelAdjustmentToMonthly(result);
    }
    result = applyExpenseAdjustmentsToMonthly(result, monthlyAdjustments);
    return result;
  }, [monthlyTrips, reportMonth.start, reportMonth.end, monthlyAdjustments]);

  const weeklySummary = useMemo<WeeklySummary>(() => {
    const [yearStr, monthStr] = reportMonth.value.split("-");
    const year = Number(yearStr);
    const month = Number(monthStr);
    return summarizeWeeks(monthlySummary.days, year, month);
  }, [monthlySummary.days, reportMonth.value]);

  const handleDateChange = useCallback(
    (nextDate: string) => {
      if (!nextDate || nextDate === selectedDate) {
        return;
      }
      dateEditedRef.current = true;
      void (async () => {
        await flushDaily();
        setSelectedDate(nextDate);
      })();
    },
    [flushDaily, selectedDate],
  );

  const handleReportMonthChange = useCallback((value: string) => {
    setReportMonthValue(value);
  }, []);

  function handleExportDaily() {
    try {
      const entries = dailyRows
        .filter(
          (row) =>
            row.persisted ||
            row.distance.trim() !== "" ||
            row.fare.trim() !== "",
        )
        .map((row, index) => {
          const distance = parseAmountInput(row.distance);
          const fare = parseAmountInput(row.fare);
          const rate = row.persisted
            ? (row.expenseRate ?? expenseRate)
            : expenseRate;
          const {
            expense,
            netProfit,
            grossProfitPerKm,
            fuelCost,
            mobilCost,
        } = calculateTripFinancials(distance, fare);
          return [
            dailyRows.length - index,
            distance,
            fare,
            expense,
            fuelCost,
            mobilCost,
            netProfit,
            grossProfitPerKm,
            rate,
          ];
        });

      const csvRows: (string | number)[][] = [
        ["Trip Calculator - Daily Report"],
        ["Date", formatDateLabel(selectedDate)],
        [],
        [
          "Trip No.",
          "Distance (KM)",
          "Fare (BDT)",
          "Expense (BDT)",
          "Fuel (BDT)",
          "Mobil (BDT)",
          "Net Profit (BDT)",
          "Gross / KM (BDT/KM)",
          "Expense Rate (BDT/KM)",
        ],
        ...entries,
        [],
        [
          "Totals",
          summary.totalDistance,
          summary.totalFare,
          summary.totalExpenses,
          summary.totalFuel,
          summary.totalMobil,
          summary.netProfit,
          summary.grossProfitPerKm,
          "",
        ],
        ["Subscription — prepaid, not in expenses (BDT)", summary.totalSubscription],
        ["Fuel Adjustments (manual, BDT)", summary.totalFuelAdjustment],
        ["Mobil Adjustments (manual, BDT)", summary.totalMobilAdjustment],
        [
          "Subscription Adjustments (manual, BDT)",
          summary.totalSubscriptionAdjustment,
        ],
        ["Profit Adjustments (manual, BDT)", summary.totalProfitAdjustment],
        ["Average KM per Trip", summary.averageKmPerTrip],
        ["Average Trip Value (BDT)", summary.averageTripValue],
        ["Profit per KM", summary.profitPerKm],
        ["Gross per KM", summary.grossProfitPerKm],
      ];

      downloadCsv(`trip-calculator-daily-${selectedDate}.csv`, csvRows);
      setToast({ type: "success", message: "Daily report exported as CSV." });
    } catch {
      setToast({ type: "error", message: "Could not export the daily report." });
    }
  }

  function handleExportMonthly() {
    try {
      const counter = new Map<string, number>();
      const entries = monthlyTrips.map((trip) => {
        const nextNumber = (counter.get(trip.trip_date) ?? 0) + 1;
        counter.set(trip.trip_date, nextNumber);
        const {
          expense,
          netProfit,
          grossProfitPerKm,
          fuelCost,
          mobilCost,
        } = calculateTripFinancials(trip.distance, trip.fare);
        return [
          trip.trip_date,
          nextNumber,
          trip.distance,
          trip.fare,
          expense,
          fuelCost,
          mobilCost,
          netProfit,
          grossProfitPerKm,
          trip.expense_rate,
        ];
      });

      const csvRows: (string | number)[][] = [
        ["Trip Calculator - Monthly Report"],
        ["Month", reportMonth.label],
        [],
        [
          "Trip Date",
          "Trip No.",
          "Distance (KM)",
          "Fare (BDT)",
          "Expense (BDT)",
          "Fuel (BDT)",
          "Mobil (BDT)",
          "Net Profit (BDT)",
          "Gross / KM (BDT/KM)",
          "Expense Rate (BDT/KM)",
        ],
        ...entries,
        [],
        [
          "Monthly Totals",
          "",
          monthlySummary.totalDistance,
          monthlySummary.totalFare,
          monthlySummary.totalExpenses,
          monthlySummary.totalFuel,
          monthlySummary.totalMobil,
          monthlySummary.netProfit,
          monthlySummary.grossProfitPerKm,
          "",
        ],
        [
          "Subscription — prepaid, not in expenses (BDT)",
          monthlySummary.totalSubscription,
        ],
        ["Fuel Adjustments (manual, BDT)", monthlySummary.totalFuelAdjustment],
        ["Mobil Adjustments (manual, BDT)", monthlySummary.totalMobilAdjustment],
        [
          "Subscription Adjustments (manual, BDT)",
          monthlySummary.totalSubscriptionAdjustment,
        ],
        [
          "Profit Adjustments (manual, BDT)",
          monthlySummary.totalProfitAdjustment,
        ],
        ["Total Trips", monthlySummary.tripCount],
        ["Average KM per Trip", monthlySummary.averageKmPerTrip],
        ["Average Trip Value (BDT)", monthlySummary.averageTripValue],
        ["Profit per KM", monthlySummary.profitPerKm],
        ["Gross per KM", monthlySummary.grossProfitPerKm],
        [
          "Best Earning Day",
          monthlySummary.bestEarningDay?.date ?? "N/A",
          "",
          "",
          "",
          monthlySummary.bestEarningDay?.netProfit ?? "",
          "",
        ],
      ];

      downloadCsv(
        `trip-calculator-monthly-${reportMonth.value}.csv`,
        csvRows,
      );
      setToast({ type: "success", message: "Monthly report exported as CSV." });
    } catch {
      setToast({
        type: "error",
        message: "Could not export the monthly report.",
      });
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardHeader
        email={email}
        selectedDate={selectedDate}
        saveState={saveState}
        lastSavedAt={lastSavedAt}
        onRetry={retrySave}
        onBeforeSignOut={flushDaily}
      />

      {!isOnline && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 mb-4">
            <div className="flex items-center gap-2">
              <CloudOff className="h-4 w-4 text-amber-600" aria-hidden />
              <span className="text-sm font-medium text-amber-800">
                You are offline. Trips are saved locally and will sync when you
                reconnect.
              </span>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6 sm:py-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
            <DateSelector
              value={selectedDate}
              onChange={handleDateChange}
              disabled={dailyLoading && dailyRows.length === 0}
            />
            <ExpenseRateField
              value={expenseRate}
              onChange={setExpenseRate}
            />
            <ExportButtons
              onExportDaily={handleExportDaily}
              onExportMonthly={handleExportMonthly}
              dailyDisabled={dailyLoading}
              monthlyDisabled={monthlyLoading}
            />
            <div className="ml-auto hidden max-w-xs text-right text-xs text-slate-400 lg:block">
              Expense uses the rate saved with each trip. Changing the rate only
              affects new trips.
            </div>
          </div>
        </section>

        <SummaryCards
          summary={summary}
          onExpenseClick={() => setExpenseBreakdownOpen(true)}
          onNetProfitClick={() => setNetProfitOpen(true)}
        />

        <TripTable
          rows={dailyRows}
          loading={dailyLoading}
          loadError={dailyError}
          expenseRate={expenseRate}
          summary={summary}
          onUpdate={updateRow}
          onAdd={addRow}
          onDelete={removeRow}
          onBlurRow={saveRowNow}
          onReload={reloadDaily}
        />

        <MonthlyReport
          month={reportMonth}
          summary={monthlySummary}
          loading={monthlyLoading}
          error={monthlyError}
          onMonthChange={handleReportMonthChange}
        />

        <WeeklyReport
          summary={weeklySummary}
          loading={monthlyLoading}
          error={monthlyError}
        />

        <DailyHistory
          days={monthlySummary.days}
          totals={monthlySummary}
          loading={monthlyLoading}
          onSelectDate={handleDateChange}
        />

        <div className="flex flex-col items-center gap-2 pb-6 pt-1 text-center text-xs text-slate-400">
          <p>Trip Calculator · Currency: BDT (৳) · Distance: kilometres</p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-slate-600">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-slate-600">
              Terms
            </Link>
          </div>
        </div>
      </main>

      <ExpenseBreakdownDialog
        open={expenseBreakdownOpen}
        onClose={() => setExpenseBreakdownOpen(false)}
        periodLabel={formatDateLabel(selectedDate)}
        selectedDate={selectedDate}
        totalDistance={summary.totalDistance}
        totalFuel={summary.totalFuel}
        totalMobil={summary.totalMobil}
        totalSubscription={summary.totalSubscription}
        totalExpenses={summary.totalExpenses}
        adjustments={dailyAdjustments}
        onAddAdjustment={(amount, reason, category) =>
          addAdjustment(amount, reason, category)
        }
        onRemoveAdjustment={(id) => removeAdjustment(id)}
        adjustmentSaving={adjustmentSaving}
        isOnline={isOnline}
      />

      <NetProfitDialog
        open={netProfitOpen}
        onClose={() => setNetProfitOpen(false)}
        periodLabel={formatDateLabel(selectedDate)}
        totalFare={summary.totalFare}
        totalExpenses={summary.totalExpenses}
        netProfit={summary.netProfit}
        adjustments={dailyAdjustments}
        onAddAdjustment={(amount, reason) => addAdjustment(amount, reason, "profit")}
        onRemoveAdjustment={(id) => removeAdjustment(id)}
        adjustmentSaving={adjustmentSaving}
        isOnline={isOnline}
      />

      {toast ? (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className={cn(
            "fixed bottom-4 left-4 right-4 z-50 flex items-start gap-2 rounded-xl border px-4 py-3 text-sm shadow-lg sm:left-auto sm:right-6 sm:max-w-sm",
            toast.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700",
          )}
        >
          {toast.type === "error" ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          )}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="rounded p-0.5 opacity-70 transition hover:opacity-100"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ) : null}
    </div>
  );
}
