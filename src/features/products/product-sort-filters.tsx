import type { ReactNode } from "react";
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
  const statusLabel = filters.status === "active" ? "Aktif" : "Nonaktif";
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
          options={productSortOptions}
          sort={sort}
          defaultSort={defaultProductSort}
          onSave={onSortChange}
        />
      </div>
      {filterChips.length > 0 && (
        <div
          role="group"
          aria-label="Filter aktif"
          className="page-gutter flex h-11 items-start gap-2 overflow-x-auto overflow-y-hidden [scrollbar-width:thin]"
        >
          {filterChips.map(({ key, label }) => (
            <Button
              key={key}
              type="button"
              variant="secondary"
              size="sm"
              className="rounded-full"
              aria-label={`Hapus filter ${key} ${label}`}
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
