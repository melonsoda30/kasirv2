import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { FileText } from "lucide-react";
import type { DateRange } from "react-day-picker";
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
import { ReportDownloadButton } from "@/features/reports/report-download-button";
import { fetchCashSessionExport } from "./cash-session-api";

export function CashSessionExportDrawer() {
  const { t } = useTranslation();
  const id = useId();
  const [draft, setDraft] = useState<DateRange>();

  return (
    <Drawer>
      <DrawerTrigger asChild>
        <Button type="button" variant="outline" size="sm" aria-label={t("cashSession.export.title")}>
          <FileText aria-hidden="true" /> {t("cashSession.export.button")}
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{t("cashSession.export.title")}</DrawerTitle>
          <DrawerDescription>{t("cashSession.export.description")}</DrawerDescription>
        </DrawerHeader>
        <DrawerBody>
          <div className="space-y-2">
            <label htmlFor={id} className="text-sm font-medium">{t("cashSession.export.dateLabel")}</label>
            <DatePickerRange type="modal" id={id} value={draft} onChange={setDraft} />
          </div>
        </DrawerBody>
        <DrawerFooter>
          <ReportDownloadButton
            filename="laporan-tutup-buku.xlsx"
            loadRows={() => fetchCashSessionExport({
              startDate: draft?.from && format(draft.from, "yyyy-MM-dd"),
              endDate: draft?.to && format(draft.to, "yyyy-MM-dd"),
            })}
          />
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
