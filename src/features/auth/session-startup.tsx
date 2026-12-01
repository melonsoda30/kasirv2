import { useEffect, useState, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { LoginBrand } from "./login-brand";

export function SessionStartup({ refresh, children }: {
  refresh?: Promise<unknown>;
  children: ReactNode;
}) {
  const [refreshing, setRefreshing] = useState(!!refresh);

  useEffect(() => {
    void refresh?.then(() => setRefreshing(false));
  }, [refresh]);

  if (!refreshing) return children;

  return (
    <main id="main-content" className="page-gutter grid min-h-dvh place-items-center bg-background text-foreground">
      <div className="flex flex-col items-center gap-4">
        <LoginBrand />
        <div role="status">
          <LoaderCircle className="size-6 text-link motion-safe:animate-spin" aria-hidden="true" />
          <span className="sr-only">Memperbarui sesi</span>
        </div>
      </div>
    </main>
  );
}
