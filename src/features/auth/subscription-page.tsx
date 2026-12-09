import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { ExternalLink } from "lucide-react";
import { cn } from "cn";
import { PageLayout } from "@/components/page-layout";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatCurrency } from "@/lib/currency";
import { formatDate } from "@/lib/date";
import {
  hasReachedTrialLimit,
  isTrialAccount,
  renewalStorageKey,
  useAuthStore,
  type Account,
} from "./auth-store";
import {
  fetchRegistrationPricing,
  registrationError,
} from "./registration-api";
import {
  confirmedRenewal,
  createRenewal,
  fetchRenewalStatus,
  pendingRenewalSchema,
  type PendingRenewal,
} from "./subscription-api";

const jakartaDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Jakarta",
});

function expiryLabel(value?: string | null) {
  const expiry = value && parseISO(value.slice(0, 10));
  if (expiry && Number.isFinite(expiry.getTime())) return formatDate(expiry);
  return "—";
}

export function SubscriptionPage({
  account,
  sessionVersion,
}: {
  account: Account;
  sessionVersion: number;
}) {
  const storageKey = renewalStorageKey(account);
  const [invoice, setInvoice] = useState<PendingRenewal | undefined>(() => {
    try {
      return pendingRenewalSchema.safeParse(
        JSON.parse(sessionStorage.getItem(storageKey) ?? "null"),
      ).data;
    } catch {
      return undefined;
    }
  });
  const [open, setOpen] = useState(false);
  const [showPlans, setShowPlans] = useState(false);
  const [planCode, setPlanCode] = useState<string>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mountedAt] = useState(Date.now);
  const submitting = useRef(false);
  const appliedInvoice = useRef<string>(undefined);
  const license = account.license;
  const currentCode = license?.plan_code;
  const isTrial = isTrialAccount(account);
  const daysLeft = license?.days_left;
  const changingActivePlan =
    !isTrial && !!license?.is_active && daysLeft !== undefined && daysLeft > 7;
  const chooseFromCatalog = isTrial || changingActivePlan || showPlans;
  const pricingQuery = useQuery({
    queryKey: ["registration-pricing"],
    queryFn: ({ signal }) => fetchRegistrationPricing(signal),
    enabled: open && !invoice && chooseFromCatalog,
    staleTime: 300_000,
    retry: false,
  });
  const plans = (pricingQuery.data?.tiers ?? []).filter(
    ({ code, name }) =>
      !/^(kasir-)?trial$/i.test(code) && !/^trial$/i.test(name.trim()),
  );
  const currentPlan = plans.find(({ code }) => code === currentCode);
  const currentName =
    license?.plan_name ||
    currentPlan?.name ||
    currentCode ||
    (isTrial ? "Masa uji" : "Paket saat ini");
  const currentChoice = currentCode || "";
  const selectedCode = planCode ?? (isTrial ? plans[0]?.code : currentChoice);
  const selectedPlan = plans.find(({ code }) => code === selectedCode);
  const canPay = changingActivePlan
    ? !!currentCode && !!selectedPlan && selectedCode !== currentCode
    : selectedCode !== undefined &&
      (selectedCode === currentChoice || !!selectedPlan);
  const statusQuery = useQuery({
    queryKey: [
      "renew-status",
      storageKey,
      sessionVersion,
      invoice?.invoice.invoice_no,
    ],
    queryFn: ({ signal }) => fetchRenewalStatus(signal),
    enabled: !!invoice,
    refetchInterval: (query) =>
      confirmedRenewal(invoice, query.state.data) ? false : 5_000,
    retry: false,
    gcTime: 0,
  });
  const renewed = confirmedRenewal(invoice, statusQuery.data);
  const renewedExpiry = renewed?.expires_at;
  const renewedLabel = renewed?.status_label;
  const renewedPlanCode = renewed?.plan_code;
  const renewedPlanName = renewed?.plan_name;
  const billing = invoice?.invoice;
  const invoiceExpiry =
    billing?.expires_at &&
    parseISO(
      billing.expires_at.includes(" ")
        ? billing.expires_at.replace(" ", "T") + "+07:00"
        : billing.expires_at,
    );
  const lastStatusCheck = Math.max(
    mountedAt,
    statusQuery.dataUpdatedAt,
    statusQuery.errorUpdatedAt,
  );
  const invoiceExpired =
    !!invoiceExpiry && invoiceExpiry.getTime() <= lastStatusCheck;
  const paymentUrl = billing?.payment_url?.startsWith("https://")
    ? billing.payment_url
    : undefined;
  const trialExhausted = hasReachedTrialLimit(account);
  const expired = !license?.is_active || trialExhausted;
  const licenseStatus = trialExhausted ? "Trial habis" : license?.status_label;

  useEffect(() => {
    if (
      !invoice ||
      !renewedExpiry ||
      appliedInvoice.current === invoice.invoice.invoice_no
    )
      return;
    const auth = useAuthStore.getState();
    const activeAccount = auth.session?.account;
    if (
      auth.sessionVersion !== sessionVersion ||
      !activeAccount ||
      activeAccount.event_id !== account.event_id
    )
      return;
    const current = activeAccount.license;
    const remainingDays = differenceInCalendarDays(
      parseISO(renewedExpiry),
      parseISO(jakartaDate.format(new Date())),
    );
    auth.updateAccount({
      license: {
        ...current,
        status: "active",
        status_label: renewedLabel || "Aktif",
        expires_at: renewedExpiry,
        days_left: remainingDays,
        expiring_soon: remainingDays <= (current?.warn_days ?? 7),
        is_active: true,
        has_license: true,
        read_only: false,
        plan_code: renewedPlanCode || invoice.plan?.code,
        plan_name: renewedPlanName || invoice.plan?.name,
        trial: {
          is_trial: false,
          limit: 0,
          used: 0,
          left: 0,
          limit_reached: false,
        },
      },
    });
    auth.dismissTrialLimitAfterLogin();
    appliedInvoice.current = invoice.invoice.invoice_no;
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      /* The finished invoice stays in memory. */
    }
  }, [
    account.event_id,
    invoice,
    renewedExpiry,
    renewedLabel,
    renewedPlanCode,
    renewedPlanName,
    sessionVersion,
    storageKey,
  ]);

  function changeOpen(next: boolean) {
    if (submitting.current) return;
    if (renewed) setInvoice(undefined);
    if (next) {
      setShowPlans(false);
      setPlanCode(undefined);
      setError("");
    }
    setOpen(next);
  }

  async function submit() {
    if (!canPay || submitting.current || invoice) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const requestedCode =
        selectedCode === currentChoice && !isTrial ? undefined : selectedCode;
      const result = await createRenewal(requestedCode);
      if (useAuthStore.getState().sessionVersion !== sessionVersion) return;
      let billedPlan: PendingRenewal["plan"];
      if (result.created && selectedPlan)
        billedPlan = { code: selectedPlan.code, name: selectedPlan.name };
      if (result.created && !requestedCode && currentCode)
        billedPlan = { code: currentCode, name: currentName };
      const pending = {
        invoice: result,
        previousExpiry: license?.expires_at,
        plan: billedPlan,
      };
      setInvoice(pending);
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(pending));
      } catch {
        /* Keep the invoice in memory. */
      }
    } catch (cause) {
      setError(registrationError(cause, "Gagal membuat tagihan langganan."));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  let actionLabel = "Perbarui";
  if (changingActivePlan) actionLabel = "Ganti paket";
  if (isTrial) actionLabel = "Berlangganan";
  let dialogTitle = actionLabel;
  if (billing)
    dialogTitle = renewed ? "Pembayaran selesai" : "Tagihan langganan";
  const showCurrentOption = !isTrial && (!chooseFromCatalog || !currentPlan);

  return (
    <PageLayout title="Langganan" prevLink="/profil" branchSwitcher={null}>
      <section
        className="bento-surface space-y-4 p-4 sm:p-5"
        aria-labelledby="current-plan-title"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Paket saat ini</p>
            <h2 id="current-plan-title" className="mt-1 text-lg font-semibold">
              {currentName}
            </h2>
          </div>
          <StatusBadge tone={expired ? "warning" : "ready"}>
            {licenseStatus || (expired ? "Tidak aktif" : "Aktif")}
          </StatusBadge>
        </div>
        <dl className="grid grid-cols-2 gap-3 border-t pt-4 text-sm">
          <div>
            <dt className="text-muted-foreground">Berlaku hingga</dt>
            <dd className="mt-1 font-medium">
              {expiryLabel(license?.expires_at)}
            </dd>
          </div>
          {daysLeft !== undefined && !expired && (
            <div>
              <dt className="text-muted-foreground">Sisa masa berlaku</dt>
              <dd className="mt-1 font-medium">{daysLeft} hari</dd>
            </div>
          )}
        </dl>
        <Button type="button" onClick={() => changeOpen(true)}>
          {billing && !renewed ? "Lihat tagihan" : actionLabel}
        </Button>
      </section>

      <Dialog open={open} onOpenChange={changeOpen}>
        <DialogContent closeDisabled={busy}>
          <DialogHeader>
            <DialogTitle>{dialogTitle}</DialogTitle>
            <DialogDescription>
              {renewed &&
                `Langganan aktif hingga ${expiryLabel(renewedExpiry)}.`}
              {billing && !renewed && `Invoice ${billing.invoice_no}`}
              {!billing && "Pembayaran berlaku untuk seluruh akun toko."}
            </DialogDescription>
          </DialogHeader>
          {!billing && (
            <DialogBody className="space-y-3">
              <fieldset className="grid gap-2" disabled={busy}>
                <legend className="sr-only">Pilih paket langganan</legend>
                {showCurrentOption && (
                  <PlanOption
                    code={currentChoice}
                    name={currentName}
                    price={currentPlan?.price}
                    current
                    selected={selectedCode === currentChoice}
                    onSelect={setPlanCode}
                  />
                )}
                {chooseFromCatalog &&
                  plans.map((plan) => (
                    <PlanOption
                      key={plan.code}
                      {...plan}
                      current={!isTrial && plan.code === currentCode}
                      selected={selectedCode === plan.code}
                      onSelect={setPlanCode}
                    />
                  ))}
              </fieldset>
              {!chooseFromCatalog && (
                <Button
                  type="button"
                  variant="link"
                  className="h-auto p-0"
                  onClick={() => setShowPlans(true)}
                  disabled={busy}
                >
                  Ganti paket
                </Button>
              )}
              {chooseFromCatalog && pricingQuery.isPending && (
                <Skeleton
                  aria-label="Memuat paket"
                  className="h-14 w-full rounded-xl"
                />
              )}
              {chooseFromCatalog && pricingQuery.isError && (
                <div className="space-y-2">
                  <p role="alert" className="text-destructive">
                    {pricingQuery.error.message}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void pricingQuery.refetch()}
                  >
                    Muat ulang
                  </Button>
                </div>
              )}
              {chooseFromCatalog &&
                pricingQuery.isSuccess &&
                plans.length === 0 && (
                  <p className="text-muted-foreground">
                    Belum ada paket berlangganan yang tersedia.
                  </p>
                )}
              {/* {changingActivePlan && !currentCode && (
                <p className="text-muted-foreground">Kode paket saat ini belum tersedia. Pilihan paket dapat ditagihkan setelah kode paket dikonfirmasi.</p>
              )} */}
              {error && (
                <p role="alert" className="text-destructive">
                  {error}
                </p>
              )}
            </DialogBody>
          )}
          {billing && !renewed && (
            <DialogBody className="space-y-3">
              <dl className="grid grid-cols-2 gap-3 rounded-xl border p-3">
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Total tagihan</dt>
                  <dd className="text-lg font-semibold">
                    {billing.amount_text}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Jumlah akun</dt>
                  <dd className="font-medium">{billing.account_count} akun</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Durasi</dt>
                  <dd className="font-medium">
                    {billing.duration_months} bulan
                  </dd>
                </div>
              </dl>
              {billing.expires_at && !invoiceExpired && (
                <p className="text-muted-foreground">
                  Batas pembayaran {billing.expires_at}
                </p>
              )}
              {billing.manual && (
                <p>
                  {billing.message ||
                    "Hubungi admin LicenseHub untuk instruksi transfer dan konfirmasi pembayaran."}
                </p>
              )}
              {!billing.manual && !paymentUrl && !invoiceExpired && (
                <p>Tautan pembayaran belum tersedia.</p>
              )}
              {invoiceExpired && (
                <p>Tagihan kedaluwarsa. Periksa status jika sudah membayar.</p>
              )}
              {statusQuery.isError && (
                <p role="alert" className="text-destructive">
                  {statusQuery.error.message}
                </p>
              )}
              {!statusQuery.isError && !invoiceExpired && (
                <p role="status" className="text-muted-foreground">
                  Menunggu konfirmasi pembayaran.
                </p>
              )}
            </DialogBody>
          )}
          <DialogFooter>
            {!billing && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => changeOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="button"
                  loading={busy}
                  disabled={!canPay}
                  onClick={() => void submit()}
                >
                  Bayar
                </Button>
              </>
            )}
            {billing && !renewed && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  loading={statusQuery.isFetching}
                  onClick={() => void statusQuery.refetch()}
                >
                  Cek status
                </Button>
                {!billing.manual && paymentUrl && !invoiceExpired && (
                  <Button asChild>
                    <a
                      href={paymentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Bayar invoice <ExternalLink aria-hidden="true" />
                    </a>
                  </Button>
                )}
                {invoiceExpired && (
                  <Button
                    type="button"
                    disabled={statusQuery.isFetching}
                    onClick={() => {
                      setInvoice(undefined);
                      setPlanCode(undefined);
                      try {
                        sessionStorage.removeItem(storageKey);
                      } catch {
                        /* The invoice is cleared in memory. */
                      }
                    }}
                  >
                    Buat tagihan baru
                  </Button>
                )}
              </>
            )}
            {renewed && (
              <Button type="button" onClick={() => changeOpen(false)}>
                Selesai
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageLayout>
  );
}

function PlanOption({
  code,
  name,
  price,
  current,
  selected,
  onSelect,
}: {
  code: string;
  name: string;
  price?: number;
  current: boolean;
  selected: boolean;
  onSelect: (code: string) => void;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 has-focus-visible:ring-2 has-focus-visible:ring-ring",
        selected && "border-primary bg-primary/5",
      )}
    >
      <input
        type="radio"
        name="subscription-plan"
        checked={selected}
        onChange={() => onSelect(code)}
        className="mt-0.5 size-4 shrink-0 accent-primary"
      />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{name}</span>
        {price !== undefined && (
          <span className="text-xs text-muted-foreground">
            {formatCurrency(price)} per akun
          </span>
        )}
      </span>
      {current && (
        <StatusBadge tone="neutral" className="shrink-0">
          Saat ini
        </StatusBadge>
      )}
    </label>
  );
}
