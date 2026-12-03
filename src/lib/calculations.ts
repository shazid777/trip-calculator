import type {
  CalculableTrip,
  DailyHistoryRow,
  DatedCalculableTrip,
  MonthlySummary,
  SummaryMetrics,
  TripFinancials,
} from "./types";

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
  expenseRate: number,
): TripFinancials {
  const safeDistance = toSafeNumber(distance);
  const safeFare = toSafeNumber(fare);
  const safeRate = toSafeNumber(expenseRate);
  const expense = roundMoney(safeDistance * safeRate);
  const netProfit = roundMoney(safeFare - expense);
  const grossProfitPerKm = roundMoney(safeDivide(safeFare, safeDistance));
  return { expense, netProfit, grossProfitPerKm };
}

export function summarizeTrips(trips: CalculableTrip[]): SummaryMetrics {
  let totalDistance = 0;
  let totalFare = 0;
  let totalExpenses = 0;

  for (const trip of trips) {
    const financials = calculateTripFinancials(
      trip.distance,
      trip.fare,
      trip.expense_rate,
    );
    totalDistance += toSafeNumber(trip.distance);
    totalFare += toSafeNumber(trip.fare);
    totalExpenses += financials.expense;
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
        netProfit: metrics.netProfit,
        grossProfitPerKm: metrics.grossProfitPerKm,
        profitPerKm: metrics.profitPerKm,
      };
    })
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function summarizeMonth(trips: DatedCalculableTrip[]): MonthlySummary {
  const metrics = summarizeTrips(trips);
  const days = groupTripsByDate(trips);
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
