import { useId, useState } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChevronDown, Store } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { SelectCombobox } from "@/components/select-combobox";
import { Button } from "@/components/ui/button";
import { logoutSession } from "@/lib/api";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { getAdminBranch, getAdminBranches, getSuggestedAdminBranch, useAuthStore, type Account, type Branch } from "./auth-store";

export type AdminBranchChangeStatus = "dirty" | "busy" | undefined;

export function AdminBranchSelection({ account }: { account: Account }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const returnTo = useLocation({ select: (location) => location.href });
  return (
    <AdminBranchDrawer
      account={account}
      onLogout={async () => {
        try {
          await logoutSession();
        } catch {
          toast.error(t("profile.logoutServerError"));
        }
        void navigate({ to: "/login", search: { redirect: returnTo }, replace: true });
      }}
    />
  );
}

export function AdminBranchSwitcher({ getFormStatus, onApplied, compact = false }: {
  getFormStatus?: () => AdminBranchChangeStatus;
  onApplied?: () => void;
  compact?: boolean;
} = {}) {
  const session = useAuthStore((state) => state.session);
  const active = getAdminBranch(session);
  if (!session || !active) return null;
  return <AdminBranchDrawer account={session.account} active={active} getFormStatus={getFormStatus} onApplied={onApplied} compact={compact} />;
}

function AdminBranchDrawer({ account, active, getFormStatus, onApplied, onLogout, compact = false }: {
  account: Account;
  active?: Branch;
  getFormStatus?: () => AdminBranchChangeStatus;
  onApplied?: () => void;
  onLogout?: () => void;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => active?.id ?? getSuggestedAdminBranch(account)?.id ?? "");
  const [confirming, setConfirming] = useState(false);
  const branches = getAdminBranches(account);
  const selected = branches.find(({ id }) => id === draft);
  const canApply = !!selected && draft !== active?.id;

  function apply() {
    if (!canApply) return;
    const status = getFormStatus?.();
    if (status === "busy") {
      toast.info(t("branch.busyError"));
      return;
    }
    if (status === "dirty" && !confirming) {
      setConfirming(true);
      return;
    }
    if (!useAuthStore.getState().setAdminBranch(draft)) {
      toast.error(t("branch.unavailableError"));
      return;
    }
    setOpen(false);
    onApplied?.();
  }

  return (
    <Drawer
      open={!active || open}
      dismissible={!!active}
      onOpenChange={(next) => {
        if (!active) return;
        if (next) {
          setDraft(active.id);
          setConfirming(false);
        }
        setOpen(next);
      }}
    >
      {active && (
        <DrawerTrigger asChild>
          <Button type="button" variant="outline" size="sm" className={cn("max-w-full min-w-0", compact && "max-sm:w-9 max-sm:px-0")} aria-label={t("branch.switchAria", { name: active.name })} disabled={branches.length < 2}>
            <Store aria-hidden="true" />
            <span className={cn("truncate", compact && "max-sm:hidden")}>{active.name}</span>
            <ChevronDown className={cn(compact && "max-sm:hidden")} aria-hidden="true" />
          </Button>
        </DrawerTrigger>
      )}
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{confirming ? t("branch.discardTitle") : active ? t("branch.switchTitle") : t("branch.selectTitle")}</DrawerTitle>
          {confirming && <DrawerDescription>{t("branch.discardDesc", { name: selected?.name })}</DrawerDescription>}
          {!confirming && active && <DrawerDescription>{t("branch.activeScope", { name: active.name })}</DrawerDescription>}
          {!active && <DrawerDescription>{t("branch.selectDesc")}</DrawerDescription>}
        </DrawerHeader>
        {!confirming && (
          <DrawerBody>
            {branches.length > 0 && (
              <div className="space-y-2">
                <label htmlFor={id} className="font-medium">{t("branch.label")}</label>
                <SelectCombobox
                  id={id}
                  options={branches.map(({ id, name }) => ({ value: id, label: name }))}
                  value={selected?.id ?? ""}
                  onChange={setDraft}
                  placeholder={t("branch.placeholder")}
                />
              </div>
            )}
            {!branches.length && <p role="status" className="text-muted-foreground">{t("branch.noBranches")}</p>}
          </DrawerBody>
        )}
        <DrawerFooter actions>
          {active && !confirming && (
            <DrawerClose asChild><Button type="button" variant="outline">{t("common.cancel")}</Button></DrawerClose>
          )}
          {confirming && <Button type="button" variant="outline" onClick={() => setConfirming(false)}>{t("common.back")}</Button>}
          {!branches.length && onLogout && <Button type="button" variant="outline" onClick={onLogout}>{t("branch.logout")}</Button>}
          {!!branches.length && (
            <Button type="button" variant={confirming ? "destructive" : "default"} disabled={!canApply} onClick={apply}>
              {confirming && t("branch.discardAndSwitch")}
              {!confirming && active && t("branch.apply")}
              {!active && t("branch.continue")}
            </Button>
          )}
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
