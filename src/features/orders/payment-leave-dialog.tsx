import { useEffect } from "react";
import { useBlocker, type ShouldBlockFn } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuthStore } from "@/features/auth/auth-store";

const shouldBlockPaymentNavigation: ShouldBlockFn = ({ current, next }) =>
  !!useAuthStore.getState().session &&
  current.routeId === "/payment/$orderId" &&
  (next.routeId !== "/payment/$orderId" ||
    next.params.orderId !== current.params.orderId);

export function PaymentLeaveDialog({
  busy,
  pending,
}: {
  busy: boolean;
  pending: boolean;
}) {
  const { t } = useTranslation();
  const blocker = useBlocker({
    shouldBlockFn: shouldBlockPaymentNavigation,
    withResolver: true,
    enableBeforeUnload: true,
  });
  const reset = blocker.reset;
  const destination = pending ? t("nav.queue") : t("nav.order");

  useEffect(() => {
    // Cancel a pending navigation if checkout is removed, for example after payment succeeds.
    return () => reset?.();
  }, [reset]);

  return (
    <Dialog
      open={blocker.status === "blocked"}
      onOpenChange={(open) => {
        if (!open) reset?.();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {busy
              ? t("cashier.payment.leave.busyTitle")
              : t("cashier.payment.leave.title")}
          </DialogTitle>
          <DialogDescription>
            {busy
              ? t("cashier.payment.leave.busyDesc")
              : t("cashier.payment.leave.desc", { destination })}
          </DialogDescription>
        </DialogHeader>
        {busy && <DialogBody><Skeleton className="h-4 w-full" /></DialogBody>}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={reset}>
            {busy ? t("cashier.payment.leave.backToPayment") : t("cashier.payment.leave.continuePayment")}
          </Button>
          {!busy && (
            <Button
              type="button"
              variant="destructive"
              onClick={blocker.proceed}
            >
              {t("cashier.payment.leave.leaveButton")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
