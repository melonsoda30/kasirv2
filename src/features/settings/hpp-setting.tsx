import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Calculator, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { SelectCombobox } from "@/components/select-combobox";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { useEditableStoreSettings } from "./use-editable-store-settings";

export function HppSetting({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { settings, save, isPending, error, refetch, isFetching } =
    useEditableStoreSettings(true);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string>();
  const [saving, setSaving] = useState(false);
  const id = useId();
  const active = settings?.hpp_enabled ?? false;
  const status = active ? t("common.active") : t("common.inactive");
  const value = draft ?? (active ? "active" : "inactive");
  const options = [
    { value: "active", label: t("common.active") },
    { value: "inactive", label: t("common.inactive") },
  ];

  async function saveStatus() {
    if (!settings || !value || saving) return;
    setSaving(true);
    try {
      await save(() => ({ hpp_enabled: value === "active" }));
      setOpen(false);
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : t("settings.hpp.saveError"),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (saving) return;
        if (next) setDraft(undefined);
        setOpen(next);
      }}
    >
      <DrawerTrigger asChild>
        <button type="button" className={cn(className, "text-left")}>
          <Calculator className="size-4 shrink-0" aria-hidden="true" />
          <span className="flex-1 font-medium">{t("settings.hpp.title")}</span>
          {settings ? (
            <StatusBadge tone={active ? "ready" : "neutral"}>
              {status}
            </StatusBadge>
          ) : (
            <span className="text-muted-foreground">–</span>
          )}
          <ChevronRight
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        </button>
      </DrawerTrigger>
      <DrawerContent aria-describedby={undefined}>
        <DrawerHeader>
          <DrawerTitle>{t("settings.hpp.title")}</DrawerTitle>
        </DrawerHeader>
        <DrawerBody className="space-y-3">
          {isPending && (
            <p role="status" className="text-sm text-muted-foreground">
              {t("settings.hpp.loading")}
            </p>
          )}
          {error && (
            <div className="space-y-2">
              <p role="alert" className="text-sm text-destructive">
                {error.message}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={isFetching}
                onClick={() => void refetch()}
              >
                {t("common.retry")}
              </Button>
            </div>
          )}
          {settings && (
            <div className="grid gap-2 text-sm">
              <label id={`${id}-label`} htmlFor={id}>
                {t("settings.hpp.statusLabel")}
              </label>
              <SelectCombobox
                id={id}
                aria-labelledby={`${id}-label`}
                options={options}
                value={value}
                onChange={setDraft}
                searchable={false}
                disabled={saving}
              />
            </div>
          )}
        </DrawerBody>
        <DrawerFooter>
          <Button
            type="button"
            disabled={!settings || !value}
            loading={saving}
            onClick={() => void saveStatus()}
          >
            {t("common.save")}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
