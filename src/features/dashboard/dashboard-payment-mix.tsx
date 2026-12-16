import { useTranslation } from "react-i18next";
import { formatCurrency, formatNominal } from "@/lib/currency";
import type { DashboardSummaryData } from "./dashboard-api";
import { RevenueBar } from "./dashboard-revenue-bar";

export function PaymentMix({
  payments,
}: {
  payments: NonNullable<DashboardSummaryData["payment_mix"]>["data"];
}) {
  const { t } = useTranslation();
  if (!payments.length)
    return (
      <p className="text-sm text-muted-foreground">
        {t("dashboard.empty.payments")}
      </p>
    );
  const maximum = Math.max(1, ...payments.map(({ revenue }) => revenue));
  return (
    <ol className="divide-y">
      {payments.map(({ method, trx_count, revenue, fee_total }) => (
        <RevenueBar
          key={method}
          label={
            method.toLowerCase() === "cash"
              ? t("dashboard.cashMethod")
              : method.replaceAll("_", " ").toUpperCase()
          }
          revenue={revenue}
          percent={(revenue / maximum) * 100}
          secondary
          detail={[
            t("dashboard.trxCount", { count: formatNominal(trx_count) }),
            fee_total
              ? t("dashboard.feeLabel", { amount: formatCurrency(fee_total) })
              : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        />
      ))}
    </ol>
  );
}
