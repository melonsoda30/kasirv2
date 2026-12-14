import { formatCurrency, formatNominal } from "@/lib/currency";

export const dashboardMetrics = [
  { key: "revenue", label: "Pendapatan", format: formatCurrency },
  { key: "trx_count", label: "Transaksi", format: formatNominal },
  { key: "items_sold", label: "Item terjual", format: formatNominal },
  { key: "aov", label: "Rata-rata per transaksi", format: formatCurrency },
  { key: "hpp", label: "HPP", format: formatCurrency },
  { key: "gross_profit", label: "Laba kotor", format: formatCurrency },
] as const;
