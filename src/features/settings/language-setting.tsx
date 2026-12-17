import { useId, useState } from "react";
import { ChevronRight, Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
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
import {
  SUPPORTED_LANGUAGES,
  getCurrentLanguage,
  setAppLanguage,
  type AppLanguage,
} from "@/lib/i18n";
import { updateUserLanguage } from "./language-api";

const options = SUPPORTED_LANGUAGES.map(({ value, label }) => ({
  value,
  label,
}));

export function LanguageSetting({ className }: { className?: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string>();
  const [saving, setSaving] = useState(false);
  const id = useId();
  const activeLanguage = getCurrentLanguage();
  const activeLabel =
    SUPPORTED_LANGUAGES.find((item) => item.value === activeLanguage)?.label ??
    "Indonesia";
  const value = draft ?? activeLanguage;

  async function saveLanguage() {
    if (!value || saving) return;
    const nextLanguage = value as AppLanguage;
    setSaving(true);
    try {
      const message = await updateUserLanguage(nextLanguage);
      await setAppLanguage(nextLanguage);
      toast.success(message);
      setOpen(false);
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : t("settings.language.saveError"),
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
          <Languages className="size-4 shrink-0" aria-hidden="true" />
          <span className="flex-1 font-medium">{t("settings.language.title")}</span>
          <StatusBadge tone="neutral">{activeLabel}</StatusBadge>
          <ChevronRight
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        </button>
      </DrawerTrigger>
      <DrawerContent aria-describedby={undefined}>
        <DrawerHeader>
          <DrawerTitle>{t("settings.language.title")}</DrawerTitle>
        </DrawerHeader>
        <DrawerBody className="space-y-3">
          <div className="grid gap-2 text-sm">
            <label id={`${id}-label`} htmlFor={id}>
              {t("settings.language.selectLabel")}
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
        </DrawerBody>
        <DrawerFooter>
          <Button
            type="button"
            disabled={!value}
            loading={saving}
            onClick={() => void saveLanguage()}
          >
            {t("common.save")}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
