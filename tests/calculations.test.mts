import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyExpenseAdjustments,
  applyExpenseAdjustmentsToMonthly,
  calculateTripFinancials,
  groupTripsByDate,
  roundMoney,
  safeDivide,
  sumAdjustments,
  summarizeMonth,
  summarizeTrips,
  summarizeWeeks,
} from "../src/lib/calculations.ts";

test("Test Case 1: 5 KM at 150 BDT with 8 BDT/KM", () => {
  const result = calculateTripFinancials(5, 150);
  // Subscription (2.5) and mobil (2.5) are prepaid/tracking-only: excluded from expense.
  assert.equal(result.expense, 30);
  assert.equal(result.netProfit, 120);
  assert.equal(result.fuelCost, 30);
  assert.equal(result.mobilCost, 2.5);
  assert.equal(result.subscriptionCost, 2.5);
});

test("Test Case 2: 10 KM at 250 BDT with 8 BDT/KM", () => {
  const result = calculateTripFinancials(10, 250);
  assert.equal(result.expense, 60);
  assert.equal(result.netProfit, 190);
  assert.equal(result.fuelCost, 60);
  assert.equal(result.mobilCost, 5);
  assert.equal(result.subscriptionCost, 5);
});

test("Test Case 3: daily totals, averages, and profit per KM", () => {
  const summary = summarizeTrips([
    { distance: 5, fare: 150, expense_rate: 8 },
    { distance: 10, fare: 250, expense_rate: 8 },
  ]);

  assert.equal(summary.tripCount, 2);
  assert.equal(summary.totalDistance, 15);
  assert.equal(summary.totalFare, 400);
  assert.equal(summary.totalExpenses, 90);
  assert.equal(summary.totalFuel, 90);
  assert.equal(summary.totalMobil, 7.5);
  assert.equal(summary.totalSubscription, 7.5);
  // Mobil and subscription tracked separately, never inside totalExpenses.
  assert.equal(
    summary.totalExpenses,
    summary.totalFuel,
  );
  assert.equal(summary.netProfit, 310);
  assert.equal(summary.averageKmPerTrip, 7.5);
  assert.equal(summary.averageTripValue, 200);
  assert.equal(summary.totalFuelAdjustment, 0);
  assert.equal(summary.totalMobilAdjustment, 0);
  assert.equal(summary.totalSubscriptionAdjustment, 0);
  assert.equal(summary.profitPerKm, 20.67);
  assert.equal(summary.grossProfitPerKm, 26.67);
});

test("Test Case 4: each trip keeps its own expense-rate snapshot", () => {
  const summary = summarizeTrips([
    { distance: 5, fare: 150, expense_rate: 8 },
    { distance: 10, fare: 250, expense_rate: 9 },
  ]);

  assert.equal(summary.totalExpenses, 90);
  assert.equal(summary.netProfit, 310);
  assert.equal(summary.totalSubscription, 7.5);
  assert.equal(
    calculateTripFinancials(5, 150).expense,
    30,
  );
  assert.equal(
    calculateTripFinancials(10, 250).expense,
    60,
  );
});

test("Division by zero returns 0 instead of NaN or Infinity", () => {
  assert.equal(safeDivide(100, 0), 0);
  assert.equal(safeDivide(0, 0), 0);

  const empty = summarizeTrips([]);
  assert.equal(empty.averageKmPerTrip, 0);
  assert.equal(empty.profitPerKm, 0);
  assert.equal(empty.totalDistance, 0);
  assert.equal(empty.totalSubscription, 0);

  const noDistance = summarizeTrips([{ distance: 0, fare: 50, expense_rate: 8 }]);
  assert.equal(noDistance.profitPerKm, 0);
  assert.equal(noDistance.netProfit, 50);
  assert.equal(noDistance.totalSubscription, 0);
});

test("Decimal values and money rounding are handled correctly", () => {
  const result = calculateTripFinancials(7.25, 199.99);
  assert.equal(result.expense, 43.5);
  assert.equal(result.netProfit, 156.49);
  assert.equal(roundMoney(18.666666), 18.67);
});

