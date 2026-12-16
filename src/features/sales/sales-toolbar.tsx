import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SalesFilterDrawer } from "./sales-filter-drawer";
import type { SalesFilters, salesFilterChips } from "./sales-filters";

export function SalesToolbar({
  searchLabel,
  search,
  onSearchChange,
  filterDrawer,
  chips,
  onRemoveFilter,
}: {
  searchLabel: string;
  search: string;
  onSearchChange: (search: string) => void;
  filterDrawer: ComponentProps<typeof SalesFilterDrawer>;
  chips: ReturnType<typeof salesFilterChips>;
  onRemoveFilter: (key: keyof SalesFilters) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <div className="page-gutter flex h-12 gap-2">
        <Input
          type="search"
          aria-label={searchLabel}
          placeholder={`${searchLabel}...`}
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
        <SalesFilterDrawer {...filterDrawer} />
      </div>
      {chips.length > 0 && (
        <div
          role="group"
          aria-label={t("sales.activeFiltersAria")}
          className="page-gutter mt-3 flex h-11 items-start gap-2 overflow-x-auto overflow-y-hidden [scrollbar-width:thin]"
        >
          {chips.map(({ key, label }) => (
            <Button
              key={key}
              type="button"
              variant="secondary"
              size="sm"
              className="rounded-full"
              aria-label={t("sales.removeFilterAria", { label })}
              onClick={() => onRemoveFilter(key)}
            >
              {label}
              <X aria-hidden="true" />
            </Button>
          ))}
        </div>
      )}
    </>
  );
}
