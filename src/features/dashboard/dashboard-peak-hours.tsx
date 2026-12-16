import { useTranslation } from "react-i18next";
import type { DashboardSummaryData } from "./dashboard-api";
import { DashboardChart } from "./dashboard-chart";

export function PeakHoursChart({
  hours,
}: {
  hours: NonNullable<DashboardSummaryData["peak_hour"]>["data"];
}) {
  const { t } = useTranslation();
  const revenueByHour = new Map(
    hours.map(({ hour, revenue }) => [hour, revenue]),
  );
  const labels = Array.from(
    { length: 24 },
    (_, hour) => `${String(hour).padStart(2, "0")}:00`,
  );
  const data = labels.map((_, hour) => revenueByHour.get(hour) ?? 0);
  return (
    <DashboardChart
      compact
      chart={{ labels, datasets: [{ label: t("dashboard.metrics.revenue"), data }] }}
      description={t("dashboard.sections.peakHoursDesc")}
    />
  );
}
