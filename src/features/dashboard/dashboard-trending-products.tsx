import { Package } from "lucide-react";
import { formatCurrency, formatNominal } from "@/lib/currency";
import type { DashboardSummaryData } from "./dashboard-api";
import { DashboardThumbnail } from "./dashboard-thumbnail";

export function TrendingProducts({ products, branchNames }: {
  products: NonNullable<DashboardSummaryData["top_product"]>["data"];
  branchNames?: ReadonlyMap<string, string>;
}) {
  if (!products.length) return <p className="text-sm text-muted-foreground">Belum ada produk terjual pada periode yang dipilih.</p>;

  return (
    <ol className="divide-y" aria-label="Peringkat produk terlaris">
      {products.map(({ product_id: id, product_name: name, product_img: photo, branch_id, branch_name, qty, revenue }, rank) => {
        const branchName = branchNames && (branch_name || branchNames.get(branch_id ?? ""));
        return (
          <li key={id || name} className="flex min-h-14 items-center gap-3 py-2 text-sm">
            <span className="w-5 shrink-0 text-center text-xs tabular-nums text-muted-foreground">{rank + 1}</span>
            <DashboardThumbnail path={photo} icon={Package} />
            <span className="min-w-0 flex-1 space-y-0.5 wrap-anywhere">
              <span className="block font-medium">{name}</span>
              {branchName && <span className="block text-xs text-muted-foreground">{branchName}</span>}
            </span>
            <span className="max-w-[45%] space-y-0.5 text-right tabular-nums">
              <span className="block wrap-anywhere font-semibold">{formatCurrency(revenue)}</span>
              <span className="block text-xs text-muted-foreground">{formatNominal(qty)} unit</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
