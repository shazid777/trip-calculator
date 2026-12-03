import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calculateTripFinancials,
  groupTripsByDate,
  roundMoney,
  safeDivide,
  summarizeMonth,
  summarizeTrips,
} from "../src/lib/calculations.ts";

test("Test Case 1: 5 KM at 150 BDT with 8 BDT/KM", () => {
  const result = calculateTripFinancials(5, 150, 8);
  assert.equal(result.expense, 40);
  assert.equal(result.netProfit, 110);
  assert.equal(result.fuelCost, 30);
  assert.equal(result.mobilCost, 2.5);
});

test("Test Case 2: 10 KM at 250 BDT with 8 BDT/KM", () => {
  const result = calculateTripFinancials(10, 250, 8);
  assert.equal(result.expense, 80);
  assert.equal(result.netProfit, 170);
  assert.equal(result.fuelCost, 60);
  assert.equal(result.mobilCost, 5);
});

test("Test Case 3: daily totals, averages, and profit per KM", () => {
  const summary = summarizeTrips([
    { distance: 5, fare: 150, expense_rate: 8 },
    { distance: 10, fare: 250, expense_rate: 8 },
  ]);

  assert.equal(summary.tripCount, 2);
  assert.equal(summary.totalDistance, 15);
  assert.equal(summary.totalFare, 400);
  assert.equal(summary.totalExpenses, 170);
  assert.equal(summary.totalFuel, 90);
  assert.equal(summary.totalMobil, 7.5);
  assert.equal(summary.totalSubscription, 50);
  assert.equal(summary.netProfit, 230);
  assert.equal(summary.averageKmPerTrip, 7.5);
  assert.equal(summary.profitPerKm, 15.33);
  assert.equal(summary.grossProfitPerKm, 26.67);
});

test("Test Case 4: each trip keeps its own expense-rate snapshot", () => {
  const summary = summarizeTrips([
    { distance: 5, fare: 150, expense_rate: 8 },
    { distance: 10, fare: 250, expense_rate: 9 },
  ]);

  // 5 * 8 = 40 and 10 * 9 = 90. The old trip is unaffected by the new rate.
  assert.equal(summary.totalExpenses, 180);
  assert.equal(summary.netProfit, 220);
  assert.equal(
    calculateTripFinancials(5, 150, 8).expense,
    40,
  );
  assert.equal(
    calculateTripFinancials(10, 250, 9).expense,
    90,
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
  assert.equal(noDistance.netProfit, 0);
  assert.equal(noDistance.totalSubscription, 50);
});

test("Decimal values and money rounding are handled correctly", () => {
  const result = calculateTripFinancials(7.25, 199.99, 8.5);
  assert.equal(result.expense, 61.63);
  assert.equal(result.netProfit, 138.36);
  assert.equal(roundMoney(18.666666), 18.67);
});

test("Gross profit per KM is fare divided by distance", () => {
  // 180 BDT for 11.1 KM → 16.2162... → 16.22
  const result = calculateTripFinancials(11.1, 180, 8);
  assert.equal(result.grossProfitPerKm, 16.22);

  // Zero distance → 0 instead of Infinity
  assert.equal(calculateTripFinancials(0, 100, 8).grossProfitPerKm, 0);

  // 10 KM at 250 → 25 BDT/KM
  assert.equal(calculateTripFinancials(10, 250, 8).grossProfitPerKm, 25);
});

test("Negative or invalid numbers are treated as zero", () => {
  const result = calculateTripFinancials(-5, -100, -8);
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
  assert.equal(monthly.totalExpenses, 380);
  assert.equal(monthly.totalFuel, 210);
  assert.equal(monthly.totalMobil, 17.5);
  assert.equal(monthly.totalSubscription, 100);
  assert.equal(monthly.netProfit, 620);
  assert.equal(monthly.days.length, 2);
  assert.deepEqual(
    monthly.days.map((day) => day.date),
    ["2026-01-01", "2026-01-03"],
  );
  assert.equal(monthly.bestEarningDay?.date, "2026-01-03");
  assert.equal(monthly.bestEarningDay?.netProfit, 390);

  const grouped = groupTripsByDate(trips);
  assert.equal(grouped[0].tripCount, 2);
  assert.equal(grouped[0].netProfit, 230);
  assert.equal(grouped[0].totalSubscription, 50);
});

test("Monthly report with no trips is safe", () => {
  const monthly = summarizeMonth([]);
  assert.equal(monthly.bestEarningDay, null);
  assert.equal(monthly.days.length, 0);
  assert.equal(monthly.netProfit, 0);
  assert.equal(monthly.totalSubscription, 0);
});
