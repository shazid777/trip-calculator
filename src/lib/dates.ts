import type { MonthInfo } from "./types";

const MONTH_LABELS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad(value: number): string {
  return value.toString().padStart(2, "0");
}

export function toDateInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}`;
}

export function todayDateValue(): string {
  return toDateInputValue(new Date());
}

export function parseDateValue(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return new Date();
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(year, month - 1, day);
}

export function isValidDateValue(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = parseDateValue(value);
  return toDateInputValue(parsed) === value;
}

export function getMonthInfo(dateValue: string): MonthInfo {
  const date = parseDateValue(dateValue);
  const year = date.getFullYear();
  const monthIndex = date.getMonth();
  const startDate = new Date(year, monthIndex, 1);
  const endDate = new Date(year, monthIndex + 1, 0);

  return {
    year,
    month: monthIndex + 1,
    start: toDateInputValue(startDate),
    end: toDateInputValue(endDate),
    label: `${MONTH_LABELS[monthIndex]} ${year}`,
    value: `${year}-${pad(monthIndex + 1)}`,
  };
}

export function formatDateLabel(dateValue: string): string {
  const date = parseDateValue(dateValue);
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatShortDate(dateValue: string): string {
  const date = parseDateValue(dateValue);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
  });
}

export function formatDateTime(value: string | number | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getMonthValueFromDate(dateValue: string): string {
  const date = parseDateValue(dateValue);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function monthValueToDateValue(monthValue: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthValue);
  if (!match) {
    return todayDateValue();
  }
  return `${match[1]}-${match[2]}-01`;
}

export function shiftDate(dateValue: string, delta: number): string {
  const date = parseDateValue(dateValue);
  date.setDate(date.getDate() + delta);
  return toDateInputValue(date);
}

export function shiftMonth(monthValue: string, delta: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthValue);
  if (!match) {
    return monthValue;
  }
  const date = new Date(Number(match[1]), Number(match[2]) - 1 + delta, 1);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function getWeekBoundaries(
  year: number,
  month: number,
): { start: Date; end: Date }[] {
  const lastDay = new Date(year, month, 0);
  const totalDays = lastDay.getDate();

  const weeks: { start: Date; end: Date }[] = [];
  let weekStart = 1;
  while (weekStart <= totalDays) {
    const weekEnd = Math.min(weekStart + 6, totalDays);
    weeks.push({
      start: new Date(year, month - 1, weekStart),
      end: new Date(year, month - 1, weekEnd),
    });
    weekStart = weekEnd + 1;
  }
  return weeks;
}

export function getWeekNumber(dateValue: string): number {
  const date = parseDateValue(dateValue);
  const dayOfMonth = date.getDate();
  return Math.ceil(dayOfMonth / 7);
}

export function formatWeekLabel(start: Date, end: Date): string {
  const startLabel = start.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
  });
  const endLabel = end.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  return `${startLabel} – ${endLabel}`;
}
