import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatCurrency, formatNominal } from "@/lib/currency";
import type { SessionSummaryData } from "./dashboard-api";
import { DashboardSection } from "./dashboard-section";

const summaryDate = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export function DailyShiftSummary({
  summary,
}: {
  summary: Extract<SessionSummaryData, { date: string }>;
}) {
  const { t } = useTranslation();
  const date = new Date(`${summary.date}T00:00:00+07:00`);
  const rows = [
    [t("dashboard.shift.totalRevenue"), formatCurrency(summary.total_omzet)],
    [t("dashboard.shift.cashIn"), formatCurrency(summary.total_cash_in)],
    [t("dashboard.shift.tolerance"), formatCurrency(summary.cash_tolerance)],
    [t("dashboard.shift.exceeded"), formatNominal(summary.exceeded_count)],
  ] as const;

  return (
    <DashboardSection
      title={t("dashboard.sections.shiftClosing")}
      detail={
        Number.isNaN(date.getTime()) ? summary.date : summaryDate.format(date)
      }
    >
      <div className="flex flex-wrap gap-2 tabular-nums">
        <StatusBadge tone="neutral">
          {t("dashboard.shift.count", { count: formatNominal(summary.count) })}
        </StatusBadge>
        <StatusBadge tone={summary.open_count > 0 ? "ready" : "neutral"}>
          {t("dashboard.shift.active", { count: formatNominal(summary.open_count) })}
        </StatusBadge>
        <StatusBadge
          tone={summary.total_difference !== 0 ? "warning" : "neutral"}
        >
          {t("dashboard.shift.difference", { amount: formatCurrency(summary.total_difference) })}
        </StatusBadge>
      </div>
      <dl className="divide-y text-sm">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="wrap-anywhere font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <Button asChild variant="outline" size="sm">
        <Link to="/sesi-kas">{t("dashboard.shift.history")}</Link>
      </Button>
    </DashboardSection>
  );
}
