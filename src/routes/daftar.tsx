import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { Banknote, Check, CreditCard, Eye, EyeOff, QrCode } from "lucide-react";
import { cn } from "cn";
import { SelectCombobox } from "@/components/select-combobox";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getAuthSession } from "@/features/auth/auth-store";
import { PaymentFeeFields } from "@/features/settings/payment-fee-fields";
import { paymentTypes } from "@/features/settings/payment-types";
import { refreshAuthSession } from "@/lib/api";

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
    required: true,
  },
  {
    name: "username",
    label: "Username",
    type: "text",
    autoComplete: "username",
    required: true,
  },
  {
    name: "email",
    label: "Email",
    type: "email",
    autoComplete: "email",
    required: true,
  },
  {
    name: "phone",
    label: "Nomor HP",
    type: "tel",
    autoComplete: "tel",
    required: false,
  },
] as const;

const fieldClassName = "rounded-xl border-border bg-transparent font-normal dark:bg-transparent";
const controlClassName = cn(fieldClassName, "h-13");
const branchOptions = [
  { value: "true", label: "Ya" },
  { value: "false", label: "Tidak" },
];
const paymentIcons = {
  cash: Banknote,
  qris: QrCode,
  edc: CreditCard,
  transfer: CreditCard,
};

function RegisterPage() {
  const [step, setStep] = useState(1);
  const [visible, setVisible] = useState(false);
  const [checked, setChecked] = useState(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  const isPersonalStep = step === 1;
  const isStoreStep = step === 2;

  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    stepHeading.current?.focus();
  }, [step]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setVisible(false);
    if (isPersonalStep) {
      setStep(2);
      return;
    }
    setChecked(true);
  }

  function goBack() {
    setChecked(false);
    setStep(1);
  }

  return (
    <main
      id="main-content"
      className="page-gutter grid min-h-dvh items-start justify-items-center bg-background pt-[calc(env(safe-area-inset-top)+clamp(1.5rem,7dvh,4rem))] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-foreground"
    >
      <div className="w-full max-w-lg">
        <header className="mb-5">
          <h1
            id="register-title"
            className="text-[2rem] leading-tight font-bold tracking-tight text-link"
          >
            Daftar akun
          </h1>
        </header>

        <form
          aria-labelledby="register-title"
          onSubmit={submit}
          onChange={() => setChecked(false)}
          className="grid gap-4"
        >
          <div className="bento-surface grid gap-4 p-4 sm:p-5">
            <ol
              aria-label="Langkah pendaftaran"
              className="grid grid-cols-2 gap-3"
            >
              {[1, 2].map((number) => (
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
                ({ name, label, type, autoComplete, required }) => (
                  <div key={name} className="space-y-2">
                    <label
                      htmlFor={`register-${name}`}
                      className="block text-sm font-medium"
                    >
                      {label}
                      {!required && (
                        <span className="font-normal text-muted-foreground">
                          {" "}
                          (opsional)
                        </span>
                      )}
                    </label>
                    <Input
                      id={`register-${name}`}
                      name={name}
                      type={type}
                      autoComplete={autoComplete}
                      autoCapitalize={name === "fullname" ? "words" : "none"}
                      required={required}
                      pattern={type === "text" ? ".*\\S.*" : undefined}
                      className={controlClassName}
                    />
                  </div>
                ),
              )}
              <div className="space-y-2 sm:col-span-2">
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
                  Alamat toko{" "}
                  <span className="font-normal text-muted-foreground">
                    (opsional)
                  </span>
                </label>
                <Textarea
                  id="register-address"
                  name="storeAddress"
                  autoComplete="street-address"
                  className={fieldClassName}
                />
              </div>
              <OptionalStoreSettings onChange={() => setChecked(false)} />
              <OptionalCashierFields />
            </fieldset>
          </div>

          <div className="grid gap-3">
            <div
              role="status"
              className={cn(
                "text-sm text-muted-foreground",
                !checked && "sr-only",
              )}
            >
              {checked && "Isian valid. Pendaftaran belum tersedia."}
            </div>
            <div className="flex gap-2">
              {!isPersonalStep && (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="rounded-xl"
                  onClick={goBack}
                >
                  Kembali
                </Button>
              )}
              <Button
                type="submit"
                size="lg"
                className="flex-1 rounded-xl font-semibold"
              >
                {isPersonalStep ? "Lanjutkan" : "Daftar"}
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
      </div>
    </main>
  );
}

