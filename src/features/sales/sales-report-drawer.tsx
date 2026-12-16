import { useId, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { ExternalLink, FileText } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { toast } from "sonner";
import { DatePickerRange } from "@/components/date-picker-range";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { fetchSalesHistoryExport, fetchSalesHistoryTable, type ReportDateFilters } from "@/features/reports/report-api";
import { ReportDownloadButton } from "@/features/reports/report-download-button";

export function SalesReportDrawer() {
  const { t, i18n } = useTranslation();
  const dateId = useId();
  const [dateRange, setDateRange] = useState<DateRange>();
  const dates = {
    startDate: dateRange?.from && format(dateRange.from, "yyyy-MM-dd"),
    endDate: dateRange?.to && format(dateRange.to, "yyyy-MM-dd"),
  };
  const report = useMutation({
    mutationFn: async ({ tab, status, dates }: { tab: Window; status: HTMLParagraphElement; dates: ReportDateFilters }) => {
      const html = await fetchSalesHistoryTable(undefined, dates);
      if (tab.closed) return;

      const frame = status.ownerDocument.createElement("iframe");
      frame.title = t("sales.report.tableTitle");
      frame.setAttribute("sandbox", "");
      frame.referrerPolicy = "no-referrer";
      frame.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;background:white";
      frame.srcdoc = html;
      status.replaceWith(frame);
    },
    onError: (_, { status }) => {
      status.textContent = t("sales.report.loadErrorTab");
      toast.error(t("sales.report.loadError"));
    },
    gcTime: 0,
    meta: { toast: false },
  });

  function viewReport() {
    const tab = window.open("about:blank", "_blank");
    if (!tab) {
      toast.error(t("sales.report.popupBlocked"));
      return;
    }
    tab.opener = null;
    const page = tab.document;
    page.title = t("sales.report.title");
    page.documentElement.lang = i18n.resolvedLanguage ?? "id";
    const viewport = page.createElement("meta");
    viewport.name = "viewport";
    viewport.content = "width=device-width, initial-scale=1";
    page.head.append(viewport);
    const status = page.createElement("p");
    status.setAttribute("role", "status");
    status.textContent = t("sales.report.loading");
    page.body.replaceChildren(status);
    report.mutate({ tab, status, dates });
  }

  return (
    <Drawer>
      <DrawerTrigger asChild>
        <Button type="button" variant="outline" size="sm" aria-label={t("sales.report.title")}>
          <FileText aria-hidden="true" /> {t("sales.report.button")}
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{t("sales.report.title")}</DrawerTitle>
          <DrawerDescription>{t("sales.report.description")}</DrawerDescription>
        </DrawerHeader>
        <DrawerBody>
          <div className="space-y-2">
            <label htmlFor={dateId} className="text-sm font-medium">{t("sales.report.dateLabel")}</label>
            <DatePickerRange type="modal" id={dateId} value={dateRange} onChange={setDateRange} />
          </div>
        </DrawerBody>
        <DrawerFooter actions>
          <ReportDownloadButton filename="laporan-penjualan.xlsx" loadRows={() => fetchSalesHistoryExport(dates)} variant="outline" />
          <Button type="button" loading={report.isPending} onClick={viewReport}>
            <ExternalLink aria-hidden="true" /> {t("sales.report.viewButton")}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
