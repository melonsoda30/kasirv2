import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { resetDemoData } from "./demo-reset-api";

export function DemoResetButton({ className }: { className: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  function resetErrorMessage(error: Error) {
    if (isAxiosError<{ msg?: string }>(error)) {
      if (error.response?.status === 404) return t("profile.demoReset.notAvailableError");
      if (!error.response) return t("profile.demoReset.unconfirmedError");
      return error.response.data?.msg || t("profile.demoReset.failedError");
    }
    return error.message;
  }

  const reset = useMutation({
    mutationFn: resetDemoData,
    meta: { toast: false },
    onSuccess: (applied) => {
      setOpen(false);
      if (!applied) return;
      void queryClient.resetQueries();
      toast.success(t("profile.demoReset.success"));
    },
  });

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (reset.isPending) return;
      if (next) reset.reset();
      setOpen(next);
    }}>
      <DialogTrigger asChild>
        <button type="button" className={className}>
          <RotateCcw className="size-4 shrink-0" aria-hidden="true" />
          <span className="font-medium">{t("profile.demoReset.button")}</span>
        </button>
      </DialogTrigger>
      <DialogContent role="alertdialog" closeDisabled={reset.isPending}>
        <DialogHeader>
          <DialogTitle>{t("profile.demoReset.confirmTitle")}</DialogTitle>
          <DialogDescription>
            {t("profile.demoReset.confirmDesc")}
          </DialogDescription>
        </DialogHeader>
        {reset.isError && (
          <DialogBody>
            <p role="alert" className="text-destructive">{resetErrorMessage(reset.error)}</p>
          </DialogBody>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={reset.isPending} onClick={() => setOpen(false)}>
            {t("common.cancel")}
          </Button>
          <Button type="button" variant="destructive" loading={reset.isPending} onClick={() => reset.mutate()}>
            {t("profile.demoReset.confirmAction")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