test("Gross profit per KM is fare divided by distance", () => {
  const result = calculateTripFinancials(11.1, 180);
  assert.equal(result.grossProfitPerKm, 16.22);

  assert.equal(calculateTripFinancials(0, 100).grossProfitPerKm, 0);

  assert.equal(calculateTripFinancials(10, 250).grossProfitPerKm, 25);
});

test("Negative or invalid numbers are treated as zero", () => {
  const result = calculateTripFinancials(-5, -100);
  assert.equal(result.expense, 0);
  assert.equal(result.netProfit, 0);
  assert.equal(result.fuelCost, 0);
  assert.equal(result.mobilCost, 0);
});

test("Monthly summary groups days and finds the best earning day", () => {
  const trips = [
    { trip_date: "2026-01-01", distance: 5, fare: 150, expense_rate: 8 },
    { trip_date: "2026-01-01", distance: 10, fare: 250, expense_rate: 8 },
    { trip_date: "2026-01-03", distance: 20, fare: 600, expense_rate: 8 },
  ];

  const monthly = summarizeMonth(trips);

  assert.equal(monthly.tripCount, 3);
  assert.equal(monthly.totalDistance, 35);
  assert.equal(monthly.totalFare, 1000);
  assert.equal(monthly.totalExpenses, 210);
  assert.equal(monthly.totalFuel, 210);
  assert.equal(monthly.totalMobil, 17.5);
  assert.equal(monthly.totalSubscription, 17.5);
  assert.equal(monthly.netProfit, 790);
  assert.equal(monthly.days.length, 2);
  assert.deepEqual(
    monthly.days.map((day) => day.date),
    ["2026-01-01", "2026-01-03"],
  );
  assert.equal(monthly.bestEarningDay?.date, "2026-01-03");
  assert.equal(monthly.bestEarningDay?.netProfit, 480);

  const grouped = groupTripsByDate(trips);
  assert.equal(grouped[0].tripCount, 2);
  assert.equal(grouped[0].netProfit, 310);
  assert.equal(grouped[0].totalSubscription, 7.5);
});

test("Monthly report with no trips is safe", () => {
  const monthly = summarizeMonth([]);
  assert.equal(monthly.bestEarningDay, null);
  assert.equal(monthly.days.length, 0);
  assert.equal(monthly.netProfit, 0);
  assert.equal(monthly.totalSubscription, 0);
  assert.equal(monthly.averageTripValue, 0);
});

test("Average trip value is total fare divided by trip count", () => {
  const summary = summarizeTrips([
    { distance: 5, fare: 100, expense_rate: 8 },
    { distance: 10, fare: 250, expense_rate: 8 },
    { distance: 5, fare: 50, expense_rate: 8 },
  ]);
  assert.equal(summary.averageTripValue, 133.33);

  const monthly = summarizeMonth([
    { trip_date: "2026-01-01", distance: 5, fare: 150, expense_rate: 8 },
    { trip_date: "2026-01-03", distance: 20, fare: 600, expense_rate: 8 },
  ]);
  assert.equal(monthly.averageTripValue, 375);
  assert.equal(monthly.days[0].averageTripValue, 150);
});

test("Manual fuel adjustments move fuel, expenses and net profit", () => {
  const base = summarizeTrips([
    { distance: 10, fare: 250, expense_rate: 8 },
  ]);
  assert.equal(base.totalFuel, 60);
  assert.equal(base.totalExpenses, 60);
  assert.equal(base.netProfit, 190);

  const added = applyExpenseAdjustments(base, [
    { category: "fuel", amount: 50 },
  ]);
  assert.equal(added.totalFuel, 110);
  assert.equal(added.totalExpenses, 110);
  assert.equal(added.netProfit, 140);
  assert.equal(added.totalFuelAdjustment, 50);
  assert.equal(added.profitPerKm, 14);

  const reduced = applyExpenseAdjustments(base, [
    { category: "fuel", amount: -20 },
  ]);
  assert.equal(reduced.totalFuel, 40);
  assert.equal(reduced.totalExpenses, 40);
  assert.equal(reduced.netProfit, 210);
  assert.equal(reduced.totalFuelAdjustment, -20);

  const mixed = applyExpenseAdjustments(base, [
    { category: "fuel", amount: 50 },
    { category: "fuel", amount: -20 },
  ]);
  assert.equal(mixed.totalFuelAdjustment, 30);
  assert.equal(mixed.totalExpenses, 90);
  assert.equal(
    sumAdjustments(
      [
        { category: "fuel", amount: 50 },
        { category: "mobil", amount: 10 },
      ],
      "fuel",
    ),
    50,
  );
});

