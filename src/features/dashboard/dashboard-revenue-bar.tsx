import { cn } from "cn";
import { formatCurrency } from "@/lib/currency";

export function RevenueBar({ label, revenue, percent, detail, secondary }: {
  label: string;
  revenue: number;
  percent: number;
  detail: string;
  secondary?: boolean;
}) {
  return (
    <li className="space-y-1.5 py-2 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="min-w-0 wrap-anywhere font-medium">{label}</span>
        <span className="wrap-anywhere font-semibold tabular-nums">{formatCurrency(revenue)}</span>
      </div>
      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", secondary ? "bg-chart-2" : "bg-chart-1")}
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
      </div>
      <p className="text-xs text-muted-foreground tabular-nums">{detail}</p>
    </li>
  );
}
