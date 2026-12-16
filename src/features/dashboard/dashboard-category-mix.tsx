import { useTranslation } from "react-i18next";
import { formatCurrency, formatNominal } from "@/lib/currency";
import type { DashboardSummaryData } from "./dashboard-api";

export function CategoryMix({ categories }: { categories: NonNullable<DashboardSummaryData["category_mix"]>["data"] }) {
  const { t } = useTranslation();
  if (!categories.length) return <p className="text-sm text-muted-foreground">{t("dashboard.empty.categories")}</p>;
  return (
    <dl className="divide-y text-sm">
      {categories.map(({ category, qty, revenue }) => (
        <div key={category} className="flex min-w-0 items-center justify-between gap-3 py-2.5">
          <dt className="min-w-0 wrap-anywhere font-medium capitalize">{category}</dt>
          <dd className="max-w-[55%] space-y-0.5 text-right tabular-nums">
            <span className="block wrap-anywhere font-semibold">{formatCurrency(revenue)}</span>
            <span className="block text-xs text-muted-foreground">{t("dashboard.unitCount", { count: formatNominal(qty) })}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
