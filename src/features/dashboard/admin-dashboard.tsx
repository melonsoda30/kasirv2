import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { useTranslation } from "react-i18next";
import { getAccountBranches, type Account } from "@/features/auth/auth-store";
import { useDashboardQuery, type DashboardPeriodFilter } from "./dashboard-api";
import { DashboardError } from "./dashboard-error";
import {
  dashboardPeriodFilter,
  readDashboardFilter,
  saveDashboardFilter,
} from "./dashboard-filters";
import { DashboardPanels } from "./dashboard-panels";
import { DashboardPeriodPicker } from "./dashboard-period-picker";
import { DashboardSkeleton } from "./dashboard-skeleton";

const kpiComparisonKeys: Record<
  DashboardPeriodFilter["period"],
  string | null
> = {
  today: "dashboard.comparisons.today",
  week: "dashboard.comparisons.week",
  month: "dashboard.comparisons.month",
  year: "dashboard.comparisons.year",
  range: null,
};

export function AdminDashboard({
  account,
  branchId,
}: {
  account: Account;
  branchId?: string;
}) {
  const { t } = useTranslation();
  const [{ period, dateRange }, setSelection] = useState(() =>
    readDashboardFilter(account, "summary"),
  );
  const [rangeError, setRangeError] = useState(false);
  const filter = dashboardPeriodFilter(period, dateRange);
  const query = useDashboardQuery("summary", account, filter, branchId);
  const report = query.data;
  const comparisonKey = kpiComparisonKeys[period];
  const comparisonLabel = comparisonKey ? t(comparisonKey) : null;
  const productBranchNames =
    branchId === "all"
      ? new Map(
          getAccountBranches(account.store).map(({ id, name }) => [id, name]),
        )
      : undefined;

  function selectPeriod(
    nextPeriod: DashboardPeriodFilter["period"],
    nextRange: DateRange | undefined,
  ) {
    const nextFilter = dashboardPeriodFilter(nextPeriod, nextRange);
    setRangeError(!nextFilter);
    if (!nextFilter) return;
    setSelection({ period: nextPeriod, dateRange: nextRange });
    saveDashboardFilter(account, "summary", nextFilter);
  }

  return (
    <div className="mx-auto grid max-w-7xl gap-4">
      <DashboardPeriodPicker
        period={period}
        dateRange={dateRange}
        reportPeriod={report?.period}
        rangeError={rangeError}
        onOpenRange={() => setRangeError(false)}
        onSelectPeriod={selectPeriod}
      />
      {query.isPending && query.isEnabled && (
        <DashboardSkeleton showKpis={!!comparisonLabel} />
      )}
      {!report && query.isError && (
        <DashboardError
          error={query.error}
          isFetching={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      )}
      {report === null && (
        <p className="text-sm text-muted-foreground">
          {t("dashboard.emptyPeriod")}
        </p>
      )}
      {report && (
        <DashboardPanels
          report={report}
          comparisonLabel={comparisonLabel}
          productBranchNames={productBranchNames}
        />
      )}
    </div>
  );
}
