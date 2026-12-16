import { useTranslation } from "react-i18next";
import type { DashboardSummaryData } from "./dashboard-api";
import { BestSales } from "./dashboard-best-sales";
import { BranchRevenue } from "./dashboard-branch-revenue";
import { CategoryMix } from "./dashboard-category-mix";
import { DashboardChart } from "./dashboard-chart";
import { formatDashboardDateRange } from "./dashboard-filters";
import { DashboardKpis } from "./dashboard-kpis";
import { PaymentMix } from "./dashboard-payment-mix";
import { PeakHoursChart } from "./dashboard-peak-hours";
import { DashboardSection } from "./dashboard-section";
import { DailyShiftSummary } from "./dashboard-shift-summary";
import { TrendingProducts } from "./dashboard-trending-products";

const panelGrid =
  "grid gap-4 md:grid-cols-[repeat(auto-fit,minmax(min(100%,21rem),1fr))]";

export function DashboardPanels({
  report,
  comparisonLabel,
  productBranchNames,
}: {
  report: DashboardSummaryData;
  comparisonLabel: string | null;
  productBranchNames?: ReadonlyMap<string, string>;
}) {
  const { t } = useTranslation();
  const {
    kpi,
    period,
    revenue,
    top_product,
    top_kasir,
    top_branch,
    payment_mix,
    peak_hour,
    category_mix,
    session_summary,
  } = report;
  const chartDates =
    revenue && formatDashboardDateRange(revenue.chart_start_date, revenue.chart_end_date);
  const shiftSummary =
    session_summary?.use_session && session_summary.mode === "shift"
      ? session_summary
      : undefined;

  return (
    <>
      {kpi && comparisonLabel && (
        <DashboardKpis
          metrics={kpi}
          comparisonLabel={comparisonLabel}
          comparisonDates={formatDashboardDateRange(
            period.previous_start_date,
            period.previous_end_date,
          )}
        />
      )}
      {revenue && (
        <DashboardSection
          title={t("dashboard.sections.revenueChart")}
          detail={chartDates}
        >
          <DashboardChart
            chart={revenue}
            description={t("dashboard.sections.revenueChartDesc", {
              dates: chartDates,
            })}
          />
        </DashboardSection>
      )}
      {(top_product || top_kasir) && (
        <div className={panelGrid}>
          {top_product && (
            <DashboardSection title={t("dashboard.sections.topProducts")}>
              <TrendingProducts
                products={top_product.data}
                branchNames={productBranchNames}
              />
            </DashboardSection>
          )}
          {top_kasir && (
            <DashboardSection title={t("dashboard.sections.topCashiers")}>
              <BestSales sales={top_kasir.data} />
            </DashboardSection>
          )}
        </div>
      )}
      {(top_branch || payment_mix) && (
        <div className={panelGrid}>
          {top_branch && (
            <DashboardSection title={t("dashboard.sections.branchRevenue")}>
              <BranchRevenue branches={top_branch.data} />
            </DashboardSection>
          )}
          {payment_mix && (
            <DashboardSection title={t("dashboard.sections.paymentMix")}>
              <PaymentMix payments={payment_mix.data} />
            </DashboardSection>
          )}
        </div>
      )}
      {peak_hour && (
        <DashboardSection
          title={t("dashboard.sections.peakHours")}
          detail={t("dashboard.sections.peakHoursDetail")}
        >
          <PeakHoursChart hours={peak_hour.data} />
        </DashboardSection>
      )}
      {(category_mix || shiftSummary) && (
        <div className={panelGrid}>
          {category_mix && (
            <DashboardSection title={t("dashboard.sections.categories")}>
              <CategoryMix categories={category_mix.data} />
            </DashboardSection>
          )}
          {shiftSummary && <DailyShiftSummary summary={shiftSummary} />}
        </div>
      )}
    </>
  );
}
