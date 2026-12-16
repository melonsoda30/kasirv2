import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/page-layout";
import {
  getAdminBranch,
  isAdminAccount,
  useAuthStore,
} from "@/features/auth/auth-store";
import { AdminDashboard } from "./admin-dashboard";
import { CashierDashboard } from "./cashier-dashboard";
import { dashboardFilterScope } from "./dashboard-filters";

export function DashboardPage() {
  const { t } = useTranslation();
  const session = useAuthStore((state) => state.session);
  const branchId = getAdminBranch(session)?.id;
  const originalAccount = session?.account;
  const account =
    branchId && originalAccount?.store
      ? {
          ...originalAccount,
          store: { ...originalAccount.store, branch_id: branchId },
        }
      : originalAccount;
  return (
    <PageLayout title={t("dashboard.title")} wide>
      {account &&
        (isAdminAccount(account) ? (
          <AdminDashboard
            key={dashboardFilterScope(account)}
            account={account}
            branchId={branchId}
          />
        ) : (
          <CashierDashboard account={account} />
        ))}
    </PageLayout>
  );
}
