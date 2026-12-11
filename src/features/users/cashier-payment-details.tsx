import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogBody, DialogFooter } from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/currency";
import type { CashierPayment } from "./users-api";

export function CashierPaymentDetails({ payment, close }: {
  payment: CashierPayment;
  close: () => void;
}) {
  const paymentUrl = payment.payment_url?.trim();
  const manual = payment.manual || payment.method === "manual";
  const canPayOnline = !manual && paymentUrl?.startsWith("https://");
  const amount = payment.amount_text || (payment.amount === undefined ? "" : formatCurrency(payment.amount));
  const details = [
    ["Nomor invoice", payment.invoice_no],
    ["Total tagihan", amount],
    ["Batas pembayaran", payment.expires_at],
    ["Durasi", payment.duration_months ? `${payment.duration_months} bulan` : ""],
    ["Akhir periode", payment.period_end],
    ["Kunci lisensi", payment.license_key],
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
        {manual && !payment.message && <p>Hubungi admin LicenseHub untuk instruksi pembayaran manual.</p>}
        {!manual && !canPayOnline && <p>Tautan pembayaran belum tersedia.</p>}
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={close}>Tutup</Button>
        {canPayOnline && (
          <Button asChild>
            <a href={paymentUrl} target="_blank" rel="noopener noreferrer">
              Bayar <ExternalLink aria-hidden="true" />
            </a>
          </Button>
        )}
      </DialogFooter>
    </>
  );
}
