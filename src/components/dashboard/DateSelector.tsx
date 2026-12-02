"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { shiftDate, todayDateValue } from "@/lib/dates";

interface DateSelectorProps {
  value: string;
  onChange: (date: string) => void;
  disabled?: boolean;
}

export function DateSelector({ value, onChange, disabled }: DateSelectorProps) {
  return (
    <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-auto">
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
        Selected date
      </span>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChange(shiftDate(value, -1))}
          disabled={disabled}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Previous day"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </button>
        <label className="relative min-w-0 flex-1 sm:flex-none">
          <span className="sr-only">Select working date</span>
          <CalendarDays
            className="pointer-events-none absolute left-3 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-slate-400 sm:block"
            aria-hidden
          />
          <input
            type="date"
            value={value}
            disabled={disabled}
            onChange={(event) => {
              if (event.target.value) {
                onChange(event.target.value);
              }
            }}
            className="h-9 w-full min-w-0 rounded-lg border border-slate-200 bg-white pl-2.5 pr-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:pl-9"
          />
        </label>
        <button
          type="button"
          onClick={() => onChange(shiftDate(value, 1))}
          disabled={disabled}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Next day"
        >
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => onChange(todayDateValue())}
          disabled={disabled}
          className="hidden h-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 min-[360px]:inline-flex"
        >
          Today
        </button>
      </div>
    </div>
  );
}
