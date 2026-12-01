import { useId, useState } from "react";
import type { DateRange } from "react-day-picker";
import { cn } from "cn";
import { DatePickerRange } from "@/components/date-picker-range";
import { SelectCombobox } from "@/components/select-combobox";
import { formatDateRange } from "@/lib/date";
import type { DashboardPeriodFilter, DashboardSummaryData } from "./dashboard-api";
import { formatDashboardDateRange } from "./dashboard-filters";

const periods = [
  { value: "today", label: "Hari ini" },
  { value: "week", label: "Minggu ini" },
  { value: "month", label: "Bulan ini" },
  { value: "year", label: "Tahun ini" },
  { value: "range", label: "Rentang tanggal" },
] as const;

export function DashboardPeriodPicker({
  period,
  dateRange,
  reportPeriod,
  rangeError,
  onOpenRange,
  onSelectPeriod,
}: {
  period: DashboardPeriodFilter["period"];
  dateRange?: DateRange;
  reportPeriod?: DashboardSummaryData["period"];
  rangeError: boolean;
  onOpenRange: () => void;
  onSelectPeriod: (
    period: DashboardPeriodFilter["period"],
    range: DateRange | undefined,
  ) => void;
}) {
  const periodId = useId();
  const [rangeOpen, setRangeOpen] = useState(false);
  const rangeLabel =
    period === "range" && dateRange ? formatDateRange(dateRange) : undefined;

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">Ringkasan penjualan</h2>
        {reportPeriod && (
          <p className="text-xs text-muted-foreground tabular-nums">
            {formatDashboardDateRange(
              reportPeriod.start_date,
              reportPeriod.end_date,
            )}
          </p>
        )}
      </div>
      <SelectCombobox
        id={periodId}
        aria-label={
          rangeLabel
            ? `Periode dashboard, ${rangeLabel}`
            : "Periode dashboard"
        }
        value={period}
        options={periods}
        searchable={false}
        triggerLabel={rangeLabel}
        className={cn("max-w-full", rangeLabel ? "w-64" : "w-40")}
        onChange={(value) => {
          const selected = periods.find((option) => option.value === value);
          if (selected?.value === "range") {
            onOpenRange();
            setRangeOpen(true);
          } else if (selected) {
            onSelectPeriod(selected.value, undefined);
          }
        }}
      />
      <DatePickerRange
        id={periodId}
        type="modal"
        value={dateRange}
        dialog={{ open: rangeOpen, onOpenChange: setRangeOpen }}
        onChange={(range) => onSelectPeriod(range ? "range" : "today", range)}
      />
      {rangeError && (
        <p role="alert" className="w-full text-sm text-destructive">
          Rentang tanggal maksimal 10 tahun
        </p>
      )}
    </div>
  );
}
