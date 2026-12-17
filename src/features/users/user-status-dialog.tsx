import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { UserRoundCheck, UserRoundX } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { CashierPaymentDetails } from "./cashier-payment-details";
import { hasActiveUserLicense, readCashierPayment, useChangeUser, userDisplayName, type useCashierStatus, type UserRecord } from "./users-api";

export function UserStatusDialog({ user, cashierStatus, open, setOpen }: {
  user: UserRecord;
  cashierStatus: ReturnType<typeof useCashierStatus>;
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const change = useChangeUser();
  const deactivating = user.user_status === "active";
  const licenseActive = hasActiveUserLicense(user);
  const directStatusChange = deactivating || licenseActive;
  const label = deactivating ? t("common.deactivate") : t("common.activate");
  const actionAria = deactivating ? t("users.status.deactivateAria") : t("users.status.activateAria");
  const StatusIcon = deactivating ? UserRoundX : UserRoundCheck;
  const name = userDisplayName(user);
  const activated = cashierStatus.data?.status === "active";
  const payment = readCashierPayment(cashierStatus.data?.payment);
  const statusMessage = cashierStatus.data?.message;

  function openDialog(next: boolean) {
    if (change.isPending) return;
    if (next) {
      change.reset();
      if (!directStatusChange) void cashierStatus.refetch();
    }
    if (!next && !directStatusChange && activated) {
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    }
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={openDialog}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="icon" aria-label={actionAria} title={actionAria}>
          <StatusIcon aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent closeDisabled={change.isPending}>
        <DialogHeader>
          <DialogTitle>
            {deactivating && t("users.status.deactivateConfirmTitle")}
            {!deactivating && licenseActive && t("users.status.activateConfirmTitle")}
            {!directStatusChange && activated && t("users.payment.doneTitle")}
            {!directStatusChange && !activated && t("users.status.billingTitle")}
          </DialogTitle>
          <DialogDescription>
            {deactivating && t("users.status.deactivateDesc", { name })}
            {!deactivating && licenseActive && t("users.status.activateDesc", { name })}
            {!directStatusChange && activated && t("users.status.activatedDesc", { name })}
            {!directStatusChange && !activated && (statusMessage || t("users.status.billingDesc", { name }))}
          </DialogDescription>
        </DialogHeader>
        {change.error && (
          <DialogBody><p role="alert" className="text-destructive">{change.error.message}</p></DialogBody>
        )}
        {directStatusChange && (
          <DialogFooter>
            <Button type="button" variant="outline" disabled={change.isPending} onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button type="button" variant={deactivating ? "destructive" : "default"} loading={change.isPending}
              onClick={() => {
                if (change.isPending) return;
                change.mutate({
                  action: "status_user", userId: user.user_id, status: deactivating ? "noactive" : "active",
                }, { onSuccess: () => setOpen(false) });
              }}>
              {label}
            </Button>
          </DialogFooter>
        )}
        {!directStatusChange && activated && (
          <DialogFooter><Button type="button" onClick={() => openDialog(false)}>{t("common.done")}</Button></DialogFooter>
        )}
        {!directStatusChange && !activated && !payment && cashierStatus.isFetching && (
          <DialogBody><p role="status">{t("users.status.loadingBilling")}</p></DialogBody>
        )}
        {!directStatusChange && !activated && !payment && !cashierStatus.isFetching && cashierStatus.isError && (
          <>
            <DialogBody><p role="alert" className="text-destructive">{cashierStatus.error.message}</p></DialogBody>
            <DialogFooter>
              <Button type="button" onClick={() => void cashierStatus.refetch()}>{t("common.retry")}</Button>
            </DialogFooter>
          </>
        )}
        {!directStatusChange && !activated && payment && (
          <CashierPaymentDetails payment={payment} close={() => openDialog(false)} />
        )}
        {!directStatusChange && !activated && !cashierStatus.isFetching && cashierStatus.isSuccess && !payment && (
          <DialogBody><p>{t("users.status.billingUnavailable")}</p></DialogBody>
        )}
      </DialogContent>
    </Dialog>
  );
}