test("Empty or zero adjustments leave the summary unchanged", () => {
  const base = summarizeTrips([{ distance: 10, fare: 250, expense_rate: 8 }]);
  assert.deepEqual(applyExpenseAdjustments(base, []), base);
  assert.deepEqual(
    applyExpenseAdjustments(base, [{ category: "fuel", amount: 0 }]),
    base,
  );
});

test("Manual adjustments apply per day in the monthly summary", () => {
  const monthly = summarizeMonth([
    { trip_date: "2026-01-01", distance: 5, fare: 150, expense_rate: 8 },
    { trip_date: "2026-01-01", distance: 10, fare: 250, expense_rate: 8 },
    { trip_date: "2026-01-03", distance: 20, fare: 600, expense_rate: 8 },
  ]);

  const adjusted = applyExpenseAdjustmentsToMonthly(monthly, [
    { adjustment_date: "2026-01-01", category: "fuel", amount: 100 },
    { adjustment_date: "2026-01-03", category: "fuel", amount: -60 },
  ]);

  // Jan 1 base: fare 400, expenses 90 (fuel 90), net 310.
  // Jan 3 base: fare 600, expenses 120, net 480.
  assert.equal(adjusted.days[0].totalFuel, 190);
  assert.equal(adjusted.days[0].totalExpenses, 190);
  assert.equal(adjusted.days[0].netProfit, 210);
  assert.equal(adjusted.days[0].totalFuelAdjustment, 100);
  assert.equal(adjusted.days[1].netProfit, 540);
  assert.equal(adjusted.totalFuelAdjustment, 40);
  assert.equal(adjusted.totalExpenses, 250);
  assert.equal(adjusted.netProfit, 750);
  assert.equal(adjusted.bestEarningDay?.date, "2026-01-03");
});

test("Manual profit adjustments move net profit only, not expenses", () => {
  const base = summarizeTrips([
    { distance: 10, fare: 250, expense_rate: 8 },
  ]);

  const added = applyExpenseAdjustments(base, [
    { category: "profit", amount: 75 },
  ]);
  assert.equal(added.netProfit, 265);
  assert.equal(added.totalExpenses, 60);
  assert.equal(added.totalFuel, 60);
  assert.equal(added.totalProfitAdjustment, 75);
  assert.equal(added.totalFuelAdjustment, 0);
  assert.equal(added.profitPerKm, 26.5);

  const reduced = applyExpenseAdjustments(base, [
    { category: "profit", amount: -30 },
  ]);
  assert.equal(reduced.netProfit, 160);
  assert.equal(reduced.totalProfitAdjustment, -30);

  const combined = applyExpenseAdjustments(base, [
    { category: "fuel", amount: 20 },
    { category: "profit", amount: 10 },
  ]);
  assert.equal(combined.totalExpenses, 80);
  assert.equal(combined.netProfit, 180);
  assert.equal(combined.totalFuelAdjustment, 20);
  assert.equal(combined.totalProfitAdjustment, 10);
});

test("Manual profit adjustments apply per day in the monthly summary", () => {
  const monthly = summarizeMonth([
    { trip_date: "2026-01-01", distance: 5, fare: 150, expense_rate: 8 },
    { trip_date: "2026-01-03", distance: 20, fare: 600, expense_rate: 8 },
  ]);

  const adjusted = applyExpenseAdjustmentsToMonthly(monthly, [
    { adjustment_date: "2026-01-01", category: "profit", amount: 500 },
  ]);

  assert.equal(adjusted.days[0].netProfit, 620);
  assert.equal(adjusted.days[0].totalProfitAdjustment, 500);
  assert.equal(adjusted.days[0].totalExpenses, 30);
  assert.equal(adjusted.totalProfitAdjustment, 500);
  assert.equal(adjusted.netProfit, 1100);
  assert.equal(adjusted.bestEarningDay?.date, "2026-01-01");
});

