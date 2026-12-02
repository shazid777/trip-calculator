const MAX_INTEGER_DIGITS = 8;

export const MAX_AMOUNT = 99_999_999.99;

export function sanitizeAmountInput(raw: string): string {
  let value = raw.replace(/[^\d.]/g, "");
  const firstDot = value.indexOf(".");
  if (firstDot !== -1) {
    value =
      value.slice(0, firstDot + 1) +
      value.slice(firstDot + 1).replace(/\./g, "");
  }
  const [integerPart, decimalPart] = value.split(".");
  const trimmedInteger = integerPart.replace(/^0+(?=\d)/, "");
  const safeInteger = trimmedInteger.slice(0, MAX_INTEGER_DIGITS);
  value =
    decimalPart !== undefined
      ? `${safeInteger}.${decimalPart.slice(0, 2)}`
      : safeInteger;
  if (value.startsWith(".")) {
    value = `0${value}`;
  }
  return value;
}

export function parseAmountInput(raw: string): number {
  if (raw.trim() === "") {
    return 0;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }
  return Math.min(parsed, MAX_AMOUNT);
}

export function sanitizeRateInput(raw: string): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.min(Math.round(value * 100) / 100, MAX_AMOUNT);
}

export function createRowId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === "x" ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}
