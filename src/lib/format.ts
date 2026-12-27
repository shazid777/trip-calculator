import { CURRENCY_SYMBOL, DISTANCE_UNIT } from "./constants";

const numberFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const moneyFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return "0";
  }
  return numberFormatter.format(value);
}

export function formatMoney(value: number): string {
  if (!Number.isFinite(value)) {
    return `${CURRENCY_SYMBOL}0`;
  }
  return `${CURRENCY_SYMBOL}${moneyFormatter.format(value)}`;
}

export function formatMoneyValue(value: number): string {
  if (!Number.isFinite(value)) {
    return "0";
  }
  return moneyFormatter.format(value);
}

export function formatDistance(value: number): string {
  return `${formatNumber(value)} ${DISTANCE_UNIT}`;
}

export function formatProfitPerKm(value: number): string {
  return `${CURRENCY_SYMBOL}${moneyFormatter.format(value)}/${DISTANCE_UNIT}`;
}

export function formatGrossProfitPerKm(value: number): string {
  return `${CURRENCY_SYMBOL}${moneyFormatter.format(value)}/${DISTANCE_UNIT}`;
}

export function formatSignedMoney(value: number): string {
  return value < 0
    ? `-${formatMoney(Math.abs(value))}`
    : `+${formatMoney(value)}`;
}

export function formatProfitPercentage(value: number): string {
  if (!Number.isFinite(value)) {
    return "0%";
  }
  return `${moneyFormatter.format(value)}%`;
}
