import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  CircleCheck,
  Clock,
  ExternalLink,
  TriangleAlert,
} from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  fetchRegistrationStatus,
  registrationError,
  type RegistrationInvoice,
} from "./registration-api";

const registrationStatuses = {
  pending: {
    title: "Menunggu pembayaran",
    icon: Clock,
    tone: "bg-warning text-warning-foreground",
  },
  active: {
    title: "Pendaftaran berhasil",
    icon: CircleCheck,
    tone: "bg-success text-success-foreground",
  },
  expired: {
    title: "Pendaftaran kedaluwarsa",
    icon: TriangleAlert,
    tone: "bg-destructive-muted text-destructive",
  },
  blocked: {
    title: "Aktivasi ditolak",
    icon: TriangleAlert,
    tone: "bg-destructive-muted text-destructive",
  },
};

const detailLabelClass = "text-xs text-muted-foreground";
const detailValueClass = "mt-1 wrap-anywhere text-sm font-medium";

export function RegistrationPayment({
  invoice,
  onReset,
}: {
  invoice: RegistrationInvoice;
  onReset: () => void;
}) {
  const navigate = useNavigate();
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
  const paymentUrl = payment.payment_url?.startsWith("https://")
    ? payment.payment_url
    : undefined;
  const paymentDeadline = payment.expires_at || invoice.registration_expires_at;
  const { title, icon: StatusIcon, tone } = registrationStatuses[status];
  const statusMessage =
    registration?.message ||
    (status === "active" ? "Akun Anda sudah aktif dan siap digunakan." : "");

  useEffect(() => {
    if (status !== "active") return;
    onReset();
    void navigate({ to: "/login", search: { redirect: "/" }, replace: true });
  }, [navigate, onReset, status]);

  return (
    <section className="grid gap-4" aria-labelledby="registration-status-title">
      <div
        className="bento-surface flex items-start gap-3 p-4 sm:p-5"
        role="status"
      >
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            tone,
          )}
        >
          <StatusIcon className="size-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 self-center">
          <h1
            id="registration-status-title"
            className="text-lg leading-snug font-semibold tracking-tight"
          >
            {title}
          </h1>
          {statusMessage && (
            <p className="mt-1 text-sm text-muted-foreground">
              {statusMessage}
            </p>
          )}
        </div>
      </div>

      {status === "pending" && (
        <div className="bento-surface overflow-hidden">
          <dl className="grid gap-4 border-b p-4 sm:grid-cols-2 sm:p-5">
            <div className="min-w-0">
              <dt className="text-sm text-muted-foreground">Total tagihan</dt>
              <dd className="mt-1 wrap-anywhere text-2xl font-semibold tracking-tight tabular-nums">
                {payment.amount_text || invoice.amount_text}
              </dd>
            </div>
            {paymentDeadline && (
              <div className="min-w-0 sm:self-center">
                <dt className={detailLabelClass}>Batas pembayaran</dt>
                <dd className={detailValueClass}>{paymentDeadline}</dd>
              </div>
            )}
          </dl>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-4 p-4 sm:p-5">
            <div className="col-span-2 min-w-0">
              <dt className={detailLabelClass}>Paket</dt>
              <dd className={detailValueClass}>{invoice.plan.name}</dd>
            </div>
            <div className="min-w-0">
              <dt className={detailLabelClass}>Pendaftaran</dt>
              <dd className={detailValueClass}>{invoice.order_id}</dd>
            </div>
            {payment.invoice_no && (
              <div className="min-w-0">
                <dt className={detailLabelClass}>Invoice</dt>
                <dd className={detailValueClass}>{payment.invoice_no}</dd>
              </div>
            )}
          </dl>
          <div className="grid gap-3 border-t p-4 sm:p-5">
            {payment.manual && (
              <p className="text-sm">
                {payment.message ||
                  "Hubungi admin untuk menyelesaikan pembayaran manual."}
              </p>
            )}
            {!payment.manual && paymentUrl && (
              <Button asChild size="lg" className="rounded-xl">
                <a
                  href={paymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Bayar"
                >
                  Bayar <ExternalLink aria-hidden="true" />
                </a>
              </Button>
            )}
            {!payment.manual && !paymentUrl && (
              <p className="text-sm text-muted-foreground">
                Tautan pembayaran belum tersedia.
              </p>
            )}
            {statusQuery.isError && (
              <p role="alert" className="text-sm text-destructive">
                {registrationError(
                  statusQuery.error,
                  "Gagal memeriksa status. Status akan diperiksa lagi.",
                )}
              </p>
            )}
          </div>
        </div>
      )}

      {(status === "expired" || status === "blocked") && (
        <Button
          type="button"
          size="lg"
          className="rounded-xl"
          onClick={onReset}
        >
          Mulai pendaftaran baru
        </Button>
      )}
    </section>
  );
}
