import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { UserRound } from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import type { DashboardSummaryData } from "./dashboard-api";
import { DashboardThumbnail } from "./dashboard-thumbnail";

export function BestSales({ sales }: { sales: NonNullable<DashboardSummaryData["top_kasir"]>["data"] }) {
  const { t } = useTranslation();
  if (!sales.length) return <p className="text-sm text-muted-foreground">{t("dashboard.empty.cashiers")}</p>;

  return (
    <ol className="divide-y">
      {sales.map((sale, index) => (
        <li key={sale.user_id}>
          <Link
            to="/users/$userId"
            params={{ userId: sale.user_id }}
            className="flex min-h-14 items-center gap-3 rounded-lg py-2 text-sm hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <span className="w-5 shrink-0 text-center text-xs tabular-nums text-muted-foreground">{index + 1}</span>
            <DashboardThumbnail path={sale.foto} icon={UserRound} />
            <span className="min-w-0 flex-1 wrap-anywhere font-medium">{sale.name}</span>
            <span className="max-w-[45%] wrap-anywhere text-right font-semibold tabular-nums">{formatCurrency(sale.revenue)}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
