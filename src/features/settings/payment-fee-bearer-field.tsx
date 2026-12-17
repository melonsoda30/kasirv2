import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { SelectCombobox } from "@/components/select-combobox";
import type { PaymentFeeBearer } from "./store-settings-query";

export function PaymentFeeBearerField({ initialValue, disabled, name = "fee_bearer", onChange, controlClassName }: {
  initialValue?: PaymentFeeBearer | null;
  disabled?: boolean;
  name?: string;
  onChange?: () => void;
  controlClassName?: string;
}) {
  const { t } = useTranslation();
  const id = useId();
  const [value, setValue] = useState<string>(initialValue ?? "customer");
  const feeBearerOptions = [
    { value: "store", label: t("settings.payment.feeBearerStore") },
    { value: "customer", label: t("settings.payment.feeBearerCustomer") },
  ];

  return (
    <div className="grid gap-2 text-sm">
      <label id={`${id}-label`} htmlFor={id}>
        {t("settings.payment.feeBearerLabel")}
      </label>
      <SelectCombobox
        id={id}
        aria-labelledby={`${id}-label`}
        options={feeBearerOptions}
        value={value}
        onChange={(next) => {
          setValue(next);
          onChange?.();
        }}
        searchable={false}
        disabled={disabled}
        className={controlClassName}
      />
      <input type="hidden" name={name} value={value} />
    </div>
  );
}
