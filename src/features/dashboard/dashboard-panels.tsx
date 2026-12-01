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
        <DashboardSection title="Grafik pendapatan" detail={chartDates}>
          <DashboardChart
            chart={revenue}
            description={`Grafik pendapatan ${chartDates}`}
          />
        </DashboardSection>
      )}
      {(top_product || top_kasir) && (
        <div className={panelGrid}>
          {top_product && (
            <DashboardSection title="Produk terlaris">
              <TrendingProducts
                products={top_product.data}
                branchNames={productBranchNames}
              />
            </DashboardSection>
          )}
          {top_kasir && (
            <DashboardSection title="Kasir terbaik">
              <BestSales sales={top_kasir.data} />
            </DashboardSection>
          )}
        </div>
      )}
      {(top_branch || payment_mix) && (
        <div className={panelGrid}>
          {top_branch && (
            <DashboardSection title="Pendapatan per cabang">
              <BranchRevenue branches={top_branch.data} />
            </DashboardSection>
          )}
          {payment_mix && (
            <DashboardSection title="Metode bayar">
              <PaymentMix payments={payment_mix.data} />
            </DashboardSection>
          )}
        </div>
      )}
      {peak_hour && (
        <DashboardSection title="Jam sibuk" detail="Pendapatan per jam">
          <PeakHoursChart hours={peak_hour.data} />
        </DashboardSection>
      )}
      {(category_mix || shiftSummary) && (
        <div className={panelGrid}>
          {category_mix && (
            <DashboardSection title="Kategori">
              <CategoryMix categories={category_mix.data} />
            </DashboardSection>
          )}
          {shiftSummary && <DailyShiftSummary summary={shiftSummary} />}
        </div>
      )}
    </>
  );
}
