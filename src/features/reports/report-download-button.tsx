import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ReportRow } from "./report-api";
import { downloadReportExcel } from "./report-excel";

export function ReportDownloadButton({ filename, loadRows, variant }: {
  filename: string;
  loadRows: () => Promise<ReportRow[]>;
  variant?: "default" | "outline";
}) {
  const { t } = useTranslation();
  const download = useMutation({
    mutationFn: async () => {
      const rows = await loadRows();
      if (!rows.length) {
        toast.info(t("common.report.empty"));
        return;
      }
      await downloadReportExcel(filename, rows);
    },
    onError: (error) => {
      const message = isAxiosError<{ msg?: string }>(error)
        ? error.response?.data?.msg || t("common.report.downloadError")
        : error.message;
      toast.error(message);
    },
    gcTime: 0,
    meta: { toast: false },
  });

  return (
    <Button type="button" variant={variant} loading={download.isPending} onClick={() => download.mutate()}>
      <Download aria-hidden="true" /> {t("common.report.downloadExcel")}
    </Button>
  );
}
