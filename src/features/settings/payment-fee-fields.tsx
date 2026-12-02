import { useId } from "react";
import { SelectCombobox } from "@/components/select-combobox";
import { Input } from "@/components/ui/input";
import { PaymentFeeBearerField } from "./payment-fee-bearer-field";
import { feeTypes } from "./payment-types";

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
  const id = useId();

  return (
    <>
      <div className="grid gap-2 text-sm">
        <label htmlFor={id}>Jenis biaya</label>
        <SelectCombobox
          id={id}
          options={feeTypes}
          value={feeType}
          onChange={changeFeeType}
          searchable={false}
          disabled={disabled}
          className={controlClassName}
        />
        <input type="hidden" name={`${namePrefix}fee_type`} value={feeType} />
      </div>
      <label className="grid gap-2 text-sm">
        Nilai biaya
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
