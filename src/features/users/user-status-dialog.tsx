import { useQueryClient } from "@tanstack/react-query";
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
  const queryClient = useQueryClient();
  const change = useChangeUser();
  const deactivating = user.user_status === "active";
  const licenseActive = hasActiveUserLicense(user);
  const directStatusChange = deactivating || licenseActive;
  const label = deactivating ? "Nonaktifkan" : "Aktifkan";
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
        <Button type="button" variant="outline" size="icon" aria-label={`${label} pengguna`} title={`${label} pengguna`}>
          <StatusIcon aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent closeDisabled={change.isPending}>
        <DialogHeader>
          <DialogTitle>
            {deactivating && "Nonaktifkan pengguna?"}
            {!deactivating && licenseActive && "Aktifkan pengguna?"}
            {!directStatusChange && activated && "Pembayaran selesai"}
            {!directStatusChange && !activated && "Tagihan pengguna"}
          </DialogTitle>
          <DialogDescription>
            {deactivating && `${name} akan kehilangan akses login.`}
            {!deactivating && licenseActive && `${name} akan dapat login kembali.`}
            {!directStatusChange && activated && `Akun ${name} sudah aktif.`}
            {!directStatusChange && !activated && (statusMessage || `Pembayaran untuk mengaktifkan akun ${name}.`)}
          </DialogDescription>
        </DialogHeader>
        {change.error && (
          <DialogBody><p role="alert" className="text-destructive">{change.error.message}</p></DialogBody>
        )}
        {directStatusChange && (
          <DialogFooter>
            <Button type="button" variant="outline" disabled={change.isPending} onClick={() => setOpen(false)}>Batal</Button>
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
          <DialogFooter><Button type="button" onClick={() => openDialog(false)}>Selesai</Button></DialogFooter>
        )}
        {!directStatusChange && !activated && !payment && cashierStatus.isFetching && (
          <DialogBody><p role="status">Memuat tagihan pengguna…</p></DialogBody>
        )}
        {!directStatusChange && !activated && !payment && !cashierStatus.isFetching && cashierStatus.isError && (
          <>
            <DialogBody><p role="alert" className="text-destructive">{cashierStatus.error.message}</p></DialogBody>
            <DialogFooter>
              <Button type="button" onClick={() => void cashierStatus.refetch()}>Coba lagi</Button>
            </DialogFooter>
          </>
        )}
        {!directStatusChange && !activated && payment && (
          <CashierPaymentDetails payment={payment} close={() => openDialog(false)} />
        )}
        {!directStatusChange && !activated && !cashierStatus.isFetching && cashierStatus.isSuccess && !payment && (
          <DialogBody><p>Tagihan pembayaran belum tersedia.</p></DialogBody>
        )}
      </DialogContent>
    </Dialog>
  );
}
