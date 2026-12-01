import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatCurrency, formatNominal } from "@/lib/currency";
import type { SessionSummaryData } from "./dashboard-api";
import { DashboardSection } from "./dashboard-section";

const summaryDate = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export function DailyShiftSummary({
  summary,
}: {
  summary: Extract<SessionSummaryData, { date: string }>;
}) {
  const date = new Date(`${summary.date}T00:00:00+07:00`);
  const rows = [
    ["Total pendapatan sesi", formatCurrency(summary.total_omzet)],
    ["Uang tunai masuk", formatCurrency(summary.total_cash_in)],
    ["Toleransi selisih", formatCurrency(summary.cash_tolerance)],
    ["Shift di luar toleransi", formatNominal(summary.exceeded_count)],
  ] as const;

  return (
    <DashboardSection
      title="Tutup buku"
      detail={
        Number.isNaN(date.getTime()) ? summary.date : summaryDate.format(date)
      }
    >
      <div className="flex flex-wrap gap-2 tabular-nums">
        <StatusBadge tone="neutral">
          {formatNominal(summary.count)} shift
        </StatusBadge>
        <StatusBadge tone={summary.open_count > 0 ? "ready" : "neutral"}>
          {formatNominal(summary.open_count)} aktif
        </StatusBadge>
        <StatusBadge
          tone={summary.total_difference !== 0 ? "warning" : "neutral"}
        >
          Selisih {formatCurrency(summary.total_difference)}
        </StatusBadge>
      </div>
      <dl className="divide-y text-sm">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="wrap-anywhere font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <Button asChild variant="outline" size="sm">
        <Link to="/sesi-kas">Riwayat shift</Link>
      </Button>
    </DashboardSection>
  );
}
