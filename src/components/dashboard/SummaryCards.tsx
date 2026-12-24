import {
  Banknote,
  Fuel,
  Gauge,
  Receipt,
  Route,
  TrendingDown,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { SummaryMetrics } from "@/lib/types";
import {
  formatDistance,
  formatMoney,
  formatNumber,
  formatGrossProfitPerKm,
  formatProfitPerKm,
} from "@/lib/format";
import { cn } from "@/lib/cn";

interface SummaryCardsProps {
  summary: SummaryMetrics;
  onExpenseClick?: () => void;
  onNetProfitClick?: () => void;
}

interface CardConfig {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tone?: "default" | "profit" | "loss";
  clickable?: boolean;
  onClick?: () => void;
}

export function SummaryCards({
  summary,
  onExpenseClick,
  onNetProfitClick,
}: SummaryCardsProps) {
  const profitTone: CardConfig["tone"] =
    summary.netProfit > 0
      ? "profit"
      : summary.netProfit < 0
        ? "loss"
        : "default";
  const perKmTone: CardConfig["tone"] =
    summary.profitPerKm > 0
      ? "profit"
      : summary.profitPerKm < 0
        ? "loss"
        : "default";
  const grossPerKmTone: CardConfig["tone"] =
    summary.grossProfitPerKm > 0
      ? "profit"
      : summary.grossProfitPerKm < 0
        ? "loss"
        : "default";

  // Fuel and mobil adjustments are tracking-only where applicable: only fuel
  // adjustments affect Total Expenses. Mobil is prepaid / tracking-only and is
  // not part of the Total Expenses hint.
  const expenseAdjustmentParts = (
    [
      ["Fuel", summary.totalFuelAdjustment],
    ] as const
  )
    .filter(([, value]) => value !== 0)
    .map(
      ([label, value]) =>
        `${label} ${value > 0 ? "+" : "−"}${formatMoney(Math.abs(value))}`,
    );
  const expenseHint =
    expenseAdjustmentParts.length > 0
      ? `${expenseAdjustmentParts.join(" · ")} · tap to edit`
      : "Tap to adjust";

  const cards: CardConfig[] = [
    {
      label: "Total Distance",
      value: formatDistance(summary.totalDistance),
      hint: `${summary.tripCount} trip${summary.tripCount === 1 ? "" : "s"}`,
      icon: Route,
    },
    {
      label: "Average KM / Trip",
      value: `${formatNumber(summary.averageKmPerTrip)} KM`,
      hint: "Distance ÷ trips",
      icon: Gauge,
    },
    {
      label: "Total Fare",
      value: formatMoney(summary.totalFare),
      hint: "Gross earnings",
      icon: Wallet,
    },
    {
      label: "Avg Trip Value",
      value: formatMoney(summary.averageTripValue),
      hint: "Fare ÷ trips",
      icon: Banknote,
    },
    {
      label: "Total Expenses",
      value: formatMoney(summary.totalExpenses),
      hint: expenseHint,
      icon: Fuel,
      clickable: true,
      onClick: onExpenseClick,
    },
    {
      label: "Net Profit",
      value: formatMoney(summary.netProfit),
      hint:
        summary.totalProfitAdjustment !== 0
          ? `Profit adj. ${summary.totalProfitAdjustment > 0 ? "+" : "−"}${formatMoney(Math.abs(summary.totalProfitAdjustment))} · tap to edit`
          : "Tap to adjust",
      icon: summary.netProfit < 0 ? TrendingDown : TrendingUp,
      tone: profitTone,
      clickable: true,
      onClick: onNetProfitClick,
    },
    {
      label: "Profit / KM",
      value: formatProfitPerKm(summary.profitPerKm),
      hint: "Net profit ÷ KM",
      icon: Receipt,
      tone: perKmTone,
    },
    {
      label: "Gross / KM",
      value: formatGrossProfitPerKm(summary.grossProfitPerKm),
      hint: "Fare ÷ KM",
      icon: Gauge,
      tone: grossPerKmTone,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
      {cards.map((card) => (
        <SummaryCard
          key={card.label}
          config={card}
          onClick={card.onClick}
        />
      ))}
    </div>
  );
}

function SummaryCard({
  config,
  onClick,
}: {
  config: CardConfig;
  onClick?: () => void;
}) {
  const Icon = config.icon;
  const toneClass =
    config.tone === "profit"
      ? "text-emerald-600"
      : config.tone === "loss"
        ? "text-rose-600"
        : "text-slate-900";
  const iconTone =
    config.tone === "profit"
      ? "bg-emerald-50 text-emerald-600"
      : config.tone === "loss"
        ? "bg-rose-50 text-rose-600"
        : "bg-blue-50 text-blue-600";
  const isClickable = config.clickable && !!onClick;

  return (
    <div
      className={cn(
        "min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm cursor-pointer transition hover:bg-slate-50",
        isClickable ? "hover:bg-blue-50" : "",
      )}
      onClick={isClickable ? onClick : undefined}
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : undefined}
      aria-label={isClickable ? `View ${config.label} breakdown` : undefined}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 break-words text-xs font-medium uppercase tracking-wide text-slate-500">
          {config.label}
        </p>
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
            iconTone,
          )}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </span>
      </div>
      <p
        className={cn(
          "mt-3 break-words text-base font-semibold leading-tight tracking-tight tabular-nums sm:text-xl",
          toneClass,
        )}
      >
        {config.value}
      </p>
      <p className="mt-1 text-xs text-slate-500">{config.hint}</p>
    </div>
  );
}
