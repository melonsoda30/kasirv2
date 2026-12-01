import type { DashboardSummaryData } from "./dashboard-api";
import { RevenueBar } from "./dashboard-revenue-bar";

const percentage = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

export function BranchRevenue({ branches }: { branches: NonNullable<DashboardSummaryData["top_branch"]>["data"] }) {
  if (!branches.length) return <p className="text-sm text-muted-foreground">Belum ada pendapatan cabang.</p>;
  return (
    <ol className="divide-y">
      {branches.map(({ branch_id, branch_name, revenue, share }) => (
        <RevenueBar key={branch_id} label={branch_name || branch_id} revenue={revenue}
          percent={share} detail={`${percentage.format(share)}% dari pendapatan`} />
      ))}
    </ol>
  );
}
