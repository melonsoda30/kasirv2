import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { dashboardMetrics } from "./dashboard-metrics";

export function DashboardSkeleton({ showKpis }: { showKpis: boolean }) {
  return (
    <SkeletonGroup label="Memuat dashboard" className="grid gap-4">
      {showKpis && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {dashboardMetrics.map(({ key }) => (
            <div key={key} className="bento-surface space-y-3 p-4">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-7 w-full" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      )}
      <Skeleton className="h-60 w-full rounded-2xl" />
    </SkeletonGroup>
  );
}
