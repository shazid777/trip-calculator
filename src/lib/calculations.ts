import type {
  CalculableTrip,
  DailyHistoryRow,
  DatedCalculableTrip,
  MonthlySummary,
  SummaryMetrics,
  TripFinancials,
} from "./types";
import {
  DEC5_ADJUSTMENT_DATE,
  DEC5_FUEL_ADJUSTMENT,
  FUEL_RATE_PER_KM,
  MOBIL_RATE_PER_KM,
  SUBSCRIPTION_PER_KM,
} from "./constants.ts";

export function toSafeNumber(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }
  return parsed;
}

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundDistance(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function safeDivide(numerator: number, denominator: number): number {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator)) {
    return 0;
  }
  if (denominator === 0) {
    return 0;
  }
  return numerator / denominator;
}

export function calculateTripFinancials(
  distance: number,
  fare: number,
): TripFinancials {
  const safeDistance = toSafeNumber(distance);
  const safeFare = toSafeNumber(fare);
  const fuelCost = roundMoney(safeDistance * FUEL_RATE_PER_KM);
  const mobilCost = roundMoney(safeDistance * MOBIL_RATE_PER_KM);
  const subscriptionCost = roundMoney(safeDistance * SUBSCRIPTION_PER_KM);
  const expense = roundMoney(fuelCost + mobilCost + subscriptionCost);
  const netProfit = roundMoney(safeFare - expense);
  const grossProfitPerKm = roundMoney(safeDivide(safeFare, safeDistance));
  return { expense, netProfit, grossProfitPerKm, fuelCost, mobilCost, subscriptionCost };
}

export function summarizeTrips(trips: CalculableTrip[]): SummaryMetrics {
  let totalDistance = 0;
  let totalFare = 0;
  let totalExpenses = 0;
  let totalFuel = 0;
  let totalMobil = 0;
  let totalSubscription = 0;

  for (const trip of trips) {
    const financials = calculateTripFinancials(
      trip.distance,
      trip.fare,
    );
    totalDistance += toSafeNumber(trip.distance);
    totalFare += toSafeNumber(trip.fare);
    totalExpenses += financials.expense;
    totalFuel += financials.fuelCost;
    totalMobil += financials.mobilCost;
    totalSubscription += financials.subscriptionCost;
  }

  const tripCount = trips.length;
  const netProfit = roundMoney(totalFare - totalExpenses);
  const roundedDistance = roundDistance(totalDistance);
  const roundedFare = roundMoney(totalFare);

  return {
    tripCount,
    totalDistance: roundedDistance,
    averageKmPerTrip: roundDistance(safeDivide(roundedDistance, tripCount)),
    totalFare: roundedFare,
    totalExpenses: roundMoney(totalExpenses),
    totalFuel: roundMoney(totalFuel),
    totalMobil: roundMoney(totalMobil),
    totalSubscription: roundMoney(totalSubscription),
    netProfit,
    grossProfitPerKm: roundMoney(safeDivide(roundedFare, roundedDistance)),
    profitPerKm: roundMoney(safeDivide(netProfit, roundedDistance)),
  };
}

export function groupTripsByDate(
  trips: DatedCalculableTrip[],
): DailyHistoryRow[] {
  const groups = new Map<string, CalculableTrip[]>();

  for (const trip of trips) {
    const existing = groups.get(trip.trip_date);
    const entry: CalculableTrip = {
      distance: trip.distance,
      fare: trip.fare,
      expense_rate: trip.expense_rate,
    };
    if (existing) {
      existing.push(entry);
    } else {
      groups.set(trip.trip_date, [entry]);
    }
  }

  return Array.from(groups.entries())
    .map(([date, dayTrips]) => {
      const metrics = summarizeTrips(dayTrips);
      return {
        date,
        tripCount: metrics.tripCount,
        totalDistance: metrics.totalDistance,
        totalFare: metrics.totalFare,
        totalExpenses: metrics.totalExpenses,
        totalFuel: metrics.totalFuel,
        totalMobil: metrics.totalMobil,
        totalSubscription: metrics.totalSubscription,
        netProfit: metrics.netProfit,
        grossProfitPerKm: metrics.grossProfitPerKm,
        profitPerKm: metrics.profitPerKm,
      };
    })
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function summarizeMonth(trips: DatedCalculableTrip[]): MonthlySummary {
  const days = groupTripsByDate(trips);

  const metrics = days.reduce<SummaryMetrics>((accumulator, day) => ({
    tripCount: accumulator.tripCount + day.tripCount,
    totalDistance: accumulator.totalDistance + day.totalDistance,
    totalFare: accumulator.totalFare + day.totalFare,
    totalExpenses: accumulator.totalExpenses + day.totalExpenses,
    totalFuel: accumulator.totalFuel + day.totalFuel,
    totalMobil: accumulator.totalMobil + day.totalMobil,
    totalSubscription: accumulator.totalSubscription + day.totalSubscription,
    averageKmPerTrip: 0,
    netProfit: accumulator.netProfit + day.netProfit,
    grossProfitPerKm: 0,
    profitPerKm: 0,
  }), {
    tripCount: 0,
    totalDistance: 0,
    totalFare: 0,
    totalExpenses: 0,
    totalFuel: 0,
    totalMobil: 0,
    totalSubscription: 0,
    averageKmPerTrip: 0,
    netProfit: 0,
    grossProfitPerKm: 0,
    profitPerKm: 0,
  });

  metrics.averageKmPerTrip = roundDistance(
    safeDivide(metrics.totalDistance, metrics.tripCount),
  );
  metrics.grossProfitPerKm = roundMoney(
    safeDivide(metrics.totalFare, metrics.totalDistance),
  );
  metrics.profitPerKm = roundMoney(
    safeDivide(metrics.netProfit, metrics.totalDistance),
  );

  const bestEarningDay = days.reduce<DailyHistoryRow | null>((best, day) => {
    if (!best || day.netProfit > best.netProfit) {
      return day;
    }
    return best;
  }, null);

  return {
    ...metrics,
    bestEarningDay,
    days,
  };
}

export function applyDec5FuelAdjustment(
  summary: SummaryMetrics,
  date: string
): SummaryMetrics {
  if (date !== DEC5_ADJUSTMENT_DATE) {
    return summary;
  }
  const adjustedFuel = roundMoney(
    summary.totalFuel - DEC5_FUEL_ADJUSTMENT
  );
  const adjustedExpenses = roundMoney(
    summary.totalExpenses - DEC5_FUEL_ADJUSTMENT
  );
  const adjustedNetProfit = roundMoney(
    summary.netProfit + DEC5_FUEL_ADJUSTMENT
  );
  return {
    ...summary,
    totalFuel: adjustedFuel,
    totalExpenses: adjustedExpenses,
    netProfit: adjustedNetProfit,
  };
}
