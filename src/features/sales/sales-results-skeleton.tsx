import { Tabs } from "@base-ui/react";
import { SkeletonGroup, SkeletonRows } from "@/components/ui/skeleton";
import { SalesSummarySkeleton } from "./sales-summary-skeleton";

export function SalesResultsSkeleton({ userScoped }: { userScoped: boolean }) {
  return (
    <SkeletonGroup label="Memuat penjualan" className="space-y-4">
      {userScoped ? (
        <>
          <Tabs.Panel value="summary">
            <SalesSummarySkeleton />
          </Tabs.Panel>
          <Tabs.Panel value="transactions">
            <SkeletonRows rows={4} />
          </Tabs.Panel>
        </>
      ) : (
        <>
          <SalesSummarySkeleton />
          <SkeletonRows rows={4} />
        </>
      )}
    </SkeletonGroup>
  );
}
