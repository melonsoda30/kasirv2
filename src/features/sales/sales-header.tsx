import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CollapsiblePageHeader } from "@/components/collapsible-page-header";
import { AdminBranchSwitcher } from "@/features/auth/admin-branch-drawer";
import { CashSessionControl } from "@/features/cash-session/cash-session-control";

export function SalesHeader({
  title,
  userScoped,
  showBranchSwitcher,
  showCashSession,
  children,
}: {
  title: string;
  userScoped: boolean;
  showBranchSwitcher: boolean;
  showCashSession: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  if (userScoped) {
    return (
      <CollapsiblePageHeader title={t("sales.userDetailTitle")} backTo="/users">
        {children}
      </CollapsiblePageHeader>
    );
  }

  return (
    <header className="sales-toolbar sticky top-0 z-20 w-full border-b bg-background pt-[env(safe-area-inset-top)] pb-3">
      <div className="page-gutter flex h-12 items-center gap-2">
        <h1 className="min-w-0 flex-1 text-lg font-semibold">{title}</h1>
        {showBranchSwitcher && (
          <div className="min-w-0 max-w-[45%]">
            <AdminBranchSwitcher />
          </div>
        )}
        {showCashSession && <CashSessionControl presentation="popover" />}
      </div>
      {children}
    </header>
  );
}
