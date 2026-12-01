import type { ReactNode } from "react";
import { Tabs } from "@base-ui/react";
import { cn } from "cn";

export function SalesTabs({
  userScoped,
  children,
}: {
  userScoped: boolean;
  children: ReactNode;
}) {
  return (
    <Tabs.Root
      defaultValue="transactions"
      className={cn(userScoped && "mt-5")}
    >
      {userScoped && (
        <Tabs.List
          aria-label="Informasi pengguna"
          className="mb-4 flex border-b"
        >
          <Tabs.Tab
            value="transactions"
            className="flex-1 border-b-2 border-transparent px-4 py-3 text-sm font-medium text-muted-foreground outline-none data-active:border-ring data-active:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            Transaksi
          </Tabs.Tab>
          <Tabs.Tab
            value="summary"
            className="flex-1 border-b-2 border-transparent px-4 py-3 text-sm font-medium text-muted-foreground outline-none data-active:border-ring data-active:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            Summary
          </Tabs.Tab>
        </Tabs.List>
      )}
      {children}
    </Tabs.Root>
  );
}