function OptionalStoreSettings({ onChange }: { onChange: () => void }) {
  const [enabled, setEnabled] = useState(false);
  const [useBranches, setUseBranches] = useState("");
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
          <label htmlFor="register-branches" className="block text-sm font-medium">
            Gunakan cabang
          </label>
          <SelectCombobox
            id="register-branches"
            options={branchOptions}
            value={useBranches}
            onChange={(value) => {
              setUseBranches(value);
              onChange();
            }}
            placeholder="Pilih Ya atau Tidak"
            searchable={false}
            disabled={!enabled}
            className={controlClassName}
          />
          {useBranches && <input type="hidden" name="useBranches" value={useBranches} />}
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
                onChange={onChange}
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
          <fieldset id="register-ppn-fields" hidden={!usePpn} disabled={!usePpn}>
            <label className="grid gap-2 text-sm font-medium">
              Tarif PPN (%)
              <Input name="ppnRate" type="number" min={0} max={100} step="any" required className={controlClassName} />
            </label>
          </fieldset>
        </div>
      </fieldset>
    </div>
  );
}

function OptionalCashierFields() {
  const [enabled, setEnabled] = useState(false);

  return (
    <div className="space-y-3">
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
        <Checkbox
          name="addCashier"
          value="true"
          checked={enabled}
          onChange={(event) => setEnabled(event.target.checked)}
          aria-controls="register-cashier-fields"
        />
        <span>
          Tambahkan akun kasir{" "}
          <span className="font-normal text-muted-foreground">(opsional)</span>
        </span>
      </label>
      <fieldset
        id="register-cashier-fields"
        hidden={!enabled}
        disabled={!enabled}
        className="min-w-0 space-y-3"
      >
        <legend className="sr-only">Data akun kasir</legend>
        <label className="grid gap-2 text-sm font-medium">
          <span>
            Nama lengkap kasir{" "}
            <span className="font-normal text-muted-foreground">(opsional)</span>
          </span>
          <Input name="cashier.fullname" autoCapitalize="words" className={controlClassName} />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Username kasir
          <Input
            name="cashier.username"
            autoCapitalize="none"
            spellCheck={false}
            pattern=".*\S.*"
            required
            className={controlClassName}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Password kasir
          <Input
            name="cashier.password"
            type="password"
            autoComplete="new-password"
            aria-describedby="register-cashier-password-hint"
            minLength={8}
            required
            className={controlClassName}
          />
        </label>
        <p id="register-cashier-password-hint" className="text-sm text-muted-foreground">
          Minimal 8 karakter.
        </p>
      </fieldset>
    </div>
  );
}

function RegistrationPaymentMethod({ method, label, disabled, onChange }: {
  method: keyof typeof paymentIcons;
  label: string;
  disabled: boolean;
  onChange: () => void;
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
          enabled ? "border-primary/30 dark:border-primary/25" : "border-border/80 dark:border-border/80",
        )}
        aria-pressed={enabled}
        aria-controls={hasFee ? fieldsId : undefined}
        disabled={disabled}
        onClick={() => {
          setEnabled(!enabled);
          onChange();
        }}
      >
        <Icon aria-hidden="true" />
        <span className="min-w-0 flex-1">{label}</span>
        {enabled && <Check className="text-muted-foreground" aria-hidden="true" />}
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
            changeFeeType={(value) => {
              setFeeType(value);
              onChange();
            }}
            changeFee={setFee}
            disabled={disabled || !enabled}
            namePrefix={`payments.${method}.`}
            onFeeBearerChange={onChange}
            controlClassName={controlClassName}
          />
        </fieldset>
      )}
    </div>
  );
}
