import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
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
            {limitReached ? t("subscription.trial.limitTitle") : t("subscription.trial.addUserTitle")}
          </DialogTitle>
          <DialogDescription>
            {message ||
              (limitReached
                ? t("subscription.trial.limitDesc")
                : t("subscription.trial.addUserDesc"))}
            {submessage && <span className="mt-1 block">{submessage}</span>}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("common.close")}
          </Button>
          {limitReached && canSubscribe && (
            <Button asChild>
              <Link to="/langganan" ignoreBlocker onClick={onClose}>{t("subscription.trial.subscribe")}</Link>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
