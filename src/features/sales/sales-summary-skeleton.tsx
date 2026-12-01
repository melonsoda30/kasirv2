import { Skeleton } from "@/components/ui/skeleton";

export function SalesSummarySkeleton() {
  return (
    <div
      aria-hidden="true"
      className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
    >
      <div className="bento-surface flex flex-col justify-between gap-3 p-4 sm:p-5">
        <div className="flex min-h-9 items-center justify-between gap-2">
          <Skeleton className="h-4 w-24 max-w-[40%]" />
          <Skeleton className="h-4 w-36 max-w-[55%]" />
        </div>
        <Skeleton className="h-8 w-2/3" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[0, 1].map((index) => (
          <div
            key={index}
            className="bento-surface flex flex-col justify-between gap-3 p-4 sm:p-5"
          >
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-8 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}
