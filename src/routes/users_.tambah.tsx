import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/page-layout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getAuthSession, isTrialAccount } from "@/features/auth/auth-store";
import { CashierPaymentDetails } from "@/features/users/cashier-payment-details";
import { UserForm } from "@/features/users/user-form";
import { canManageUsers, readCashierPayment, useCashierStatus, useChangeUser, type CashierPayment } from "@/features/users/users-api";

export const Route = createFileRoute("/users_/tambah")({
  beforeLoad: () => {
    const account = getAuthSession()?.account;
    if (!canManageUsers(account) || isTrialAccount(account)) {
      throw redirect({ to: "/users", replace: true });
    }
  },
  component: AddUserPage,
});

function AddUserPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const change = useChangeUser();
  const [billing, setBilling] = useState<{ payment: CashierPayment; userId?: string }>();
  const cashierStatus = useCashierStatus(billing?.userId ?? "", { poll: !!billing });
  const activated = cashierStatus.data?.status === "active";
  const payment = readCashierPayment(cashierStatus.data?.payment) ?? billing?.payment;

  function close() {
    change.reset();
    if (activated) void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    void navigate({ to: "/users" });
  }

  return (
    <PageLayout title={t("users.addTitle")} prevLink="/users">
      {!billing && <UserForm change={change} close={close} onPayment={(payment, userId) => setBilling({ payment, userId })} />}
      {payment && (
        <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{activated ? t("users.payment.doneTitle") : t("users.payment.title")}</DialogTitle>
              <DialogDescription>
                {activated ? t("users.payment.doneDesc") : t("users.payment.pendingDesc")}
              </DialogDescription>
            </DialogHeader>
            {activated && (
              <DialogFooter><Button type="button" onClick={close}>{t("common.done")}</Button></DialogFooter>
            )}
            {!activated && cashierStatus.isError && (
              <DialogBody><p role="alert" className="text-destructive">{cashierStatus.error.message}</p></DialogBody>
            )}
            {!activated && !cashierStatus.isError && cashierStatus.data?.message && (
              <DialogBody><p role="status">{cashierStatus.data.message}</p></DialogBody>
            )}
            {!activated && (
              <CashierPaymentDetails payment={payment} close={close} />
            )}
          </DialogContent>
        </Dialog>
      )}
    </PageLayout>
  );
}
