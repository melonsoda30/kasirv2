import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CatalogSkeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { getAccountBranches, getAdminBranch, useAuthStore } from "@/features/auth/auth-store";
import { AdminBranchSwitcher } from "@/features/auth/admin-branch-drawer";
import { useProductCatalog } from './use-product-catalog';
import { useProductStore } from "./product-store";
import { ProductCard } from "./product-card";
import { ProductSettings } from "./product-settings";
import { ProductSortFilters } from "./product-sort-filters";
import { defaultProductSort, type ProductSort } from "./product-sort";
import { useProductCategories } from "./use-product-categories";
import {
  defaultProductFilters,
  matchesProductFilters,
} from "./product-filters";

export function ProductsPage() {
  const { t } = useTranslation();
  const branchId = useAuthStore((state) => getAdminBranch(state.session)?.id);
  const defaultCatalog = useProductCatalog(branchId);
  const account = useAuthStore((state) => state.session?.account);
  const store = account?.store;
  const sortScope = JSON.stringify([account?.account_id, store?.id ?? account?.event_id, branchId]);
  const items = defaultCatalog.data ?? [];
  const updateProduct = useProductStore((state) => state.updateProduct);
  const categories = useProductCategories();
  const availableCategories = new Map(categories.data?.map((item) => [
    item.category_slug, item.category_name,
  ]));
  for (const item of items) {
    if (!availableCategories.has(item.category)) {
      availableCategories.set(item.category, item.category);
    }
  }
  const [search, setSearch] = useState("");
  const [selectedCategory, setCategory] = useState<string | null>(null);
  const category = selectedCategory !== null && availableCategories.has(selectedCategory)
    ? selectedCategory
    : null;
  const [filters, setFilters] = useState(defaultProductFilters);
  const [selectedSort, setSelectedSort] = useState<{ scope: string; value: ProductSort }>();
  const sort = selectedSort?.scope === sortScope ? selectedSort.value : defaultProductSort;
  const sortedCatalog = useProductCatalog(branchId, sort !== defaultProductSort, sort);
  const catalog = sort === defaultProductSort ? defaultCatalog : sortedCatalog;
  const availableStores = getAccountBranches(store);
  const branchNames = new Map(availableStores.map(({ id, name }) => [id, name]));
  const products = (catalog.data ?? []).filter(
    (product) =>
      matchesProductFilters(product, { ...filters, store: branchId ?? filters.store }) &&
      (category === null || product.category === category) &&
      product.title
        .toLocaleLowerCase("id-ID")
        .includes(search.trim().toLocaleLowerCase("id-ID")),
  );

  function setSort(value: ProductSort) {
    setSelectedSort({ scope: sortScope, value });
  }

  return (
    <>
      <header className="products-toolbar sticky top-0 z-20 w-full border-b bg-background pt-[env(safe-area-inset-top)]">
        <div className="page-gutter flex h-12 items-center justify-between gap-2">
          <h1 className="min-w-0 text-lg font-semibold tracking-tight">{t("products.title")}</h1>
          <div className="min-w-0 max-w-[45%] empty:hidden"><AdminBranchSwitcher /></div>
        </div>
        <div className="page-gutter flex h-12 gap-2">
          <div className="min-w-0 flex-1">
            <Input
              type="search"
              aria-label={t("products.searchAria")}
              placeholder={t("products.searchPlaceholder")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <ProductSettings
            categories={categories}
            branchId={branchId}
            branchNames={branchNames}
            sortScope={sortScope}
            onOrderSave={() => setSort(defaultProductSort)}
          />
          <Button asChild size="icon" className="size-12">
            <Link to="/produk/tambah" aria-label={t("products.addTitle")}>
              <Plus size={18} aria-hidden="true" />
            </Link>
          </Button>
        </div>
        <ProductSortFilters
          filters={filters}
          stores={availableStores}
          branchNames={branchNames}
          hideStore={!!branchId}
          sort={sort}
          onFiltersChange={setFilters}
          onSortChange={setSort}
        >
          <div role="group" aria-label={t("products.categoriesAria")} className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
            <Button
              type="button"
              size="sm"
              className="w-fit rounded-full px-3"
              aria-pressed={category === null}
              onClick={() => setCategory(null)}
              variant={category === null ? "default" : "outline"}
            >
              {t("products.all")} {category === null && `(${products.length})`}
            </Button>
            {[...availableCategories].map(([slug, name]) => (
              <Button
                key={slug}
                type="button"
                size="sm"
                className="w-fit rounded-full px-3"
                aria-pressed={category === slug}
                onClick={() => setCategory(slug)}
                variant={category === slug ? "default" : "outline"}
              >
                {name} {category === slug && `(${products.length})`}
              </Button>
            ))}
          </div>
        </ProductSortFilters>
      </header>
      <main
        id="main-content"
        className="page-gutter min-w-0 flex-1 py-4 sm:py-6"
      >
        {catalog.isPending && <CatalogSkeleton />}
        {!catalog.isPending && catalog.isError && (
          <div role="alert" className="space-y-3 py-16 text-center">
            <p className="text-sm">{t("products.loadError")}</p>
            <Button type="button" variant="outline" onClick={() => void catalog.refetch()} loading={catalog.isFetching}>{t("products.retry")}</Button>
          </div>
        )}
        {catalog.isSuccess && products.length > 0 && (
          <ul className="bento-catalog">
            {products.map((product) => (
              <li key={JSON.stringify([product.id, product.branchId])} className="bento-surface">
                <ProductCard
                  product={product}
                  branchName={
                    branchId === "all"
                      ? product.branchName || branchNames.get(product.branchId ?? "") || product.branchId
                      : undefined
                  }
                  onUpdate={updateProduct}
                />
              </li>
            ))}
          </ul>
        )}
        {!catalog.isPending && !catalog.isError && !products.length && (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <Search size={32} className="text-zinc-300" aria-hidden="true" />
            <div>
              <h2 className="font-medium">{t("products.emptyTitle")}</h2>
              <p className="text-sm text-zinc-500">
                {t("products.emptyDescription")}
              </p>
            </div>
            <Button
              variant="outline"
              type="button"
              onClick={() => {
                setSearch("");
                setCategory(null);
                setFilters(defaultProductFilters);
              }}
            >
              <X size={16} aria-hidden="true" /> {t("products.resetSearch")}
            </Button>
          </div>
        )}
      </main>
    </>
  );
}
