import type { ReactNode } from "react";

export function DashboardSection({
  title,
  detail,
  children,
}: {
  title: string;
  detail?: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="bento-surface space-y-3 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-sm font-semibold">{title}</h2>
        {detail && (
          <p className="text-xs text-muted-foreground tabular-nums">{detail}</p>
        )}
      </div>
      {children}
    </section>
  );
}
