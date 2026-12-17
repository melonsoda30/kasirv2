import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { DialogBody, DialogFooter } from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/currency";
import type { CashierPayment } from "./users-api";

export function CashierPaymentDetails({ payment, close }: {
  payment: CashierPayment;
  close: () => void;
}) {
  const { t } = useTranslation();
  const paymentUrl = payment.payment_url?.trim();
  const manual = payment.manual || payment.method === "manual";
  const canPayOnline = !manual && paymentUrl?.startsWith("https://");
  const amount = payment.amount_text || (payment.amount === undefined ? "" : formatCurrency(payment.amount));
  const details = [
    [t("users.payment.invoiceNo"), payment.invoice_no],
    [t("users.payment.totalBill"), amount],
    [t("users.payment.deadline"), payment.expires_at],
    [t("users.payment.duration"), payment.duration_months ? t("users.payment.months", { count: payment.duration_months }) : ""],
    [t("users.payment.periodEnd"), payment.period_end],
    [t("users.payment.licenseKey"), payment.license_key],
  ] as const;

  return (
    <>
      <DialogBody className="space-y-3 text-sm">
        <dl className="space-y-2">
          {details.map(([label, value]) => value && (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="break-words text-right font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        {payment.message && <p>{payment.message}</p>}
        {manual && !payment.message && <p>{t("users.payment.manualNotice")}</p>}
        {!manual && !canPayOnline && <p>{t("users.payment.linkUnavailable")}</p>}
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={close}>{t("common.close")}</Button>
        {canPayOnline && (
          <Button asChild>
            <a href={paymentUrl} target="_blank" rel="noopener noreferrer">
              {t("users.payment.pay")} <ExternalLink aria-hidden="true" />
            </a>
          </Button>
        )}
      </DialogFooter>
    </>
  );
}
