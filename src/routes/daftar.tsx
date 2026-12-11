import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { Banknote, Check, CreditCard, Eye, EyeOff, QrCode } from "lucide-react";
import { cn } from "cn";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getAuthSession } from "@/features/auth/auth-store";
import {
  fetchRegistrationPricing,
  readRegistrationAccount,
  readRegistrationStore,
  registerStore,
  RegistrationError,
  registrationError,
  registrationInvoiceSchema,
  type RegistrationInvoice,
} from "@/features/auth/registration-api";
import { RegistrationPayment } from "@/features/auth/registration-payment";
import { PaymentFeeFields } from "@/features/settings/payment-fee-fields";
import { paymentTypes } from "@/features/settings/payment-types";
import { API_BASE_URL, refreshAuthSession } from "@/lib/api";
import { formatCurrency } from "@/lib/currency";

export const Route = createFileRoute("/daftar")({
  beforeLoad: () => {
    const check = () => {
      if (getAuthSession()) throw redirect({ to: "/", replace: true });
    };
    const refresh = refreshAuthSession();
    return refresh ? refresh.then(check, check) : check();
  },
  component: RegisterPage,
});

const personalFields = [
  {
    name: "fullname",
    label: "Nama lengkap",
    type: "text",
    autoComplete: "name",
    maxLength: 255,
    pattern: ".*\\S.*",
  },
  {
    name: "email",
    label: "Email",
    type: "email",
    autoComplete: "email",
    maxLength: 255,
    pattern: undefined,
  },
  {
    name: "phone",
    label: "Nomor HP",
    type: "tel",
    autoComplete: "tel",
    maxLength: 50,
    pattern: ".*\\S.*",
  },
  {
    name: "username",
    label: "Username",
    type: "text",
    autoComplete: "username",
    maxLength: 50,
    pattern: "[A-Za-z0-9._\\-]{3,50}",
  },
] as const;

const fieldClassName =
  "rounded-xl border-border bg-transparent font-normal dark:bg-transparent";
const controlClassName = cn(fieldClassName, "h-13");
const invoiceStorageKey = `kasir:registration:${API_BASE_URL}`;
const paymentIcons = {
  cash: Banknote,
  qris: QrCode,
  edc: CreditCard,
  transfer: CreditCard,
};

function RegisterPage() {
  const [invoice, setInvoice] = useState<RegistrationInvoice | null>(() => {
    try {
      const stored = sessionStorage.getItem(invoiceStorageKey);
      return stored
        ? (registrationInvoiceSchema.safeParse(JSON.parse(stored)).data ?? null)
        : null;
    } catch {
      return null;
    }
  });

  function updateInvoice(next: RegistrationInvoice | null) {
    setInvoice(next);
    try {
      if (next) sessionStorage.setItem(invoiceStorageKey, JSON.stringify(next));
      else sessionStorage.removeItem(invoiceStorageKey);
    } catch {
      // The invoice remains available while this page is open.
    }
  }

  return (
    <main
      id="main-content"
      className="page-gutter grid min-h-dvh items-start justify-items-center bg-background pt-[calc(env(safe-area-inset-top)+clamp(1.5rem,7dvh,4rem))] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-foreground"
    >
      <div className="w-full max-w-lg">
        {invoice ? (
          <RegistrationPayment
            invoice={invoice}
            onReset={() => updateInvoice(null)}
          />
        ) : (
          <>
            <header className="mb-5">
              <h1
                id="register-title"
                className="text-[2rem] leading-tight font-bold tracking-tight text-link"
              >
                Daftar akun
              </h1>
            </header>
            <RegistrationForm onRegistered={updateInvoice} />
          </>
        )}
      </div>
    </main>
  );
}