test("Manual mobil adjustments are tracking-only (prepaid, never in expenses/profit)", () => {
  const base = summarizeTrips([
    { distance: 10, fare: 250, expense_rate: 8 },
  ]);
  assert.equal(base.totalMobil, 5);
  assert.equal(base.totalExpenses, 60);
  assert.equal(base.netProfit, 190);

  const added = applyExpenseAdjustments(base, [
    { category: "mobil", amount: 200 },
  ]);
  assert.equal(added.totalMobil, 205);
  // Prepaid: expenses and net profit are untouched.
  assert.equal(added.totalExpenses, 60);
  assert.equal(added.netProfit, 190);
  assert.equal(added.profitPerKm, 19);
  assert.equal(added.totalMobilAdjustment, 200);
  assert.equal(added.totalFuelAdjustment, 0);
  assert.equal(added.totalSubscriptionAdjustment, 0);

  const reduced = applyExpenseAdjustments(base, [
    { category: "mobil", amount: -5 },
  ]);
  assert.equal(reduced.totalMobil, 0);
  assert.equal(reduced.totalExpenses, 60);
  assert.equal(reduced.netProfit, 190);
  assert.equal(reduced.totalMobilAdjustment, -5);
});

test("Manual subscription adjustments are tracking-only (prepaid, never in expenses/profit)", () => {
  const base = summarizeTrips([
    { distance: 10, fare: 250, expense_rate: 8 },
  ]);
  assert.equal(base.totalSubscription, 5);
  assert.equal(base.totalExpenses, 60);
  assert.equal(base.netProfit, 190);

  const added = applyExpenseAdjustments(base, [
    { category: "subscription", amount: 58.33 },
  ]);
  assert.equal(added.totalSubscription, 63.33);
  // Prepaid: expenses and net profit are untouched.
  assert.equal(added.totalExpenses, 60);
  assert.equal(added.netProfit, 190);
  assert.equal(added.profitPerKm, 19);
  assert.equal(added.totalSubscriptionAdjustment, 58.33);
  assert.equal(added.totalFuelAdjustment, 0);
  assert.equal(added.totalMobilAdjustment, 0);

  const reduced = applyExpenseAdjustments(base, [
    { category: "subscription", amount: -5 },
  ]);
  assert.equal(reduced.totalSubscription, 0);
  assert.equal(reduced.totalExpenses, 60);
  assert.equal(reduced.netProfit, 190);
  assert.equal(reduced.totalSubscriptionAdjustment, -5);
});

test("Fuel, mobil and subscription adjustments combine in one day", () => {
  const base = summarizeTrips([
    { distance: 10, fare: 250, expense_rate: 8 },
  ]);

  const combined = applyExpenseAdjustments(base, [
    { category: "fuel", amount: 20 },
    { category: "mobil", amount: 10 },
    { category: "subscription", amount: -5 },
  ]);
  assert.equal(combined.totalFuel, 80);
  assert.equal(combined.totalMobil, 15);
  assert.equal(combined.totalSubscription, 0);
  // Only fuel adjustments affect expenses; mobil/subscription are tracking-only.
  assert.equal(combined.totalExpenses, 80);
  assert.equal(combined.netProfit, 170);
  assert.equal(combined.totalFuelAdjustment, 20);
  assert.equal(combined.totalMobilAdjustment, 10);
  assert.equal(combined.totalSubscriptionAdjustment, -5);
});

