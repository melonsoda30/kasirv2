import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerTrigger,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerFooter,
} from "@/components/ui/drawer";
import type { ProductFilters } from "./product-filters";
import type { Branch } from "@/features/auth/auth-store";

export function ProductFilterDrawer({
  filters,
  stores,
  hideStore = false,
  onSave,
}: {
  filters: ProductFilters;
  stores: Branch[];
  hideStore?: boolean;
  onSave: (filters: ProductFilters) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(filters);
  const active = (!hideStore && filters.store !== "all") || filters.status !== "all";
  const statuses = [
    { value: "all", label: t("products.all") },
    { value: "active", label: t("products.active") },
    { value: "inactive", label: t("products.inactive") },
  ] as const;

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft({ ...filters });
        setOpen(next);
      }}
    >
      <DrawerTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          type="button"
          aria-label={active ? t("products.filterActiveAria") : t("products.filterAria")}
          className="relative"
        >
          <SlidersHorizontal aria-hidden="true" />
          {active && (
            <div className="size-2 rounded-full bg-ring absolute -top-0.5 -right-0.5" />
          )}
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{t("products.filterTitle")}</DrawerTitle>
        </DrawerHeader>
        <DrawerBody className="space-y-6">
          {!hideStore && (
            <fieldset className="min-w-0 space-y-3">
              <legend className="mb-2 text-sm font-medium">{t("products.storeLegend")}</legend>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: "all", label: t("products.all") },
                  ...stores.map(({ id, name }) => ({ value: id, label: name })),
                ].map(({ value, label }) => (
                  <Button
                    key={value}
                    type="button"
                    size="sm"
                    className="w-fit max-w-full rounded-full px-3 wrap-anywhere whitespace-normal"
                    variant={draft.store === value ? "default" : "outline"}
                    aria-pressed={draft.store === value}
                    onClick={() =>
                      setDraft((current) => ({ ...current, store: value }))
                    }
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </fieldset>
          )}
          <fieldset className="min-w-0 space-y-3">
            <legend className="mb-2 text-sm font-medium">{t("products.statusLegend")}</legend>
            <div className="flex flex-wrap gap-2">
              {statuses.map(({ value, label }) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  className="w-fit max-w-full rounded-full px-3 wrap-anywhere whitespace-normal"
                  variant={draft.status === value ? "default" : "outline"}
                  aria-pressed={draft.status === value}
                  onClick={() =>
                    setDraft((current) => ({ ...current, status: value }))
                  }
                >
                  {label}
                </Button>
              ))}
            </div>
          </fieldset>
        </DrawerBody>
        <DrawerFooter>
          <Button
            type="button"
            onClick={() => {
              onSave({ ...draft });
              setOpen(false);
            }}
          >
            {t("products.save")}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
