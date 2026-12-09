import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { isAdminAccount, useAuthStore } from "./auth-store";

export function TrialDialog({
  open,
  onClose,
  reason,
  message,
  submessage,
}: {
  open: boolean;
  onClose: () => void;
  reason: "limit" | "add-user";
  message?: string;
  submessage?: string;
}) {
  const limitReached = reason === "limit";
  const canSubscribe = useAuthStore((state) => isAdminAccount(state.session?.account));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {limitReached ? "Trial habis" : "Tidak bisa menambah pengguna"}
          </DialogTitle>
          <DialogDescription>
            {message ||
              (limitReached
                ? "Aktifkan langganan untuk melanjutkan menggunakan aplikasi."
                : "Akun trial tidak dapat menambah pengguna.")}
            {submessage && <span className="mt-1 block">{submessage}</span>}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Tutup
          </Button>
          {limitReached && canSubscribe && (
            <Button asChild>
              <Link to="/langganan" ignoreBlocker onClick={onClose}>Berlangganan</Link>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
