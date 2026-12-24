export const APP_NAME = "Trip Calculator";

export const DEFAULT_EXPENSE_RATE = 8;

export const FUEL_RATE_PER_KM = 6;
export const MOBIL_RATE_PER_KM = 0.5;
export const SUBSCRIPTION_PER_KM = 0.5;
// Fuel and mobil are per-KM. Uber subscription is prepaid (tracking only).
// Mobil is now also prepaid / tracking-only — shown everywhere but never
// included in total expenses or net profit. Only fuel counts toward expenses.
export const VARIABLE_EXPENSE_RATE_PER_KM = FUEL_RATE_PER_KM;

export const DEC5_ADJUSTMENT_DATE = "2026-12-05";
export const DEC5_FUEL_ADJUSTMENT = 140;

export const DEC6_ADJUSTMENT_DATE = "2026-12-06";
export const DEC6_FUEL_ADJUSTMENT = 145;

export const CURRENCY_SYMBOL = "৳";

export const DISTANCE_UNIT = "KM";

export const EXPENSE_RATE_STORAGE_KEY = "trip-calculator:expense-rate";
