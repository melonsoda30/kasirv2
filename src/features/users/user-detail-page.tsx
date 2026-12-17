import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pencil, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SkeletonImage } from "@/components/ui/skeleton-image";
import { getAccountBranches, useAuthStore } from "@/features/auth/auth-store";
import { SalesPage } from "@/features/sales/sales-page";
import { API_BASE_URL } from "@/lib/api";
import { UserFormDrawer } from "./user-form-drawer";
import { UserStatusDialog } from "./user-status-dialog";
import { canManageUsers, hasActiveUserLicense, useCashierStatus, userDisplayName, type UserRecord } from "./users-api";

export function UserDetailPage({ user }: { user: UserRecord }) {
  const { t } = useTranslation();
  const account = useAuthStore((state) => state.session?.account);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const licenseActive = hasActiveUserLicense(user);
  const cashierStatus = useCashierStatus(user.user_id, {
    enabled: !licenseActive,
    poll: statusDialogOpen && user.user_status !== "active" && !licenseActive,
  });
  const accountStore = account?.store;
  const isOwnAccount = account?.account_id === user.user_id;
  const canEditUser = !isOwnAccount;
  const canChangeStatus = !isOwnAccount || user.user_status !== "active";
  const name = userDisplayName(user);
  const image = user.user_foto
    ? new URL(user.user_foto, `${API_BASE_URL.replace(/\/$/, "")}/`).href
    : "";
  const branch =
    accountStore?.id === user.user_store_id
      ? getAccountBranches(accountStore).find(
          ({ id }) => id === user.user_branch_id,
        )
      : undefined;
  const branchName =
    user.user_branch_id === "all" ? t("users.allBranches") : branch?.name;
  const details = [
    [t("users.detail.store"), user.user_store_name || user.user_store_id],
    [t("users.detail.branch"), branchName],
    [t("users.detail.position"), user.user_level || (user.is_cashier ? t("users.cashierRole") : "")],
    [t("users.detail.userId"), user.user_id],
    [t("users.detail.username"), user.user_username],
    [t("users.detail.email"), user.user_email],
    [t("users.detail.phone"), user.user_phone],
    [t("users.detail.address"), user.user_address],
  ];
  return (
    <SalesPage
      userScope={{ id: user.user_id, branchId: user.user_branch_id }}
      userCard={
        <section
          aria-label={t("profile.userSectionAria")}
          className="rounded-lg border bg-background p-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted">
              <SkeletonImage
                src={image}
                alt={t("users.photoAlt", { name })}
                className="size-full"
                fallback={
                  <UserRound
                    className="size-7 text-muted-foreground"
                    aria-hidden="true"
                  />
                }
              />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="break-words font-semibold">{name}</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {user.user_status === "active" ? t("common.active") : t("common.inactive")}
              </p>
            </div>
            {canManageUsers(account) && (canEditUser || canChangeStatus) && (
              <div className="flex shrink-0 items-center gap-2">
                {canEditUser && (
                  <UserFormDrawer user={user}>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={t("users.editTitle")}
                      title={t("users.editTitle")}
                    >
                      <Pencil aria-hidden="true" />
                    </Button>
                  </UserFormDrawer>
                )}
                {canChangeStatus && (
                  <UserStatusDialog
                    user={user}
                    cashierStatus={cashierStatus}
                    open={statusDialogOpen}
                    setOpen={setStatusDialogOpen}
                  />
                )}
              </div>
            )}
          </div>
          <dl className="mt-4 space-y-2 border-t pt-3 text-sm">
            {details.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="shrink-0 text-muted-foreground">{label}</dt>
                <dd className="min-w-0 break-words text-right">
                  {value || "—"}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      }
    />
  );
}
