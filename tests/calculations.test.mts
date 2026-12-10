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
} from "../src/lib/calculations.ts";

test("Test Case 1: 5 KM at 150 BDT with 8 BDT/KM", () => {
  const result = calculateTripFinancials(5, 150);
  assert.equal(result.expense, 35);
  assert.equal(result.netProfit, 115);
  assert.equal(result.fuelCost, 30);
  assert.equal(result.mobilCost, 2.5);
  assert.equal(result.subscriptionCost, 2.5);
});

test("Test Case 2: 10 KM at 250 BDT with 8 BDT/KM", () => {
  const result = calculateTripFinancials(10, 250);
  assert.equal(result.expense, 70);
  assert.equal(result.netProfit, 180);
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
  assert.equal(summary.totalExpenses, 105);
  assert.equal(summary.totalFuel, 90);
  assert.equal(summary.totalMobil, 7.5);
  assert.equal(summary.totalSubscription, 7.5);
  assert.equal(summary.netProfit, 295);
  assert.equal(summary.averageKmPerTrip, 7.5);
  assert.equal(summary.averageTripValue, 200);
  assert.equal(summary.totalFuelAdjustment, 0);
  assert.equal(summary.profitPerKm, 19.67);
  assert.equal(summary.grossProfitPerKm, 26.67);
});

test("Test Case 4: each trip keeps its own expense-rate snapshot", () => {
  const summary = summarizeTrips([
    { distance: 5, fare: 150, expense_rate: 8 },
    { distance: 10, fare: 250, expense_rate: 9 },
  ]);

  assert.equal(summary.totalExpenses, 105);
  assert.equal(summary.netProfit, 295);
  assert.equal(summary.totalSubscription, 7.5);
  assert.equal(
    calculateTripFinancials(5, 150).expense,
    35,
  );
  assert.equal(
    calculateTripFinancials(10, 250).expense,
    70,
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
  assert.equal(result.expense, 50.76);
  assert.equal(result.netProfit, 149.23);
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
  assert.equal(monthly.totalExpenses, 245);
  assert.equal(monthly.totalFuel, 210);
  assert.equal(monthly.totalMobil, 17.5);
  assert.equal(monthly.totalSubscription, 17.5);
  assert.equal(monthly.netProfit, 755);
  assert.equal(monthly.days.length, 2);
  assert.deepEqual(
    monthly.days.map((day) => day.date),
    ["2026-01-01", "2026-01-03"],
  );
  assert.equal(monthly.bestEarningDay?.date, "2026-01-03");
  assert.equal(monthly.bestEarningDay?.netProfit, 460);

  const grouped = groupTripsByDate(trips);
  assert.equal(grouped[0].tripCount, 2);
  assert.equal(grouped[0].netProfit, 295);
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
  assert.equal(base.totalExpenses, 70);
  assert.equal(base.netProfit, 180);

  const added = applyExpenseAdjustments(base, [
    { category: "fuel", amount: 50 },
  ]);
  assert.equal(added.totalFuel, 110);
  assert.equal(added.totalExpenses, 120);
  assert.equal(added.netProfit, 130);
  assert.equal(added.totalFuelAdjustment, 50);
  assert.equal(added.profitPerKm, 13);

  const reduced = applyExpenseAdjustments(base, [
    { category: "fuel", amount: -20 },
  ]);
  assert.equal(reduced.totalFuel, 40);
  assert.equal(reduced.totalExpenses, 50);
  assert.equal(reduced.netProfit, 200);
  assert.equal(reduced.totalFuelAdjustment, -20);

  const mixed = applyExpenseAdjustments(base, [
    { category: "fuel", amount: 50 },
    { category: "fuel", amount: -20 },
  ]);
  assert.equal(mixed.totalFuelAdjustment, 30);
  assert.equal(mixed.totalExpenses, 100);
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

  assert.equal(adjusted.days[0].totalFuel, 190);
  assert.equal(adjusted.days[0].totalExpenses, 205);
  assert.equal(adjusted.days[0].netProfit, 195);
  assert.equal(adjusted.days[0].totalFuelAdjustment, 100);
  assert.equal(adjusted.days[1].netProfit, 520);
  assert.equal(adjusted.totalFuelAdjustment, 40);
  assert.equal(adjusted.totalExpenses, 285);
  assert.equal(adjusted.netProfit, 715);
  assert.equal(adjusted.bestEarningDay?.date, "2026-01-03");
});

test("Manual profit adjustments move net profit only, not expenses", () => {
  const base = summarizeTrips([
    { distance: 10, fare: 250, expense_rate: 8 },
  ]);

  const added = applyExpenseAdjustments(base, [
    { category: "profit", amount: 75 },
  ]);
  assert.equal(added.netProfit, 255);
  assert.equal(added.totalExpenses, 70);
  assert.equal(added.totalFuel, 60);
  assert.equal(added.totalProfitAdjustment, 75);
  assert.equal(added.totalFuelAdjustment, 0);
  assert.equal(added.profitPerKm, 25.5);

  const reduced = applyExpenseAdjustments(base, [
    { category: "profit", amount: -30 },
  ]);
  assert.equal(reduced.netProfit, 150);
  assert.equal(reduced.totalProfitAdjustment, -30);

  const combined = applyExpenseAdjustments(base, [
    { category: "fuel", amount: 20 },
    { category: "profit", amount: 10 },
  ]);
  assert.equal(combined.totalExpenses, 90);
  assert.equal(combined.netProfit, 170);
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

  assert.equal(adjusted.days[0].netProfit, 615);
  assert.equal(adjusted.days[0].totalProfitAdjustment, 500);
  assert.equal(adjusted.days[0].totalExpenses, 35);
  assert.equal(adjusted.totalProfitAdjustment, 500);
  assert.equal(adjusted.netProfit, 1075);
  assert.equal(adjusted.bestEarningDay?.date, "2026-01-01");
});
