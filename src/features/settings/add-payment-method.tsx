import { useId, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { ImageInput, type UploadStatus } from "@/components/image-input";
import { SelectCombobox } from "@/components/select-combobox";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { PaymentFeeFields } from "./payment-fee-fields";
import { feeTypes, paymentTypes } from "./payment-types";
import type { SaveStoreSettings } from "./store-settings-page";
import { isPaymentFeeBearer, type StoreSettings } from "./store-settings-query";

export function AddPaymentMethod({ payment, update }: {
  payment: StoreSettings["payment"];
  update: SaveStoreSettings;
}) {
  const { t } = useTranslation();
  const id = useId();
  const localizedPaymentTypes = paymentTypes.map((item) => ({
    value: item.value,
    label: t(`settings.payment.types.${item.value}`),
  }));
  const [open, setOpen] = useState(false);
  const draftCodes = useRef({ suffix: "", cash: "cash" });
  const [name, setName] = useState("");
  const [type, setType] = useState("");
  const [feeType, setFeeType] = useState("percent");
  const [fee, setFee] = useState("");
  const [image, setImage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [upload, setUpload] = useState<UploadStatus>({ busy: false, error: "" });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const title = name.trim();
  const hasFee = type !== "" && type !== "cash";

  function changeOpen(next: boolean) {
    if (pending) return;
    if (next) {
      const suffix = Array.from(crypto.getRandomValues(new Uint32Array(2)), (value) => value.toString(36)).join("_");
      const hasCash = payment.some(({ code }) => code.toLowerCase() === "cash");
      draftCodes.current = { suffix, cash: hasCash ? `cash_${suffix}` : "cash" };
      setName("");
      setType("");
      setFeeType("percent");
      setFee("");
      setImage("");
      setFile(null);
      setUpload({ busy: false, error: "" });
      setError("");
    }
    setOpen(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || (type === "qris" && (upload.busy || upload.error))) return;
    if (!title || !paymentTypes.some(({ value }) => value === type)) {
      setError(t("settings.payment.add.requiredNameAndType"));
      return;
    }
    const amount = Number(fee);
    if (hasFee && (!fee.trim() || !Number.isFinite(amount) || amount < 0 || !feeTypes.some(({ value }) => value === feeType))) {
      setError(t("settings.payment.add.invalidFee"));
      return;
    }
    const feeBearer = new FormData(event.currentTarget).get("fee_bearer");
    if (hasFee && !isPaymentFeeBearer(feeBearer)) {
      setError(t("settings.payment.selectFeeBearerError"));
      return;
    }

    const { cash, suffix } = draftCodes.current;
    const code = type === "cash" ? cash : `${type}_${suffix}`;
    const qrisUpload = type === "qris" && file ? { file, paymentCode: code } : undefined;
    setError("");
    setPending(true);
    try {
      await update((current) => {
        if (current.payment.some((entry) => entry.code.toLowerCase() === code)) {
          throw new Error(t("settings.payment.add.duplicateCodeError"));
        }
        const normalizedTitle = title.toLowerCase().replace(/\s+/g, "_");
        if (hasFee && current.payment.some((entry) => entry.type === type &&
          entry.title.trim().toLowerCase().replace(/\s+/g, "_") === normalizedTitle)) {
          throw new Error(t("settings.payment.add.duplicateNameError"));
        }
        return {
          payment: [...current.payment, {
            code,
            title,
            type,
            fee: hasFee ? amount : 0,
            fee_type: hasFee && feeType === "percent" ? "percent" : "flat",
            fee_active: hasFee,
            fee_bearer: hasFee && isPaymentFeeBearer(feeBearer) ? feeBearer : "store",
            image: "",
            is_active: true,
          }],
        };
      }, qrisUpload);
      toast.success(t("settings.payment.add.success"));
      setOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("settings.payment.add.error"));
    } finally {
      setPending(false);
    }
  }

  return (
    <Drawer open={open} dismissible={!pending} onOpenChange={changeOpen}>
      <DrawerTrigger asChild>
        <Button type="button" size="icon" className="size-9" aria-label={t("settings.payment.add.title")} title={t("settings.payment.add.title")}>
          <Plus aria-hidden="true" />
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{t("settings.payment.add.title")}</DrawerTitle>
          <DrawerDescription>{t("settings.payment.add.description")}</DrawerDescription>
        </DrawerHeader>
        {open && (
          <form id={id} onSubmit={submit} className="modal-body space-y-4">
            <fieldset disabled={pending} className="min-w-0 space-y-4">
              <label className="grid gap-2 text-sm">
                {t("settings.payment.methodNameLabel")}
                <Input name="title" value={name} onChange={(event) => setName(event.target.value)} required />
              </label>
              <div className="grid gap-2 text-sm">
                <label htmlFor={`${id}-type`}>{t("settings.payment.methodTypeLabel")}</label>
                <SelectCombobox id={`${id}-type`} options={localizedPaymentTypes} value={type} onChange={setType}
                  placeholder={t("settings.payment.methodTypePlaceholder")} searchable={false} disabled={pending} />
              </div>
              {hasFee && (
                <PaymentFeeFields feeType={feeType} fee={fee} changeFeeType={setFeeType} changeFee={setFee} disabled={pending} />
              )}
              {type === "qris" && (
                <ImageInput id={`${id}-qris`} label={t("settings.payment.qrisImageLabel")} value={image}
                  onChange={setImage} onFileChange={setFile} onStatusChange={setUpload} />
              )}
            </fieldset>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </form>
        )}
        <DrawerFooter actions>
          <Button type="button" variant="outline" disabled={pending} onClick={() => changeOpen(false)}>{t("common.cancel")}</Button>
          <Button type="submit" form={id} loading={pending} disabled={type === "qris" && (upload.busy || !!upload.error)}>{t("common.save")}</Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
