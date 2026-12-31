export interface Trip {
  id: string;
  user_id: string;
  trip_date: string;
  distance: number;
  fare: number;
  expense_rate: number;
  created_at: string;
  updated_at: string;
}

export interface TripInsert {
  id: string;
  user_id: string;
  trip_date: string;
  distance: number;
  fare: number;
  expense_rate: number;
}

export interface TripFinancials {
  expense: number;
  netProfit: number;
  grossProfitPerKm: number;
  fuelCost: number;
  mobilCost: number;
  subscriptionCost: number;
}

export interface SummaryMetrics {
  tripCount: number;
  totalDistance: number;
  averageKmPerTrip: number;
  averageTripValue: number;
  totalFare: number;
  totalExpenses: number;
  totalFuel: number;
  totalMobil: number;
  totalSubscription: number;
  totalFuelAdjustment: number;
  totalMobilAdjustment: number;
  totalSubscriptionAdjustment: number;
  totalProfitAdjustment: number;
  netProfit: number;
  grossProfitPerKm: number;
  profitPerKm: number;
}

export interface DailyHistoryRow {
  date: string;
  tripCount: number;
  totalDistance: number;
  averageTripValue: number;
  totalFare: number;
  totalExpenses: number;
  totalFuel: number;
  totalMobil: number;
  totalSubscription: number;
  totalFuelAdjustment: number;
  totalMobilAdjustment: number;
  totalSubscriptionAdjustment: number;
  totalProfitAdjustment: number;
  netProfit: number;
  grossProfitPerKm: number;
  profitPerKm: number;
}

export interface MonthlySummary extends SummaryMetrics {
  bestEarningDay: DailyHistoryRow | null;
  days: DailyHistoryRow[];
}

export interface WeekInfo {
  weekNumber: number;
  start: string;
  end: string;
  label: string;
}

export interface WeeklyStats extends SummaryMetrics {
  weekNumber: number;
  start: string;
  end: string;
  label: string;
  bestDay: DailyHistoryRow | null;
  worstDay: DailyHistoryRow | null;
  bestKmDay: DailyHistoryRow | null;
  worstKmDay: DailyHistoryRow | null;
}

export interface WeeklySummary {
  weeks: WeeklyStats[];
  bestWeek: WeeklyStats | null;
  worstWeek: WeeklyStats | null;
  bestKmWeek: WeeklyStats | null;
  worstKmWeek: WeeklyStats | null;
  totalTrips: number;
  totalDistance: number;
  totalFare: number;
  totalExpenses: number;
  netProfit: number;
  profitPerKm: number;
}

export interface MonthInfo {
  year: number;
  month: number;
  start: string;
  end: string;
  label: string;
  value: string;
}

export interface CalculableTrip {
  distance: number;
  fare: number;
  expense_rate: number;
}

export interface DatedCalculableTrip extends CalculableTrip {
  trip_date: string;
}

export interface TripExportRow {
  trip_date?: string;
  tripNumber: number;
  distance: number;
  fare: number;
  expense: number;
  netProfit: number;
}

export type ExpenseAdjustmentCategory =
  | "fuel"
  | "mobil"
  | "subscription"
  | "profit";

/**
 * Manual per-day correction. Signed.
 * Expense categories (fuel/mobil): positive adds expense, negative reduces it.
 * "subscription": tracking only (prepaid) — never affects total expenses
 * or net profit.
 * "profit": positive adds to net profit directly, negative reduces it
 * (expenses unchanged).
 */
export interface ExpenseAdjustment {
  id: string;
  user_id: string;
  adjustment_date: string;
  category: ExpenseAdjustmentCategory;
  amount: number;
  reason: string;
  created_at: string;
  updated_at: string;
}

export interface ExpenseAdjustmentInsert {
  id: string;
  user_id: string;
  adjustment_date: string;
  category: ExpenseAdjustmentCategory;
  amount: number;
  reason: string;
}

export interface CalculableAdjustment {
  category: ExpenseAdjustmentCategory;
  amount: number;
}

export interface DatedCalculableAdjustment extends CalculableAdjustment {
  adjustment_date: string;
}
