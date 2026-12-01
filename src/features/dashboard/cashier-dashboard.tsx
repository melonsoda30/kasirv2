import { Link } from "@tanstack/react-router";
import { Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Account } from "@/features/auth/auth-store";

export function CashierDashboard({ account }: { account: Account }) {
  return (
    <section
      aria-label="Kasir"
      className="bento-surface flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5"
    >
      <div className="space-y-1">
        <h2 className="text-sm font-semibold">
          {account.store?.name || account.event_location || "Kasir"}
        </h2>
        {account.account_fullname && (
          <p className="text-sm text-muted-foreground">
            {account.account_fullname}
          </p>
        )}
      </div>
      <Button asChild>
        <Link to="/order">
          <Store aria-hidden="true" /> Buka Kasir
        </Link>
      </Button>
    </section>
  );
}
