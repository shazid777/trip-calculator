import {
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
}

interface CardConfig {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tone?: "default" | "profit" | "loss";
}

export function SummaryCards({ summary }: SummaryCardsProps) {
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
      label: "Total Expenses",
      value: formatMoney(summary.totalExpenses),
      hint: "Distance × rate",
      icon: Fuel,
    },
    {
      label: "Net Profit",
      value: formatMoney(summary.netProfit),
      hint: "Fare − expenses",
      icon: summary.netProfit < 0 ? TrendingDown : TrendingUp,
      tone: profitTone,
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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 md:gap-4">
      {cards.map((card) => (
        <SummaryCard key={card.label} config={card} />
      ))}
    </div>
  );
}

function SummaryCard({ config }: { config: CardConfig }) {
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

  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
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
