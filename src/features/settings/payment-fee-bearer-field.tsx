import { useId, useState } from "react";
import { SelectCombobox } from "@/components/select-combobox";
import type { PaymentFeeBearer } from "./store-settings-query";

const feeBearerOptions = [
  { value: "store", label: "Store" },
  { value: "customer", label: "Customer" },
];

export function PaymentFeeBearerField({ initialValue, disabled, name = "fee_bearer", onChange, controlClassName }: {
  initialValue?: PaymentFeeBearer | null;
  disabled?: boolean;
  name?: string;
  onChange?: () => void;
  controlClassName?: string;
}) {
  const id = useId();
  const [value, setValue] = useState<string>(initialValue ?? "customer");

  return (
    <div className="grid gap-2 text-sm">
      <label id={`${id}-label`} htmlFor={id}>
        Penanggung biaya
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
