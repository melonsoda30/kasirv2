import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Tabs } from "@base-ui/react";
import { cn } from "cn";

export function SalesTabs({
  userScoped,
  children,
}: {
  userScoped: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <Tabs.Root
      defaultValue="transactions"
      className={cn(userScoped && "mt-5")}
    >
      {userScoped && (
        <Tabs.List
          aria-label={t("sales.userInfoAria")}
          className="mb-4 flex border-b"
        >
          <Tabs.Tab
            value="transactions"
            className="flex-1 border-b-2 border-transparent px-4 py-3 text-sm font-medium text-muted-foreground outline-none data-active:border-ring data-active:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t("sales.tabTransactions")}
          </Tabs.Tab>
          <Tabs.Tab
            value="summary"
            className="flex-1 border-b-2 border-transparent px-4 py-3 text-sm font-medium text-muted-foreground outline-none data-active:border-ring data-active:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t("sales.tabSummary")}
          </Tabs.Tab>
        </Tabs.List>
      )}
      {children}
    </Tabs.Root>
  );
}
