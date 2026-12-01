import { formatCurrency, formatNominal } from "@/lib/currency";
import type { DashboardSummaryData } from "./dashboard-api";
import { RevenueBar } from "./dashboard-revenue-bar";

export function PaymentMix({ payments }: { payments: NonNullable<DashboardSummaryData["payment_mix"]>["data"] }) {
  if (!payments.length) return <p className="text-sm text-muted-foreground">Belum ada data pembayaran.</p>;
  const maximum = Math.max(1, ...payments.map(({ revenue }) => revenue));
  return (
    <ol className="divide-y">
      {payments.map(({ method, trx_count, revenue, fee_total }) => (
        <RevenueBar key={method} label={method.toLowerCase() === "cash" ? "Tunai" : method.replaceAll("_", " ").toUpperCase()}
          revenue={revenue} percent={revenue / maximum * 100} secondary
          detail={[`${formatNominal(trx_count)} transaksi`, fee_total ? `Biaya ${formatCurrency(fee_total)}` : ""].filter(Boolean).join(" · ")} />
      ))}
    </ol>
  );
}
