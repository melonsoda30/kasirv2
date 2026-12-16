import { useTranslation } from "react-i18next";
import type { DashboardSummaryData } from "./dashboard-api";
import { RevenueBar } from "./dashboard-revenue-bar";

const percentage = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

export function BranchRevenue({ branches }: { branches: NonNullable<DashboardSummaryData["top_branch"]>["data"] }) {
  const { t } = useTranslation();
  if (!branches.length) return <p className="text-sm text-muted-foreground">{t("dashboard.empty.branches")}</p>;
  return (
    <ol className="divide-y">
      {branches.map(({ branch_id, branch_name, revenue, share }) => (
        <RevenueBar key={branch_id} label={branch_name || branch_id} revenue={revenue}
          percent={share} detail={t("dashboard.branchShare", { percent: percentage.format(share) })} />
      ))}
    </ol>
  );
}
