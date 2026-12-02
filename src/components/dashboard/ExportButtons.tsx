"use client";

import { Download } from "lucide-react";
import { cn } from "@/lib/cn";

interface ExportButtonsProps {
  onExportDaily: () => void;
  onExportMonthly: () => void;
  dailyDisabled?: boolean;
  monthlyDisabled?: boolean;
}

export function ExportButtons({
  onExportDaily,
  onExportMonthly,
  dailyDisabled,
  monthlyDisabled,
}: ExportButtonsProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
        Export reports
      </span>
      <div className="flex flex-wrap items-center gap-1.5">
        <ExportButton
          label="Daily CSV"
          onClick={onExportDaily}
          disabled={dailyDisabled}
        />
        <ExportButton
          label="Monthly CSV"
          onClick={onExportMonthly}
          disabled={monthlyDisabled}
        />
      </div>
    </div>
  );
}

function ExportButton({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 transition hover:bg-slate-50",
        "disabled:cursor-not-allowed disabled:opacity-50",
      )}
    >
      <Download className="h-3.5 w-3.5" aria-hidden />
      {label}
    </button>
  );
}
