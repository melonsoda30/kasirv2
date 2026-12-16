import { useTranslation } from "react-i18next";
import { cn } from "cn";
import type { DashboardSummaryData } from "./dashboard-api";
import { dashboardMetrics } from "./dashboard-metrics";

export function DashboardKpis({
  metrics,
  comparisonLabel,
  comparisonDates,
}: {
  metrics: NonNullable<DashboardSummaryData["kpi"]>;
  comparisonLabel: string;
  comparisonDates: string;
}) {
  const { t } = useTranslation();
  const visibleMetrics = dashboardMetrics.filter(({ key }) => metrics[key] !== undefined);

  return (
    <dl
      aria-label={t("dashboard.metricsAria")}
      className={cn(
        "grid grid-cols-2 gap-3",
        visibleMetrics.length > 4 ? "md:grid-cols-3" : "md:grid-cols-4",
      )}
    >
      {visibleMetrics.map(({ key, format }) => {
        const entry = metrics[key];
        if (!entry) return null;
        const { value, previous, grow } = entry;
        const change = Number.parseFloat(grow.trim().replace(",", "."));
        return (
          <div key={key} className="bento-surface space-y-2 p-3 sm:p-4">
            <dt className="text-xs font-medium text-muted-foreground sm:text-sm">
              {t(`dashboard.metrics.${key}`)}
            </dt>
            <dd className="wrap-anywhere text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">
              {format(value)}
            </dd>
            <dd
              title={`${comparisonDates} · ${format(previous)}`}
              className="text-xs text-muted-foreground"
            >
              <span
                className={cn(
                  "font-medium tabular-nums",
                  change > 0 && "text-success-foreground",
                  change < 0 && "text-destructive",
                )}
              >
                {grow}
              </span>{" "}
              {comparisonLabel}
            </dd>
            
          </div>
        );
      })}
    </dl>
  );
}
