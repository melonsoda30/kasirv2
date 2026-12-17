import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  House,
  Package,
  ShoppingBag,
  Boxes,
  UserRound,
  ClipboardList,
  ListOrdered,
  ReceiptText,
} from "lucide-react";
import { useAuthStore, usesCashierMode } from "@/features/auth/auth-store";
import { cn } from "@/lib/cn";

const adminItems = [
  { to: "/", labelKey: "nav.home", icon: House },
  { to: "/produk", labelKey: "nav.products", icon: Package },
  { to: "/penjualan", labelKey: "nav.sales", icon: ShoppingBag },
  { to: "/stok", labelKey: "nav.stock", icon: Boxes },
  { to: "/profil", labelKey: "nav.profile", icon: UserRound },
] as const;

const cashierItems = [
  // { to: "/stok", labelKey: "nav.stock", icon: Boxes },
  { to: "/cart", labelKey: "nav.queue", icon: ListOrdered },
  { to: "/", labelKey: "nav.order", icon: ClipboardList },
  { to: "/penjualan", labelKey: "nav.transactions", icon: ReceiptText },
  { to: "/profil", labelKey: "nav.profile", icon: UserRound },
] as const;

export function BottomNav() {
  const { t } = useTranslation();
  const cashierMode = useAuthStore((state) => usesCashierMode(state.session));
  const items = cashierMode ? cashierItems : adminItems;
  return (
    <nav
      aria-label={t("nav.mainMenuAria")}
      className="bottom-nav fixed inset-x-0 bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]"
    >
      <div
        className={cn(
          "mx-auto grid h-18 max-w-xl",
          cashierMode ? "grid-cols-4" : "grid-cols-5",
        )}
      >
        {items.map(({ to, labelKey, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: to === "/" }}
            className="group flex min-w-0 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-foreground motion-reduce:transition-none"
            activeProps={{ className: "text-accent-foreground", "aria-current": "page" }}
            inactiveProps={{ className: "text-muted-foreground hover:text-foreground" }}
          >
            <span className="grid h-8 w-12 place-items-center rounded-xl transition-colors group-hover:bg-muted/60 group-aria-[current=page]:bg-primary group-aria-[current=page]:text-primary-foreground group-hover:group-aria-[current=page]:bg-primary-hover motion-reduce:transition-none">
              <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span>{t(labelKey)}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