function RegistrationForm({
  onRegistered,
}: {
  onRegistered: (invoice: RegistrationInvoice) => void;
}) {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [visible, setVisible] = useState(false);
  const [planCode, setPlanCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retryOrderId, setRetryOrderId] = useState<string>();
  const admin = useRef<ReturnType<typeof readRegistrationAccount> | null>(null);
  const store = useRef<ReturnType<typeof readRegistrationStore> | null>(null);
  const submitting = useRef(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  const isPersonalStep = step === 1;
  const isStoreStep = step === 2;
  const isPlanStep = step === 3;
  const pricingQuery = useQuery({
    queryKey: ["registration-pricing"],
    queryFn: ({ signal }) => fetchRegistrationPricing(signal),
    enabled: isPlanStep,
    staleTime: 300_000,
    retry: false,
  });
  const pricing = pricingQuery.data;
  const trial = pricing?.trial;
  const plans = pricing?.tiers ?? [];
  const registrationPlans = trial?.available
    ? [{ ...trial, code: trial.plan_code }, ...plans]
    : plans;
  const selectedPlan = registrationPlans.find(({ code }) => code === planCode);

  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    stepHeading.current?.focus();
  }, [step]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setVisible(false);
    setError("");
    if (isPersonalStep) {
      admin.current = readRegistrationAccount(
        new FormData(event.currentTarget),
      );
      setStep(2);
      return;
    }
    if (isStoreStep) {
      const values = readRegistrationStore(new FormData(event.currentTarget));
      if (!values.store.address) {
        setError("Alamat toko wajib diisi.");
        return;
      }
      store.current = values;
      setStep(3);
      return;
    }
    if (!admin.current || !store.current || (!selectedPlan && !retryOrderId))
      return;

    submitting.current = true;
    setBusy(true);
    try {
      const result = await registerStore(
        {
          ...store.current,
          admin: admin.current,
          plan_code: selectedPlan?.code ?? planCode,
        },
        retryOrderId,
      );
      if (result.status === "trial") {
        toast.success(result.message, {
          description: result.notice,
          duration: Infinity,
          closeButton: true,
        });
        await navigate({ to: "/login", search: { redirect: "/" }, replace: true });
        return;
      }
      onRegistered(result.invoice);
    } catch (cause) {
      if (cause instanceof RegistrationError && cause.orderId)
        setRetryOrderId(cause.orderId);
      setError(
        registrationError(cause, "Pendaftaran gagal. Silakan coba lagi."),
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  function goBack() {
    setError("");
    setStep(step - 1);
  }

  return (
    <form
      aria-labelledby="register-title"
      onSubmit={submit}
      aria-busy={busy}
      className="grid gap-4"
    >
      <div className="bento-surface grid gap-4 p-4 sm:p-5">
        <ol aria-label="Langkah pendaftaran" className="grid grid-cols-3 gap-3">
          {[1, 2, 3].map((number) => (
            <li
              key={number}
              aria-current={step === number ? "step" : undefined}
              className={cn(
                "h-1 rounded-full bg-border",
                number <= step && "bg-primary",
              )}
            >
              <span className="sr-only">
                Langkah {number}
                {number < step && " selesai"}
              </span>
            </li>
          ))}
        </ol>

        <fieldset
          aria-labelledby="register-personal-title"
          hidden={!isPersonalStep}
          disabled={!isPersonalStep}
          className={cn(
            "min-w-0 gap-4 sm:grid-cols-2",
            isPersonalStep ? "grid" : "hidden",
          )}
        >
          <h2
            id="register-personal-title"
            ref={isPersonalStep ? stepHeading : undefined}
            tabIndex={-1}
            className="text-base font-semibold sm:col-span-2"
          >
            Data diri
          </h2>
          {personalFields.map(
            ({ name, label, type, autoComplete, maxLength, pattern }) => (
              <div
                key={name}
                className={cn("space-y-2", name === "fullname" && "sm:col-span-2")}
              >
                <label
                  htmlFor={`register-${name}`}
                  className="block text-sm font-medium"
                >
                  {label}
                </label>
                <Input
                  id={`register-${name}`}
                  name={name}
                  type={type}
                  autoComplete={autoComplete}
                  autoCapitalize={name === "fullname" ? "words" : "none"}
                  required
                  maxLength={maxLength}
                  pattern={pattern}
                  className={controlClassName}
                />
              </div>
            ),
          )}
          <div className="space-y-2">
            <label
              htmlFor="register-password"
              className="block text-sm font-medium"
            >
              Password
            </label>
            <div className="relative">
              <Input
                id="register-password"
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="new-password"
                aria-describedby="register-password-hint"
                minLength={8}
                required
                className={cn(controlClassName, "pr-12")}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                className="absolute top-1/2 right-1.5 size-10 -translate-y-1/2 text-muted-foreground"
                aria-label={
                  visible ? "Sembunyikan password" : "Tampilkan password"
                }
                aria-pressed={visible}
                onClick={() => setVisible((value) => !value)}
              >
                {visible ? (
                  <EyeOff aria-hidden="true" />
                ) : (
                  <Eye aria-hidden="true" />
                )}
              </Button>
            </div>
            <p
              id="register-password-hint"
              className="text-sm text-muted-foreground"
            >
              Minimal 8 karakter.
            </p>
          </div>
        </fieldset>

        <fieldset
          aria-labelledby="register-store-title"
          hidden={!isStoreStep}
          disabled={!isStoreStep}
          className="min-w-0 space-y-4"
        >
          <h2
            id="register-store-title"
            ref={isStoreStep ? stepHeading : undefined}
            tabIndex={-1}
            className="text-base font-semibold"
          >
            Data toko
          </h2>
          <div className="space-y-2">
            <label
              htmlFor="register-store"
              className="block text-sm font-medium"
            >
              Nama toko
            </label>
            <Input
              id="register-store"
              name="storeName"
              autoComplete="organization"
              maxLength={200}
              pattern=".*\S.*"
              required
              className={controlClassName}
            />
          </div>
          <div className="space-y-2">
            <label
              htmlFor="register-address"
              className="block text-sm font-medium"
            >
              Alamat toko
            </label>
            <Textarea
              id="register-address"
              name="storeAddress"
              autoComplete="street-address"
              required
              className={fieldClassName}
            />
          </div>
          <OptionalStoreSettings />
        </fieldset>

        <fieldset
          aria-labelledby="register-plan-title"
          hidden={!isPlanStep}
          disabled={!isPlanStep || busy || !!retryOrderId}
          className="min-w-0 space-y-4"
        >
          <h2
            id="register-plan-title"
            ref={isPlanStep ? stepHeading : undefined}
            tabIndex={-1}
            className="text-base font-semibold"
          >
            Paket langganan
          </h2>
          {isPlanStep && (
            <div className="space-y-2">
              {pricingQuery.isPending && (
                <p role="status" className="text-sm text-muted-foreground">
                  Memuat paket…
                </p>
              )}
              {pricingQuery.isError && !pricing && (
                <div className="grid gap-2">
                  <p role="alert" className="text-sm text-destructive">
                    {registrationError(
                      pricingQuery.error,
                      "Paket pendaftaran gagal dimuat.",
                    )}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void pricingQuery.refetch()}
                  >
                    Muat ulang paket
                  </Button>
                </div>
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                {registrationPlans.map((plan) => {
                  const { code, name, price, price_text, badge, features } = plan;
                  const originalPrice = plan.price_original ?? 0;
                  const isSelected = code === planCode;

                  return (
                    <label
                      key={code}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 text-sm transition-colors hover:bg-muted/60 has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:cursor-not-allowed has-disabled:hover:bg-transparent",
                        isSelected && "border-primary bg-primary/5",
                      )}
                    >
                      <input
                        type="radio"
                        name="plan_code"
                        value={code}
                        checked={isSelected}
                        onChange={() => setPlanCode(code)}
                        className="mt-0.5 size-4 shrink-0 cursor-inherit accent-primary"
                      />
                      <span className="grid min-w-0 gap-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="font-semibold">{name}</span>
                          {badge && (
                            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-primary">
                              {badge}
                            </span>
                          )}
                        </span>
                        <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          {originalPrice > price && (
                            <s className="text-xs text-muted-foreground">
                              {plan.price_original_text || formatCurrency(originalPrice)}
                            </s>
                          )}
                          <span>
                            {price_text || formatCurrency(price)}
                            {price > 0 && " per akun"}
                          </span>
                        </span>
                        {features?.map((feature) => (
                          <span key={feature} className="text-muted-foreground">
                            {feature}
                          </span>
                        ))}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </fieldset>
      </div>

      <div className="grid gap-3">
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {retryOrderId && (
          <p className="text-sm text-muted-foreground">
            Coba lagi untuk melanjutkan pendaftaran {retryOrderId}.
          </p>
        )}
        <div className="flex gap-2">
          {!isPersonalStep && !retryOrderId && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="rounded-xl"
              onClick={goBack}
              disabled={busy}
            >
              Kembali
            </Button>
          )}
          <Button
            type="submit"
            size="lg"
            disabled={busy || (isPlanStep && !selectedPlan && !retryOrderId)}
            className="flex-1 rounded-xl font-semibold"
          >
            {!isPlanStep && "Lanjutkan"}
            {isPlanStep && busy && "Mengirim pendaftaran…"}
            {isPlanStep && !busy && (retryOrderId ? "Coba lagi" : "Daftar")}
          </Button>
        </div>
        <footer className="space-y-1 text-center text-sm text-muted-foreground">
          <p>
            Sudah punya akun?{" "}
            <Link
              to="/login"
              search={{ redirect: "/" }}
              className="font-semibold text-link underline underline-offset-4"
            >
              Masuk
            </Link>
          </p>
        </footer>
      </div>
    </form>
  );
}

function OptionalStoreSettings() {
  const [enabled, setEnabled] = useState(false);
  const [usePpn, setUsePpn] = useState(false);

  return (
    <div>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
        <Checkbox
          name="configureStore"
          value="true"
          checked={enabled}
          onChange={(event) => setEnabled(event.target.checked)}
          aria-controls="register-store-settings"
        />
        <span>
          Pengaturan toko{" "}
          <span className="font-normal text-muted-foreground">(opsional)</span>
        </span>
      </label>
      <fieldset
        id="register-store-settings"
        hidden={!enabled}
        disabled={!enabled}
        className="min-w-0 space-y-4 pt-2"
      >
        <div className="space-y-2">
          <label
            htmlFor="register-branch"
            className="block text-sm font-medium"
          >
            Nama cabang awal{" "}
            <span className="font-normal text-muted-foreground">
              (opsional)
            </span>
          </label>
          <Input
            id="register-branch"
            name="branchName"
            placeholder="Cabang Pusat"
            className={controlClassName}
          />
        </div>
        <fieldset className="min-w-0">
          <legend className="text-sm font-medium">Metode pembayaran</legend>
          <div className="mt-2 grid gap-2">
            {paymentTypes.map(({ value, label }) => (
              <RegistrationPaymentMethod
                key={value}
                method={value}
                label={label}
                disabled={!enabled}
              />
            ))}
          </div>
        </fieldset>
        <div>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
            <Checkbox
              name="usePpn"
              value="true"
              checked={usePpn}
              onChange={(event) => setUsePpn(event.target.checked)}
              aria-controls="register-ppn-fields"
            />
            Gunakan PPN
          </label>
          <fieldset
            id="register-ppn-fields"
            hidden={!usePpn}
            disabled={!usePpn}
          >
            <label className="grid gap-2 text-sm font-medium">
              Tarif PPN (%)
              <Input
                name="ppnRate"
                type="number"
                min={0}
                max={100}
                step="any"
                required
                className={controlClassName}
              />
            </label>
          </fieldset>
        </div>
      </fieldset>
    </div>
  );
}

function RegistrationPaymentMethod({
  method,
  label,
  disabled,
}: {
  method: keyof typeof paymentIcons;
  label: string;
  disabled: boolean;
}) {
  const [enabled, setEnabled] = useState(false);
  const [feeType, setFeeType] = useState("percent");
  const [fee, setFee] = useState("0");
  const hasFee = method !== "cash";
  const fieldsId = `register-payment-${method}`;
  const Icon = paymentIcons[method];

  return (
    <div>
      <Button
        type="button"
        variant="outline"
        className={cn(
          "w-full justify-start gap-3 rounded-xl bg-transparent px-3 py-2 text-left whitespace-normal aria-pressed:font-semibold dark:bg-transparent",
          enabled
            ? "border-primary/30 dark:border-primary/25"
            : "border-border/80 dark:border-border/80",
        )}
        aria-pressed={enabled}
        aria-controls={hasFee ? fieldsId : undefined}
        disabled={disabled}
        onClick={() => setEnabled(!enabled)}
      >
        <Icon aria-hidden="true" />
        <span className="min-w-0 flex-1">{label}</span>
        {enabled && (
          <Check className="text-muted-foreground" aria-hidden="true" />
        )}
      </Button>
      {enabled && <input type="hidden" name="paymentMethods" value={method} />}
      {hasFee && (
        <fieldset
          id={fieldsId}
          hidden={!enabled}
          disabled={disabled || !enabled}
          className="mt-3 mb-2 min-w-0 space-y-3 [&_label]:font-medium"
        >
          <PaymentFeeFields
            feeType={feeType}
            fee={fee}
            changeFeeType={setFeeType}
            changeFee={setFee}
            disabled={disabled || !enabled}
            namePrefix={`payments.${method}.`}
            controlClassName={controlClassName}
          />
        </fieldset>
      )}
    </div>
  );
}
