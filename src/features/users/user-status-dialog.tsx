import { useQueryClient } from "@tanstack/react-query";
import { UserRoundCheck, UserRoundX } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { CashierPaymentDetails } from "./cashier-payment-details";
import { readCashierPayment, useChangeUser, userDisplayName, type useCashierStatus, type UserRecord } from "./users-api";

export function UserStatusDialog({ user, cashierStatus, open, setOpen }: {
  user: UserRecord;
  cashierStatus: ReturnType<typeof useCashierStatus>;
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const change = useChangeUser();
  const deactivating = user.user_status === "active";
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
      if (!deactivating) void cashierStatus.refetch();
    }
    if (!next && !deactivating && activated) {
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
            {!deactivating && activated && "Pembayaran selesai"}
            {!deactivating && !activated && "Tagihan pengguna"}
          </DialogTitle>
          <DialogDescription>
            {deactivating && `${name} akan kehilangan akses login.`}
            {!deactivating && activated && `Akun ${name} sudah aktif.`}
            {!deactivating && !activated && (statusMessage || `Pembayaran untuk mengaktifkan akun ${name}.`)}
          </DialogDescription>
        </DialogHeader>
        {change.error && (
          <DialogBody><p role="alert" className="text-destructive">{change.error.message}</p></DialogBody>
        )}
        {deactivating && (
          <DialogFooter>
            <Button type="button" variant="outline" disabled={change.isPending} onClick={() => setOpen(false)}>Batal</Button>
            <Button type="button" variant="destructive" loading={change.isPending}
              onClick={() => {
                if (change.isPending) return;
                change.mutate({
                  action: "status_user", userId: user.user_id, status: "noactive",
                }, { onSuccess: () => setOpen(false) });
              }}>
              {label}
            </Button>
          </DialogFooter>
        )}
        {!deactivating && activated && (
          <DialogFooter><Button type="button" onClick={() => openDialog(false)}>Selesai</Button></DialogFooter>
        )}
        {!deactivating && !activated && !payment && cashierStatus.isFetching && (
          <DialogBody><p role="status">Memuat tagihan pengguna…</p></DialogBody>
        )}
        {!deactivating && !activated && !payment && !cashierStatus.isFetching && cashierStatus.isError && (
          <>
            <DialogBody><p role="alert" className="text-destructive">{cashierStatus.error.message}</p></DialogBody>
            <DialogFooter>
              <Button type="button" onClick={() => void cashierStatus.refetch()}>Coba lagi</Button>
            </DialogFooter>
          </>
        )}
        {!deactivating && !activated && payment && (
          <CashierPaymentDetails payment={payment} close={() => openDialog(false)} />
        )}
        {!deactivating && !activated && !cashierStatus.isFetching && cashierStatus.isSuccess && !payment && (
          <DialogBody><p>Tagihan pembayaran belum tersedia.</p></DialogBody>
        )}
      </DialogContent>
    </Dialog>
  );
}