test("Mobil and subscription adjustments apply per day in the monthly summary", () => {
  const monthly = summarizeMonth([
    { trip_date: "2026-01-01", distance: 5, fare: 150, expense_rate: 8 },
    { trip_date: "2026-01-01", distance: 10, fare: 250, expense_rate: 8 },
    { trip_date: "2026-01-03", distance: 20, fare: 600, expense_rate: 8 },
  ]);

  const adjusted = applyExpenseAdjustmentsToMonthly(monthly, [
    { adjustment_date: "2026-01-01", category: "mobil", amount: 100 },
    { adjustment_date: "2026-01-01", category: "subscription", amount: -7.5 },
    { adjustment_date: "2026-01-03", category: "subscription", amount: 40 },
  ]);

  // Jan 1 base: fare 400, expenses 90 (fuel 90; mobil 7.5 and subs 7.5 tracked
  // separately), net 310.
  // Jan 3 base: fare 600, expenses 120, net 480. Mobil/subscription are
  // tracking-only: expenses/net unchanged by those adjustments.
  assert.equal(adjusted.days[0].totalMobil, 107.5);
  assert.equal(adjusted.days[0].totalSubscription, 0);
  assert.equal(adjusted.days[0].totalExpenses, 90);
  assert.equal(adjusted.days[0].netProfit, 310);
  assert.equal(adjusted.days[0].totalMobilAdjustment, 100);
  assert.equal(adjusted.days[0].totalSubscriptionAdjustment, -7.5);
  assert.equal(adjusted.days[1].totalSubscription, 50);
  assert.equal(adjusted.days[1].totalExpenses, 120);
  assert.equal(adjusted.days[1].netProfit, 480);
  assert.equal(adjusted.days[1].totalSubscriptionAdjustment, 40);

  assert.equal(adjusted.totalMobil, 117.5);
  assert.equal(adjusted.totalSubscription, 50);
  assert.equal(adjusted.totalMobilAdjustment, 100);
  assert.equal(adjusted.totalSubscriptionAdjustment, 32.5);
  assert.equal(adjusted.totalExpenses, 210);
  assert.equal(adjusted.netProfit, 790);
  assert.equal(adjusted.profitPerKm, 22.57);
  assert.equal(adjusted.bestEarningDay?.date, "2026-01-03");
});

test("Weekly summary totals match monthly summary totals", () => {
  const trips = [
    { trip_date: "2026-12-01", distance: 5, fare: 150, expense_rate: 8 },
    { trip_date: "2026-12-05", distance: 10, fare: 250, expense_rate: 8 },
    { trip_date: "2026-12-10", distance: 20, fare: 600, expense_rate: 8 },
    { trip_date: "2026-12-20", distance: 15, fare: 450, expense_rate: 8 },
    { trip_date: "2026-12-28", distance: 25, fare: 750, expense_rate: 8 },
    { trip_date: "2026-12-31", distance: 30, fare: 900, expense_rate: 8 },
  ];

  const monthly = summarizeMonth(trips);
  const weekly = summarizeWeeks(monthly.days, 2026, 12);

  // All 6 days should be distributed across weeks with no day lost.
  assert.equal(weekly.totalTrips, monthly.tripCount);
  assert.equal(weekly.totalDistance, monthly.totalDistance);
  assert.equal(weekly.totalFare, monthly.totalFare);
  assert.equal(weekly.totalExpenses, monthly.totalExpenses);
  assert.equal(weekly.netProfit, monthly.netProfit);

  // Week boundaries: Dec has 31 days → weeks: 1-7, 8-14, 15-21, 22-28, 29-31
  assert.equal(weekly.weeks.length, 5);

  // Week 1: Dec 1, 5 → 2 trips, distance 15, fare 400
  assert.equal(weekly.weeks[0].weekNumber, 1);
  assert.equal(weekly.weeks[0].tripCount, 2);
  assert.equal(weekly.weeks[0].totalFare, 400);

  // Week 2: Dec 10 → 1 trip
  assert.equal(weekly.weeks[1].weekNumber, 2);
  assert.equal(weekly.weeks[1].tripCount, 1);

  // Week 3: Dec 20 → 1 trip
  assert.equal(weekly.weeks[2].weekNumber, 3);
  assert.equal(weekly.weeks[2].tripCount, 1);

  // Week 4: Dec 28 → 1 trip
  assert.equal(weekly.weeks[3].weekNumber, 4);
  assert.equal(weekly.weeks[3].tripCount, 1);
  assert.equal(weekly.weeks[3].totalFare, 750);

  // Week 5: Dec 31 → 1 trip (Dec 31 must be included in week 5)
  assert.equal(weekly.weeks[4].weekNumber, 5);
  assert.equal(weekly.weeks[4].tripCount, 1);
  assert.equal(weekly.weeks[4].totalFare, 900);

  // Best/worst week should be set
  assert.notEqual(weekly.bestWeek, null);
  assert.notEqual(weekly.worstWeek, null);
});
