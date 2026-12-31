import type {
  CalculableAdjustment,
  CalculableTrip,
  DatedCalculableAdjustment,
  DailyHistoryRow,
  DatedCalculableTrip,
  MonthlySummary,
  SummaryMetrics,
  TripFinancials,
  WeeklyStats,
  WeeklySummary,
} from "./types";
import {
  DEC5_ADJUSTMENT_DATE,
  DEC5_FUEL_ADJUSTMENT,
  DEC6_ADJUSTMENT_DATE,
  DEC6_FUEL_ADJUSTMENT,
  FUEL_RATE_PER_KM,
  MOBIL_RATE_PER_KM,
  SUBSCRIPTION_PER_KM,
} from "./constants.ts";
import {
  formatWeekLabel,
  getWeekBoundaries,
  toDateInputValue,
} from "./dates.ts";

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
  // Fuel is the only expense. Mobil and Uber subscription are prepaid /
  // tracking-only: tracked and shown via mobilCost / subscriptionCost, but
  // never included in expense (and therefore never deducted from net profit).
  const expense = roundMoney(fuelCost);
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
    averageTripValue: roundMoney(safeDivide(roundedFare, tripCount)),
    totalFare: roundedFare,
    totalExpenses: roundMoney(totalExpenses),
    totalFuel: roundMoney(totalFuel),
    totalMobil: roundMoney(totalMobil),
    totalSubscription: roundMoney(totalSubscription),
    totalFuelAdjustment: 0,
    totalMobilAdjustment: 0,
    totalSubscriptionAdjustment: 0,
    totalProfitAdjustment: 0,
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
        averageTripValue: metrics.averageTripValue,
        totalFare: metrics.totalFare,
        totalExpenses: metrics.totalExpenses,
        totalFuel: metrics.totalFuel,
        totalMobil: metrics.totalMobil,
        totalSubscription: metrics.totalSubscription,
        totalFuelAdjustment: metrics.totalFuelAdjustment,
        totalMobilAdjustment: metrics.totalMobilAdjustment,
        totalSubscriptionAdjustment: metrics.totalSubscriptionAdjustment,
        totalProfitAdjustment: metrics.totalProfitAdjustment,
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
    totalFuelAdjustment:
      accumulator.totalFuelAdjustment + (day.totalFuelAdjustment ?? 0),
    totalMobilAdjustment:
      accumulator.totalMobilAdjustment + (day.totalMobilAdjustment ?? 0),
    totalSubscriptionAdjustment:
      accumulator.totalSubscriptionAdjustment +
      (day.totalSubscriptionAdjustment ?? 0),
    totalProfitAdjustment:
      accumulator.totalProfitAdjustment + (day.totalProfitAdjustment ?? 0),
    averageKmPerTrip: 0,
    averageTripValue: 0,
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
    totalFuelAdjustment: 0,
    totalMobilAdjustment: 0,
    totalSubscriptionAdjustment: 0,
    totalProfitAdjustment: 0,
    averageKmPerTrip: 0,
    averageTripValue: 0,
    netProfit: 0,
    grossProfitPerKm: 0,
    profitPerKm: 0,
  });

  metrics.averageKmPerTrip = roundDistance(
    safeDivide(metrics.totalDistance, metrics.tripCount),
  );
  metrics.averageTripValue = roundMoney(
    safeDivide(metrics.totalFare, metrics.tripCount),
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

export function summarizeWeeks(
  days: DailyHistoryRow[],
  year: number,
  month: number,
): WeeklySummary {
  const weekBoundaries = getWeekBoundaries(year, month);

  if (days.length === 0) {
    return {
      weeks: [],
      bestWeek: null,
      worstWeek: null,
      bestKmWeek: null,
      worstKmWeek: null,
      totalTrips: 0,
      totalDistance: 0,
      totalFare: 0,
      totalExpenses: 0,
      netProfit: 0,
      profitPerKm: 0,
    };
  }

  const weeks = weekBoundaries.map(({ start, end }, index) => {
    const startStr = toDateInputValue(start);
    const endStr = toDateInputValue(end);
    const weekDays = days.filter(
      (day) => day.date >= startStr && day.date <= endStr,
    );

    const stats = weekDays.reduce<SummaryMetrics>(
      (accumulator, day) => ({
        tripCount: accumulator.tripCount + day.tripCount,
        totalDistance: accumulator.totalDistance + day.totalDistance,
        totalFare: accumulator.totalFare + day.totalFare,
        totalExpenses: accumulator.totalExpenses + day.totalExpenses,
        totalFuel: accumulator.totalFuel + day.totalFuel,
        totalMobil: accumulator.totalMobil + day.totalMobil,
        totalSubscription: accumulator.totalSubscription + day.totalSubscription,
        totalFuelAdjustment:
          accumulator.totalFuelAdjustment + (day.totalFuelAdjustment ?? 0),
        totalMobilAdjustment:
          accumulator.totalMobilAdjustment + (day.totalMobilAdjustment ?? 0),
        totalSubscriptionAdjustment:
          accumulator.totalSubscriptionAdjustment +
          (day.totalSubscriptionAdjustment ?? 0),
        totalProfitAdjustment:
          accumulator.totalProfitAdjustment + (day.totalProfitAdjustment ?? 0),
        averageKmPerTrip: 0,
        averageTripValue: 0,
        netProfit: accumulator.netProfit + day.netProfit,
        grossProfitPerKm: 0,
        profitPerKm: 0,
      }),
      {
        tripCount: 0,
        totalDistance: 0,
        totalFare: 0,
        totalExpenses: 0,
        totalFuel: 0,
        totalMobil: 0,
        totalSubscription: 0,
        totalFuelAdjustment: 0,
        totalMobilAdjustment: 0,
        totalSubscriptionAdjustment: 0,
        totalProfitAdjustment: 0,
        averageKmPerTrip: 0,
        averageTripValue: 0,
        netProfit: 0,
        grossProfitPerKm: 0,
        profitPerKm: 0,
      },
    );

    stats.averageKmPerTrip = roundDistance(
      safeDivide(stats.totalDistance, stats.tripCount),
    );
    stats.averageTripValue = roundMoney(
      safeDivide(stats.totalFare, stats.tripCount),
    );
    stats.grossProfitPerKm = roundMoney(
      safeDivide(stats.totalFare, stats.totalDistance),
    );
    stats.profitPerKm = roundMoney(
      safeDivide(stats.netProfit, stats.totalDistance),
    );

    const bestDay =
      weekDays.length > 0
        ? weekDays.reduce<DailyHistoryRow | null>((best, day) => {
            if (!best || day.netProfit > best.netProfit) {
              return day;
            }
            return best;
          }, null)
        : null;
    const worstDay =
      weekDays.length > 0
        ? weekDays.reduce<DailyHistoryRow | null>((worst, day) => {
            if (!worst || day.netProfit < worst.netProfit) {
              return day;
            }
            return worst;
          }, null)
        : null;
    const bestKmDay =
      weekDays.length > 0
        ? weekDays.reduce<DailyHistoryRow | null>((best, day) => {
            if (!best || day.grossProfitPerKm > best.grossProfitPerKm) {
              return day;
            }
            return best;
          }, null)
        : null;
    const worstKmDay =
      weekDays.length > 0
        ? weekDays.reduce<DailyHistoryRow | null>((worst, day) => {
            if (!worst || day.grossProfitPerKm < worst.grossProfitPerKm) {
              return day;
            }
            return worst;
          }, null)
        : null;

    return {
      ...stats,
      weekNumber: index + 1,
      start: toDateInputValue(start),
      end: toDateInputValue(end),
      label: formatWeekLabel(start, end),
      bestDay,
      worstDay,
      bestKmDay,
      worstKmDay,
    };
  });

  const bestWeek =
    weeks.length > 0
      ? weeks.reduce<WeeklyStats | null>((best, week) => {
          if (!best || week.netProfit > best.netProfit) {
            return week;
          }
          return best;
        }, null)
      : null;
  const worstWeek =
    weeks.length > 0
      ? weeks.reduce<WeeklyStats | null>((worst, week) => {
          if (!worst || week.netProfit < worst.netProfit) {
            return week;
          }
          return worst;
        }, null)
      : null;
  const bestKmWeek =
    weeks.length > 0
      ? weeks.reduce<WeeklyStats | null>((best, week) => {
          if (!best || week.totalDistance > best.totalDistance) {
            return week;
          }
          return best;
        }, null)
      : null;
  const worstKmWeek =
    weeks.length > 0
      ? weeks.reduce<WeeklyStats | null>((worst, week) => {
          if (!worst || week.totalDistance < worst.totalDistance) {
            return week;
          }
          return worst;
        }, null)
      : null;

  const totalTrips = weeks.reduce((acc, week) => acc + week.tripCount, 0);
  const totalDistance = weeks.reduce((acc, week) => acc + week.totalDistance, 0);
  const totalFare = weeks.reduce((acc, week) => acc + week.totalFare, 0);
  const totalExpenses = weeks.reduce((acc, week) => acc + week.totalExpenses, 0);
  const netProfit = weeks.reduce((acc, week) => acc + week.netProfit, 0);
  const profitPerKm = roundMoney(safeDivide(netProfit, totalDistance));

  return {
    weeks,
    bestWeek,
    worstWeek,
    bestKmWeek,
    worstKmWeek,
    totalTrips,
    totalDistance,
    totalFare,
    totalExpenses,
    netProfit,
    profitPerKm,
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

export function applyDec5FuelAdjustmentToMonthly(
  summary: MonthlySummary
): MonthlySummary {
  const dec5Index = summary.days.findIndex(
    (day) => day.date === DEC5_ADJUSTMENT_DATE
  );
  if (dec5Index === -1) {
    return summary;
  }

  const adjustedDays = [...summary.days];
  const dec5Day = adjustedDays[dec5Index];
  adjustedDays[dec5Index] = {
    ...dec5Day,
    totalFuel: roundMoney(dec5Day.totalFuel - DEC5_FUEL_ADJUSTMENT),
    totalExpenses: roundMoney(dec5Day.totalExpenses - DEC5_FUEL_ADJUSTMENT),
    netProfit: roundMoney(dec5Day.netProfit + DEC5_FUEL_ADJUSTMENT),
  };

  const aggregate = adjustedDays.reduce<SummaryMetrics>(
    (accumulator, day) => ({
      tripCount: accumulator.tripCount + day.tripCount,
      totalDistance: accumulator.totalDistance + day.totalDistance,
      totalFare: accumulator.totalFare + day.totalFare,
      totalExpenses: accumulator.totalExpenses + day.totalExpenses,
      totalFuel: accumulator.totalFuel + day.totalFuel,
      totalMobil: accumulator.totalMobil + day.totalMobil,
      totalSubscription: accumulator.totalSubscription + day.totalSubscription,
      totalFuelAdjustment:
        accumulator.totalFuelAdjustment + (day.totalFuelAdjustment ?? 0),
      totalMobilAdjustment:
        accumulator.totalMobilAdjustment + (day.totalMobilAdjustment ?? 0),
      totalSubscriptionAdjustment:
        accumulator.totalSubscriptionAdjustment +
        (day.totalSubscriptionAdjustment ?? 0),
      totalProfitAdjustment:
        accumulator.totalProfitAdjustment + (day.totalProfitAdjustment ?? 0),
      averageKmPerTrip: 0,
      averageTripValue: 0,
      netProfit: accumulator.netProfit + day.netProfit,
      grossProfitPerKm: 0,
      profitPerKm: 0,
    }),
    {
      tripCount: 0,
      totalDistance: 0,
      totalFare: 0,
      totalExpenses: 0,
      totalFuel: 0,
      totalMobil: 0,
      totalSubscription: 0,
      totalFuelAdjustment: 0,
      totalMobilAdjustment: 0,
      totalSubscriptionAdjustment: 0,
      totalProfitAdjustment: 0,
      averageKmPerTrip: 0,
      averageTripValue: 0,
      netProfit: 0,
      grossProfitPerKm: 0,
      profitPerKm: 0,
    }
  );

  aggregate.averageKmPerTrip = roundDistance(
    safeDivide(aggregate.totalDistance, aggregate.tripCount)
  );
  aggregate.averageTripValue = roundMoney(
    safeDivide(aggregate.totalFare, aggregate.tripCount)
  );
  aggregate.grossProfitPerKm = roundMoney(
    safeDivide(aggregate.totalFare, aggregate.totalDistance)
  );
  aggregate.profitPerKm = roundMoney(
    safeDivide(aggregate.netProfit, aggregate.totalDistance)
  );

  const bestEarningDay = adjustedDays.reduce<DailyHistoryRow | null>(
    (best, day) => {
      if (!best || day.netProfit > best.netProfit) {
        return day;
      }
      return best;
    },
    null
  );

  return {
    ...aggregate,
    bestEarningDay,
    days: adjustedDays,
  };
}

export function applyDec6FuelAdjustment(
  summary: SummaryMetrics,
  date: string
): SummaryMetrics {
  if (date !== DEC6_ADJUSTMENT_DATE) {
    return summary;
  }
  const adjustedFuel = roundMoney(
    summary.totalFuel - DEC6_FUEL_ADJUSTMENT
  );
  const adjustedExpenses = roundMoney(
    summary.totalExpenses - DEC6_FUEL_ADJUSTMENT
  );
  const adjustedNetProfit = roundMoney(
    summary.netProfit + DEC6_FUEL_ADJUSTMENT
  );
  return {
    ...summary,
    totalFuel: adjustedFuel,
    totalExpenses: adjustedExpenses,
    netProfit: adjustedNetProfit,
  };
}

export function applyDec6FuelAdjustmentToMonthly(
  summary: MonthlySummary
): MonthlySummary {
  const dec6Index = summary.days.findIndex(
    (day) => day.date === DEC6_ADJUSTMENT_DATE
  );
  if (dec6Index === -1) {
    return summary;
  }

  const adjustedDays = [...summary.days];
  const dec6Day = adjustedDays[dec6Index];
  adjustedDays[dec6Index] = {
    ...dec6Day,
    totalFuel: roundMoney(dec6Day.totalFuel - DEC6_FUEL_ADJUSTMENT),
    totalExpenses: roundMoney(dec6Day.totalExpenses - DEC6_FUEL_ADJUSTMENT),
    netProfit: roundMoney(dec6Day.netProfit + DEC6_FUEL_ADJUSTMENT),
  };

  const aggregate = adjustedDays.reduce<SummaryMetrics>(
    (accumulator, day) => ({
      tripCount: accumulator.tripCount + day.tripCount,
      totalDistance: accumulator.totalDistance + day.totalDistance,
      totalFare: accumulator.totalFare + day.totalFare,
      totalExpenses: accumulator.totalExpenses + day.totalExpenses,
      totalFuel: accumulator.totalFuel + day.totalFuel,
      totalMobil: accumulator.totalMobil + day.totalMobil,
      totalSubscription: accumulator.totalSubscription + day.totalSubscription,
      totalFuelAdjustment:
        accumulator.totalFuelAdjustment + (day.totalFuelAdjustment ?? 0),
      totalMobilAdjustment:
        accumulator.totalMobilAdjustment + (day.totalMobilAdjustment ?? 0),
      totalSubscriptionAdjustment:
        accumulator.totalSubscriptionAdjustment +
        (day.totalSubscriptionAdjustment ?? 0),
      totalProfitAdjustment:
        accumulator.totalProfitAdjustment + (day.totalProfitAdjustment ?? 0),
      averageKmPerTrip: 0,
      averageTripValue: 0,
      netProfit: accumulator.netProfit + day.netProfit,
      grossProfitPerKm: 0,
      profitPerKm: 0,
    }),
    {
      tripCount: 0,
      totalDistance: 0,
      totalFare: 0,
      totalExpenses: 0,
      totalFuel: 0,
      totalMobil: 0,
      totalSubscription: 0,
      totalFuelAdjustment: 0,
      totalMobilAdjustment: 0,
      totalSubscriptionAdjustment: 0,
      totalProfitAdjustment: 0,
      averageKmPerTrip: 0,
      averageTripValue: 0,
      netProfit: 0,
      grossProfitPerKm: 0,
      profitPerKm: 0,
    }
  );

  aggregate.averageKmPerTrip = roundDistance(
    safeDivide(aggregate.totalDistance, aggregate.tripCount)
  );
  aggregate.averageTripValue = roundMoney(
    safeDivide(aggregate.totalFare, aggregate.tripCount)
  );
  aggregate.grossProfitPerKm = roundMoney(
    safeDivide(aggregate.totalFare, aggregate.totalDistance)
  );
  aggregate.profitPerKm = roundMoney(
    safeDivide(aggregate.netProfit, aggregate.totalDistance)
  );

  const bestEarningDay = adjustedDays.reduce<DailyHistoryRow | null>(
    (best, day) => {
      if (!best || day.netProfit > best.netProfit) {
        return day;
      }
      return best;
    },
    null
  );

  return {
    ...aggregate,
    bestEarningDay,
    days: adjustedDays,
  };
}

function toSafeSignedAmount(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? roundMoney(parsed) : 0;
}

export function sumAdjustments(
  adjustments: CalculableAdjustment[],
  category?: CalculableAdjustment["category"],
): number {
  return roundMoney(
    adjustments.reduce((total, adjustment) => {
      if (category && adjustment.category !== category) {
        return total;
      }
      return total + toSafeSignedAmount(adjustment.amount);
    }, 0),
  );
}

/**
 * Apply signed manual adjustments to a summary.
 * "fuel": positive adds to fuel expense (and total expenses); negative
 * reduces it. Net profit moves the opposite way.
 * "mobil": tracking only (prepaid) — moves totalMobil /
 * totalMobilAdjustment, but never total expenses or net profit.
 * "subscription": tracking only (prepaid) — moves totalSubscription /
 * totalSubscriptionAdjustment, but never total expenses or net profit.
 * "profit" category: positive adds to net profit directly, negative
 * reduces it; expenses are unchanged.
 */
export function applyExpenseAdjustments(
  summary: SummaryMetrics,
  adjustments: CalculableAdjustment[] = [],
): SummaryMetrics {
  if (adjustments.length === 0) {
    return summary;
  }
  const fuelAdjustment = sumAdjustments(adjustments, "fuel");
  const mobilAdjustment = sumAdjustments(adjustments, "mobil");
  const subscriptionAdjustment = sumAdjustments(adjustments, "subscription");
  const profitAdjustment = sumAdjustments(adjustments, "profit");
  // Only fuel adjustments affect expenses. Mobil and subscription are
  // prepaid / tracking-only and are excluded from totalAdjustment.
  const totalAdjustment = roundMoney(fuelAdjustment);
  if (
    totalAdjustment === 0 &&
    mobilAdjustment === 0 &&
    profitAdjustment === 0 &&
    subscriptionAdjustment === 0
  ) {
    return summary;
  }
  const totalExpenses = roundMoney(summary.totalExpenses + totalAdjustment);
  const netProfit = roundMoney(
    summary.totalFare - totalExpenses + profitAdjustment,
  );
  return {
    ...summary,
    totalFuel: roundMoney(summary.totalFuel + fuelAdjustment),
    totalMobil: roundMoney(summary.totalMobil + mobilAdjustment),
    totalSubscription: roundMoney(
      summary.totalSubscription + subscriptionAdjustment,
    ),
    totalFuelAdjustment: roundMoney(
      (summary.totalFuelAdjustment ?? 0) + fuelAdjustment,
    ),
    totalMobilAdjustment: roundMoney(
      (summary.totalMobilAdjustment ?? 0) + mobilAdjustment,
    ),
    totalSubscriptionAdjustment: roundMoney(
      (summary.totalSubscriptionAdjustment ?? 0) + subscriptionAdjustment,
    ),
    totalProfitAdjustment: roundMoney(
      (summary.totalProfitAdjustment ?? 0) + profitAdjustment,
    ),
    totalExpenses,
    netProfit,
    profitPerKm: roundMoney(safeDivide(netProfit, summary.totalDistance)),
  };
}

function recomputeMonthlyFromDays(days: DailyHistoryRow[]): MonthlySummary {
  const aggregate = days.reduce<SummaryMetrics>(
    (accumulator, day) => ({
      tripCount: accumulator.tripCount + day.tripCount,
      totalDistance: accumulator.totalDistance + day.totalDistance,
      totalFare: accumulator.totalFare + day.totalFare,
      totalExpenses: accumulator.totalExpenses + day.totalExpenses,
      totalFuel: accumulator.totalFuel + day.totalFuel,
      totalMobil: accumulator.totalMobil + day.totalMobil,
      totalSubscription: accumulator.totalSubscription + day.totalSubscription,
      totalFuelAdjustment:
        accumulator.totalFuelAdjustment + (day.totalFuelAdjustment ?? 0),
      totalMobilAdjustment:
        accumulator.totalMobilAdjustment + (day.totalMobilAdjustment ?? 0),
      totalSubscriptionAdjustment:
        accumulator.totalSubscriptionAdjustment +
        (day.totalSubscriptionAdjustment ?? 0),
      totalProfitAdjustment:
        accumulator.totalProfitAdjustment + (day.totalProfitAdjustment ?? 0),
      averageKmPerTrip: 0,
      averageTripValue: 0,
      netProfit: accumulator.netProfit + day.netProfit,
      grossProfitPerKm: 0,
      profitPerKm: 0,
    }),
    {
      tripCount: 0,
      totalDistance: 0,
      totalFare: 0,
      totalExpenses: 0,
      totalFuel: 0,
      totalMobil: 0,
      totalSubscription: 0,
      totalFuelAdjustment: 0,
      totalMobilAdjustment: 0,
      totalSubscriptionAdjustment: 0,
      totalProfitAdjustment: 0,
      averageKmPerTrip: 0,
      averageTripValue: 0,
      netProfit: 0,
      grossProfitPerKm: 0,
      profitPerKm: 0,
    },
  );

  aggregate.averageKmPerTrip = roundDistance(
    safeDivide(aggregate.totalDistance, aggregate.tripCount),
  );
  aggregate.averageTripValue = roundMoney(
    safeDivide(aggregate.totalFare, aggregate.tripCount),
  );
  aggregate.grossProfitPerKm = roundMoney(
    safeDivide(aggregate.totalFare, aggregate.totalDistance),
  );
  aggregate.profitPerKm = roundMoney(
    safeDivide(aggregate.netProfit, aggregate.totalDistance),
  );

  const bestEarningDay = days.reduce<DailyHistoryRow | null>((best, day) => {
    if (!best || day.netProfit > best.netProfit) {
      return day;
    }
    return best;
  }, null);

  return { ...aggregate, bestEarningDay, days };
}

/** Apply dated manual adjustments to each matching day, then recompute totals. */
export function applyExpenseAdjustmentsToMonthly(
  summary: MonthlySummary,
  adjustments: DatedCalculableAdjustment[] = [],
): MonthlySummary {
  if (adjustments.length === 0) {
    return summary;
  }
  const byDate = new Map<string, CalculableAdjustment[]>();
  for (const adjustment of adjustments) {
    const existing = byDate.get(adjustment.adjustment_date) ?? [];
    existing.push(adjustment);
    byDate.set(adjustment.adjustment_date, existing);
  }

  const days = summary.days.map((day) => {
    const dayAdjustments = byDate.get(day.date);
    if (!dayAdjustments || dayAdjustments.length === 0) {
      return day;
    }
    const adjusted = applyExpenseAdjustments(
      {
        tripCount: day.tripCount,
        totalDistance: day.totalDistance,
        averageKmPerTrip: 0,
        averageTripValue: day.averageTripValue,
        totalFare: day.totalFare,
        totalExpenses: day.totalExpenses,
        totalFuel: day.totalFuel,
        totalMobil: day.totalMobil,
        totalSubscription: day.totalSubscription,
        totalFuelAdjustment: day.totalFuelAdjustment ?? 0,
        totalMobilAdjustment: day.totalMobilAdjustment ?? 0,
        totalSubscriptionAdjustment: day.totalSubscriptionAdjustment ?? 0,
        totalProfitAdjustment: day.totalProfitAdjustment ?? 0,
        netProfit: day.netProfit,
        grossProfitPerKm: day.grossProfitPerKm,
        profitPerKm: day.profitPerKm,
      },
      dayAdjustments,
    );
    return {
      ...day,
      totalFuel: adjusted.totalFuel,
      totalMobil: adjusted.totalMobil,
      totalSubscription: adjusted.totalSubscription,
      totalFuelAdjustment: adjusted.totalFuelAdjustment,
      totalMobilAdjustment: adjusted.totalMobilAdjustment,
      totalSubscriptionAdjustment: adjusted.totalSubscriptionAdjustment,
      totalProfitAdjustment: adjusted.totalProfitAdjustment,
      totalExpenses: adjusted.totalExpenses,
      netProfit: adjusted.netProfit,
      profitPerKm: adjusted.profitPerKm,
    };
  });

  return recomputeMonthlyFromDays(days);
}
