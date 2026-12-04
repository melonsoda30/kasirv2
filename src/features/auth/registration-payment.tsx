import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { fetchRegistrationStatus, registrationError, type RegistrationInvoice } from "./registration-api";

const registrationStatuses = {
  pending: "Menunggu konfirmasi pembayaran",
  active: "Pendaftaran berhasil",
  expired: "Pendaftaran kedaluwarsa",
  blocked: "Aktivasi ditolak",
};

export function RegistrationPayment({ invoice, onReset }: {
  invoice: RegistrationInvoice;
  onReset: () => void;
}) {
  const statusQuery = useQuery({
    queryKey: ["registration-status", invoice.order_id],
    queryFn: () => fetchRegistrationStatus(invoice.order_id),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return !status || status === "pending" ? 5_000 : false;
    },
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
    gcTime: 0,
  });
  const registration = statusQuery.data;
  const status = registration?.status ?? "pending";
  const payment = { ...invoice.payment, ...registration?.payment };
  const paymentUrl = payment.payment_url?.startsWith("https://") ? payment.payment_url : undefined;
  const cashier = registration?.default_cashier;

  return (
    <section className="bento-surface grid gap-4 p-4 sm:p-5" aria-labelledby="registration-status-title">
      <div className="space-y-1" role="status">
        <h2 id="registration-status-title" className="text-base font-semibold">{registrationStatuses[status]}</h2>
        {registration?.message && <p className="text-sm text-muted-foreground">{registration.message}</p>}
      </div>

      {status === "pending" && (
        <>
          <dl className="grid gap-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Pendaftaran</dt>
              <dd className="text-right font-medium">{invoice.order_id}</dd>
            </div>
            {payment.invoice_no && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Invoice</dt>
                <dd className="text-right font-medium">{payment.invoice_no}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Paket</dt>
              <dd className="text-right font-medium">{invoice.plan.name}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Total tagihan</dt>
              <dd className="text-right font-semibold">{payment.amount_text || invoice.amount_text}</dd>
            </div>
            {(payment.expires_at || invoice.registration_expires_at) && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Batas pembayaran</dt>
                <dd className="text-right">{payment.expires_at || invoice.registration_expires_at}</dd>
              </div>
            )}
          </dl>
          {payment.manual && (
            <p className="text-sm">{payment.message || "Hubungi admin untuk menyelesaikan pembayaran manual."}</p>
          )}
          {!payment.manual && paymentUrl && (
            <Button asChild size="lg" className="rounded-xl">
              <a href={paymentUrl} target="_blank" rel="noopener noreferrer">Bayar invoice (tab baru)</a>
            </Button>
          )}
          {!payment.manual && !paymentUrl && (
            <p className="text-sm text-muted-foreground">Tautan pembayaran belum tersedia.</p>
          )}
          {statusQuery.isError && (
            <p role="alert" className="text-sm text-destructive">
              {registrationError(statusQuery.error, "Gagal memeriksa status. Status akan diperiksa lagi.")}
            </p>
          )}
        </>
      )}

      {status === "active" && (
        <>
          {cashier && (
            <div className="grid gap-2 rounded-xl border border-border p-3 text-sm">
              <p>Simpan kredensial kasir ini. Password hanya ditampilkan sekali.</p>
              <dl className="grid gap-2">
                <div className="flex flex-wrap justify-between gap-2">
                  <dt>Username kasir</dt>
                  <dd className="break-all font-semibold">{cashier.username}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <dt>Password kasir</dt>
                  <dd className="break-all font-semibold">{cashier.password}</dd>
                </div>
              </dl>
            </div>
          )}
          <Button asChild size="lg" className="rounded-xl">
            <Link to="/login" search={{ redirect: "/" }} onClick={onReset}>Masuk</Link>
          </Button>
        </>
      )}

      {(status === "expired" || status === "blocked") && (
        <Button type="button" size="lg" className="rounded-xl" onClick={onReset}>Mulai pendaftaran baru</Button>
      )}
    </section>
  );
}
