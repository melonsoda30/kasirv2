import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Branch } from "@/features/auth/auth-store";
import { ProductFilterDrawer } from "./product-filter-drawer";
import type { ProductFilters } from "./product-filters";
import { ProductSortDrawer } from "./product-sort-drawer";
import { defaultProductSort, productSortOptions, type ProductSort } from "./product-sort";

export function ProductSortFilters({
  children,
  filters,
  stores,
  branchNames,
  hideStore,
  sort,
  onFiltersChange,
  onSortChange,
}: {
  children: ReactNode;
  filters: ProductFilters;
  stores: Branch[];
  branchNames: ReadonlyMap<string, string>;
  hideStore: boolean;
  sort: ProductSort;
  onFiltersChange: (filters: ProductFilters) => void;
  onSortChange: (sort: ProductSort) => void;
}) {
  const { t } = useTranslation();
  const statusLabel = filters.status === "active" ? t("products.active") : t("products.inactive");
  const sortOptions = productSortOptions.map(({ value }) => ({
    value,
    label: t(`products.sort.${value}`),
  }));
  const filterChips = [
    ...(!hideStore && filters.store !== "all"
      ? [{
          key: "store" as const,
          label: branchNames.get(filters.store) ?? filters.store,
        }]
      : []),
    ...(filters.status !== "all"
      ? [
          {
            key: "status" as const,
            label: statusLabel,
          },
        ]
      : []),
  ];

  return (
    <>
      <div className="page-gutter flex h-14 items-center gap-2">
        {children}
        <ProductFilterDrawer
          filters={filters}
          stores={stores}
          hideStore={hideStore}
          onSave={onFiltersChange}
        />
        <ProductSortDrawer
          options={sortOptions}
          sort={sort}
          defaultSort={defaultProductSort}
          onSave={onSortChange}
        />
      </div>
      {filterChips.length > 0 && (
        <div
          role="group"
          aria-label={t("products.activeFiltersAria")}
          className="page-gutter flex h-11 items-start gap-2 overflow-x-auto overflow-y-hidden [scrollbar-width:thin]"
        >
          {filterChips.map(({ key, label }) => (
            <Button
              key={key}
              type="button"
              variant="secondary"
              size="sm"
              className="rounded-full"
              aria-label={t("products.removeFilterAria", { key, label })}
              onClick={() => onFiltersChange({ ...filters, [key]: "all" })}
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
