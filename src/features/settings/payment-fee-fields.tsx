import { useId } from "react";
import { useTranslation } from "react-i18next";
import { SelectCombobox } from "@/components/select-combobox";
import { Input } from "@/components/ui/input";
import { PaymentFeeBearerField } from "./payment-fee-bearer-field";

export function PaymentFeeFields({ feeType, fee, changeFeeType, changeFee, disabled, namePrefix = "", onFeeBearerChange, controlClassName }: {
  feeType: string;
  fee: string;
  changeFeeType: (value: string) => void;
  changeFee: (value: string) => void;
  disabled?: boolean;
  namePrefix?: string;
  onFeeBearerChange?: () => void;
  controlClassName?: string;
}) {
  const { t } = useTranslation();
  const id = useId();
  const localizedFeeTypes = [
    { value: "percent", label: t("settings.payment.feeTypePercent") },
    { value: "fixed", label: t("settings.payment.feeTypeFixed") },
  ];

  return (
    <>
      <div className="grid gap-2 text-sm">
        <label htmlFor={id}>{t("settings.payment.feeTypeLabel")}</label>
        <SelectCombobox
          id={id}
          options={localizedFeeTypes}
          value={feeType}
          onChange={changeFeeType}
          searchable={false}
          disabled={disabled}
          className={controlClassName}
        />
        <input type="hidden" name={`${namePrefix}fee_type`} value={feeType} />
      </div>
      <label className="grid gap-2 text-sm">
        {t("settings.payment.feeValueLabel")}
        <Input
          name={`${namePrefix}fee`}
          type="number"
          min={0}
          step="any"
          value={fee}
          onChange={(event) => changeFee(event.target.value)}
          required
          className={controlClassName}
        />
      </label>
      <PaymentFeeBearerField
        name={`${namePrefix}fee_bearer`}
        disabled={disabled}
        onChange={onFeeBearerChange}
        controlClassName={controlClassName}
      />
    </>
  );
}
