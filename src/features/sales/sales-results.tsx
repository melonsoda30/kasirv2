import type { ReactNode } from "react";
import { Tabs } from "@base-ui/react";
import type { PaymentMethod } from "@/features/orders/payment-methods";
import type { Product } from "@/features/products/sample-products";
import { useStoreSettings } from "@/features/settings/store-settings-query";
import { SalesEmptyState } from "./sales-empty-state";
import { SalesReportDrawer } from "./sales-report-drawer";
import { SalesSummaryCards } from "./sales-summary-cards";
import type { Sale, SalesSummary } from "./sales-summary";
import { SalesTransactionList } from "./sales-transaction-list";

export function SalesResults({
  userScoped,
  adminBranchId,
  sales,
  summary,
  products,
  paymentMethods,
  pagination,
  empty,
  hasQuery,
  onReset,
}: {
  userScoped: boolean;
  adminBranchId?: string;
  sales: readonly Sale[];
  summary?: SalesSummary;
  products: readonly Product[];
  paymentMethods?: readonly PaymentMethod[];
  pagination: ReactNode;
  empty: boolean;
  hasQuery: boolean;
  onReset: () => void;
}) {
  const { query } = useStoreSettings();
  const hppEnabled = query.data?.hpp_enabled ?? summary?.hpp !== undefined;
  const summaryCards = (
    <SalesSummaryCards
      key={String(hppEnabled)}
      sales={sales}
      summary={summary}
      hideCancelled={!userScoped}
      hppEnabled={hppEnabled}
    />
  );
  const transactions = (
    <>
      <SalesTransactionList
        key={adminBranchId}
        sales={sales}
        catalogProducts={products}
        paymentMethods={paymentMethods}
        headerAction={!userScoped ? <SalesReportDrawer /> : undefined}
      />
      {pagination}
      {empty && (
        <SalesEmptyState
          userScoped={userScoped}
          hasQuery={hasQuery}
          onReset={onReset}
        />
      )}
    </>
  );

  if (userScoped) {
    return (
      <>
        <Tabs.Panel value="summary" className="flow-panel">
          {summaryCards}
        </Tabs.Panel>
        <Tabs.Panel value="transactions" className="flow-panel">
          {transactions}
        </Tabs.Panel>
      </>
    );
  }

  return (
    <>
      {summaryCards}
      {transactions}
    </>
  );
}
