import { useTranslation } from "react-i18next";
import { Skeleton, SkeletonGroup, SkeletonRows } from "@/components/ui/skeleton";

export function RouteSkeleton() {
  const { t } = useTranslation();
  return (
    <main id="main-content" className="page-gutter w-full min-w-0 flex-1 py-4 sm:py-6">
      <SkeletonGroup label={t("common.loadingPage")} className="space-y-4">
        <Skeleton className="h-6 w-40 max-w-full" />
        <SkeletonRows />
      </SkeletonGroup>
    </main>
  );
}
