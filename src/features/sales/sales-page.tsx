import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useProductStore } from "@/features/products/product-store";
import { useProductCatalog } from "@/features/products/use-product-catalog";
import {
  getAccountBranches,
  getAdminBranch,
  getCashierBranch,
  isAdminAccount,
  useAuthStore,
  usesCashierMode,
} from "@/features/auth/auth-store";
import { usePaymentMethods } from "@/features/orders/payment-methods";
import { useUsers, userDisplayName } from "@/features/users/users-api";
import { defaultSalesFilters, salesFilterChips, type SalesFilters } from "./sales-filters";
import {
  fetchTransactions,
  flattenTransactionPages,
  isInvalidTransactionCursor,
  transactionListParams,
} from "./sales-api";
import { SalesHeader } from "./sales-header";
import { SalesLoadError } from "./sales-load-error";
import { SalesResults } from "./sales-results";
import { SalesResultsSkeleton } from "./sales-results-skeleton";
import { SalesTabs } from "./sales-tabs";
import { SalesToolbar } from "./sales-toolbar";
import { TransactionPagination } from "./transaction-pagination";

export function SalesPage({
  userScope,
  userCard,
}: {
  userScope?: { id: string; branchId: string };
  userCard?: ReactNode;
} = {}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const account = useAuthStore((state) => state.session?.account);
  const isAdmin = isAdminAccount(account);
  const cashierMode = useAuthStore((state) => usesCashierMode(state.session));
  const cashierBranchId = useAuthStore(
    (state) => getCashierBranch(state.session)?.id,
  );
  const adminBranchId = useAuthStore(
    (state) => getAdminBranch(state.session)?.id,
  );
  const branchId = cashierBranchId ?? account?.store?.branch_id;
  const isCashierTransactions = !userScope && cashierMode;
  const hideStore =
    !!adminBranchId || !!userScope || !isAdmin || isCashierTransactions;
  const users = useUsers(isAdmin && !userScope);
  const paymentMethods = usePaymentMethods(!!account, undefined, "all");
  const paymentOptions = (paymentMethods.data?.payments ?? []).map(
    ({ code, title }) => ({ value: code, label: title }),
  );
  const userScoped = !!userScope;
  const title = isCashierTransactions
    ? t("sales.transactionsTitle")
    : t("sales.title");
  const searchLabel = isCashierTransactions
    ? t("sales.searchTransactions")
    : t("sales.searchSales");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(() => ({
    ...defaultSalesFilters,
    store: account?.store?.branch_id || "all",
  }));
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);
  const adminBranch = userScope
    ? userScope.branchId || branchId || "all"
    : filters.store;
  const accountBranch = branchId ?? (isAdmin ? "all" : "");
  const visibleBranch =
    adminBranchId ??
    (isAdmin && !isCashierTransactions ? adminBranch : accountBranch);
  const transactionFilters = {
    branchId: isAdmin ? visibleBranch : undefined,
    cashier: userScope?.id ?? filters.cashier,
    dateRange: filters.dateRange,
    paymentMethod: filters.paymentMethod,
    status: userScope ? undefined : filters.status,
  };
  const transactionQueryKey = [
    "transactions",
    account?.account_username,
    "infinite",
    transactionListParams(transactionFilters, debouncedSearch),
  ] as const;
  const transactions = useInfiniteQuery({
    queryKey: transactionQueryKey,
    queryFn: ({ signal, pageParam }) =>
      fetchTransactions(transactionFilters, debouncedSearch, signal, pageParam),
    initialPageParam: "",
    getNextPageParam: ({ nextCursor }, _, __, pageParams) =>
      nextCursor && !pageParams.includes(nextCursor) ? nextCursor : undefined,
    gcTime: 0,
    retry: (failureCount, error) =>
      failureCount < 1 && !isInvalidTransactionCursor(error),
    enabled: !!account && (isAdmin || !!branchId),
    meta: { toast: false },
  });
  const { fetchNextPage } = transactions;
  const loadMore = useCallback(() => {
    void fetchNextPage({ cancelRefetch: false });
  }, [fetchNextPage]);
  const cachedProducts = useProductStore((state) => state.products);
  const catalog = useProductCatalog(adminBranchId, !!adminBranchId);
  const products = adminBranchId ? (catalog.data ?? []) : cachedProducts;
  const pages = transactions.data?.pages;
  const sales = useMemo(() => flattenTransactionPages(pages ?? []), [pages]);
  const requestedBranch = transactionFilters.branchId;
  const allowUnknownBranch =
    (!!requestedBranch && requestedBranch === visibleBranch) ||
    !!userScope ||
    (!cashierBranchId && !account?.store?.all_branches);
  const branches = getAccountBranches(account?.store);
  const branchName = branches
    .find(({ id }) => id === visibleBranch)
    ?.name.trim()
    .toLowerCase();
  const uniqueBranchName =
    branchName &&
    branches.filter(({ name }) => name.trim().toLowerCase() === branchName)
      .length === 1;
  const visibleSales =
    visibleBranch && visibleBranch !== "all"
      ? sales.filter((sale) => {
          if (sale.branchId) return sale.branchId === visibleBranch;
          return (
            allowUnknownBranch ||
            (uniqueBranchName &&
              sale.store?.trim().toLowerCase() === branchName)
          );
        })
      : sales;
  const availableStores = branches.map(({ id, name }) => ({
    value: id,
    label: name,
  }));
  const cashiers = (users.data ?? [])
    .filter((user) => user.is_cashier)
    .map((user) => ({ value: user.user_id, label: userDisplayName(user) }));
  if (
    account?.account_id &&
    cashierMode &&
    !cashiers.some(({ value }) => value === account.account_id)
  ) {
    cashiers.push({
      value: account.account_id,
      label: account.account_fullname || account.account_username,
    });
  }
  const chips = salesFilterChips(
    filters,
    products,
    availableStores,
    cashiers,
    paymentOptions,
  ).filter((chip) => !hideStore || chip.key !== "store");
  const hasChips = chips.length > 0;
  const hasQuery = search.trim() !== "" || hasChips;
  const missingBranch = !!account && !isAdmin && !branchId;
  const summary =
    !missingBranch && sales.length === visibleSales.length
      ? pages?.[0]?.summary
      : undefined;
  const showTransactions = !missingBranch && !!transactions.data;
  const emptyTransactions = !visibleSales.length && !transactions.hasNextPage;
  const invalidCursor =
    transactions.isFetchNextPageError &&
    isInvalidTransactionCursor(transactions.error);
  const pagination = transactions.hasNextPage && (
    <TransactionPagination
      fetching={transactions.isFetching}
      loading={transactions.isFetchingNextPage}
      failed={transactions.isFetchNextPageError}
      loadMore={loadMore}
      restart={
        invalidCursor
          ? () =>
              void queryClient.resetQueries({
                queryKey: transactionQueryKey,
                exact: true,
              })
          : undefined
      }
    />
  );

  function removeFilter(key: keyof SalesFilters) {
    setFilters((current) => ({
      ...current,
      [key]: key === "dateRange" ? undefined : "all",
    }));
  }

  function resetSearch() {
    setSearch("");
    setFilters({ ...defaultSalesFilters });
  }

  return (
    <>
      <SalesHeader
        title={title}
        userScoped={userScoped}
        showBranchSwitcher={!!adminBranchId}
        showCashSession={isCashierTransactions && !isAdmin}
      >
        <SalesToolbar
          searchLabel={searchLabel}
          search={search}
          onSearchChange={setSearch}
          filterDrawer={{
            filters,
            stores: availableStores,
            hideCashier: userScoped,
            hideStore,
            hideStatus: userScoped,
            cashiers,
            cashiersLoading: users.isLoading && !cashiers.length,
            paymentOptions,
            paymentMethods,
            onSave: setFilters,
          }}
          chips={chips}
          onRemoveFilter={removeFilter}
        />
      </SalesHeader>
      <main
        id="main-content"
        className={cn(
          "page-gutter min-w-0 flex-1 pb-6",
          userScoped &&
            hasChips &&
            "pt-[calc(177px+env(safe-area-inset-top)+1rem)]",
          userScoped &&
            !hasChips &&
            "pt-[calc(121px+env(safe-area-inset-top)+1rem)]",
          !userScoped && "pt-4",
        )}
      >
        {userCard}
        <SalesTabs userScoped={userScoped}>
          {missingBranch && (
            <p
              role="status"
              className="py-12 text-center text-sm text-muted-foreground"
            >
              Cabang akun belum tersedia.
            </p>
          )}
          {!missingBranch && transactions.isPending && (
            <SalesResultsSkeleton userScoped={userScoped} />
          )}
          {!missingBranch && transactions.isLoadingError && (
            <SalesLoadError
              loading={transactions.isFetching}
              onRetry={() => void transactions.refetch()}
            />
          )}
          {showTransactions && (
            <SalesResults
              userScoped={userScoped}
              adminBranchId={adminBranchId}
              sales={visibleSales}
              summary={summary}
              products={products}
              paymentMethods={paymentMethods.data?.payments}
              pagination={pagination}
              empty={emptyTransactions}
              hasQuery={hasQuery}
              onReset={resetSearch}
            />
          )}
        </SalesTabs>
      </main>
    </>
  );
}
