import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ListOrdered, ListTree, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { OrderProductReorderDrawer } from "@/features/orders/order-product-reorder-drawer";
import { CategorySettingsDrawer } from "./category-settings-drawer";
import { useCanManageCategories, type useProductCategories } from "./use-product-categories";

type ProductSettingsPanel = "categories" | "order";

export function ProductSettings({
  categories,
  branchId,
  branchNames,
  sortScope,
  onOrderSave,
}: {
  categories: ReturnType<typeof useProductCategories>;
  branchId?: string;
  branchNames: ReadonlyMap<string, string>;
  sortScope: string;
  onOrderSave: () => void;
}) {
  const { t } = useTranslation();
  const canManageCategories = useCanManageCategories();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsPanel, setSettingsPanel] = useState<ProductSettingsPanel | null>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);

  function openSettings(panel: ProductSettingsPanel) {
    setSettingsOpen(false);
    setSettingsPanel(panel);
  }

  function restoreSettingsFocus(event: Event) {
    event.preventDefault();
    settingsButton.current?.focus();
  }

  return (
    <>
      <Popover open={settingsOpen} onOpenChange={setSettingsOpen}>
        <PopoverTrigger asChild>
          <Button
            ref={settingsButton}
            type="button"
            variant="outline"
            size="icon"
            className="size-12 shrink-0"
            aria-label={t("products.settingsAria")}
          >
            <Settings aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          aria-label={t("products.settingsAria")}
          className="w-56 gap-1 p-1"
          onCloseAutoFocus={(event) => {
            if (settingsPanel) event.preventDefault();
          }}
        >
          {canManageCategories && (
            <Button
              type="button"
              variant="ghost"
              className="justify-start"
              onClick={() => openSettings("categories")}
            >
              <ListTree aria-hidden="true" /> {t("products.categorySettings")}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            className="justify-start"
            onClick={() => openSettings("order")}
          >
            <ListOrdered aria-hidden="true" /> {t("products.orderSettings")}
          </Button>
        </PopoverContent>
      </Popover>
      {canManageCategories && (
        <CategorySettingsDrawer
          categories={categories}
          open={settingsPanel === "categories"}
          onOpenChange={(open) => setSettingsPanel(open ? "categories" : null)}
          onCloseAutoFocus={restoreSettingsFocus}
        />
      )}
      <OrderProductReorderDrawer
        key={sortScope}
        branchId={branchId}
        branchNames={branchNames}
        open={settingsPanel === "order"}
        onOpenChange={(open) => setSettingsPanel(open ? "order" : null)}
        onCloseAutoFocus={restoreSettingsFocus}
        onSave={onOrderSave}
      />
    </>
  );
}
