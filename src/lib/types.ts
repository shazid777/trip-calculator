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
  totalFare: number;
  totalExpenses: number;
  totalFuel: number;
  totalMobil: number;
  totalSubscription: number;
  netProfit: number;
  grossProfitPerKm: number;
  profitPerKm: number;
}

export interface DailyHistoryRow {
  date: string;
  tripCount: number;
  totalDistance: number;
  totalFare: number;
  totalExpenses: number;
  totalFuel: number;
  totalMobil: number;
  totalSubscription: number;
  netProfit: number;
  grossProfitPerKm: number;
  profitPerKm: number;
}

export interface MonthlySummary extends SummaryMetrics {
  bestEarningDay: DailyHistoryRow | null;
  days: DailyHistoryRow[];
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
