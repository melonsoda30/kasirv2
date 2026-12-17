import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { cn } from "cn";
import { parseISO } from "date-fns";
import { toast } from "sonner";
import { PageLayout } from "../components/page-layout";
import {
  ArrowRight,
  ChevronRight,
  Eraser,
  LockKeyhole,
  LogOut,
  Pencil,
  Clock,
  CreditCard,
  Percent,
  RotateCcwClock,
  Store,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SkeletonImage } from "@/components/ui/skeleton-image";
import { StatusBadge } from "@/components/ui/status-badge";
import { SelectCombobox } from "@/components/select-combobox";
import {
  Drawer,
  DrawerClose,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getCashierBranch,
  getCashierBranches,
  hasReachedTrialLimit,
  isAdminAccount,
  isAdminMode,
  isCashierEventLevel,
  isTrialAccount,
  useAuthStore,
  usesCashierMode,
  type Account,
} from "@/features/auth/auth-store";
import { useCashSession } from "@/features/cash-session/cash-session-query";
import { demoResetEnabled } from "@/features/profile/demo-reset-api";
import { DemoResetButton } from "@/features/profile/demo-reset-button";
import { refreshProfile } from "@/features/profile/profile-api";
import { profileImageUrl } from "@/features/profile/profile-image";
import { HppSetting } from "@/features/settings/hpp-setting";
import { LanguageSetting } from "@/features/settings/language-setting";
import { clearStoreCache } from "@/features/settings/store-settings-query";
import { logoutSession } from "@/lib/api";
import { formatDate } from "@/lib/date";
import { useEffect, useId, useState, type ReactNode } from "react";

export const Route = createFileRoute("/profil")({
  component: ProfilePage,
});

const accountMenus = [
  { labelKey: "profile.menu.changePassword", icon: LockKeyhole, to: "/profil/ganti-password" },
  { labelKey: "profile.menu.users", icon: Users, to: "/users" },
  { labelKey: "profile.menu.subscription", icon: CreditCard, to: "/langganan" },
] as const;

const menuRowClass =
  "flex min-h-13 w-full items-center gap-3 px-4 py-3 text-sm transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

function ProfileAction({
  to,
  onClick,
  icon: Icon,
  label,
  status,
}: (
  { to: "/sesi-kas"; onClick?: never } | { to?: never; onClick: () => void }
) & {
  icon: LucideIcon;
  label: string;
  status?: ReactNode;
}) {
  const className =
    "flex w-full items-center gap-3 border-t bg-background px-4 py-3 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";
  const content = (
    <>
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span className="flex-1 text-sm font-medium">{label}</span>
      {status && (
        <span className="text-xs text-muted-foreground">{status}</span>
      )}
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </span>
    </>
  );
  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick}>
        {content}
      </button>
    );
  }
  return (
    <Link to={to} className={className}>
      {content}
    </Link>
  );
}

function licenseLabel(t: TFunction, account?: Account) {
  const license = account?.license;
  if (!license) return;

  const { days_left: daysLeft, expires_at: expiresAt, has_license: hasLicense, is_active: isActive } = license;
  if (isTrialAccount(account)) {
    if (hasReachedTrialLimit(account) || isActive === false || (daysLeft !== undefined && daysLeft < 0)) {
      return t("profile.license.trialEnded");
    }
    if (expiresAt) {
      const expiryDate = parseISO(expiresAt);
      if (Number.isFinite(expiryDate.getTime())) {
        return t("profile.license.trialUntil", { date: formatDate(expiryDate) });
      }
    }
    return;
  }

  if (hasLicense && isActive && daysLeft !== undefined && daysLeft >= 0 && daysLeft <= 7) {
    return daysLeft === 0
      ? t("profile.license.endsToday")
      : t("profile.license.daysLeft", { count: daysLeft });
  }
}

function ProfilePage() {
  const { t } = useTranslation();
  const session = useAuthStore((state) => state.session);
  const account = session?.account;
  const licenseText = licenseLabel(t, account);
  const isCashier = isCashierEventLevel(account?.event_level);
  const isAdmin = isAdminAccount(account);
  const adminMode = isAdminMode(session);
  const cashierMode = usesCashierMode(session);
  const queryClient = useQueryClient();
  const clearCache = useMutation({
    mutationFn: async () => {
      await clearStoreCache();
      if (cashierMode) await queryClient.invalidateQueries();
    },
    meta: { toast: false },
    onSuccess: () => toast.success(t("profile.clearCacheSuccess")),
    onError: (error) => toast.error(error.message || t("profile.clearCacheError")),
  });
  const cashierBranch = getCashierBranch(session);
  const branches = getCashierBranches(account?.store);
  const cashSession = useCashSession(isCashier || isAdmin);
  const usesShift = cashSession.data?.use_session === true;
  const shiftActive = cashSession.data?.session?.status === "open";
  const visibleAccountMenus = accountMenus.filter(
    ({ to }) => (to !== "/users" || !isCashier) && (to !== "/langganan" || isAdmin),
  );
  const navigate = useNavigate();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [chooseBranch, setChooseBranch] = useState(false);
  const [branchId, setBranchId] = useState("");
  const branchInputId = useId();
  const image = profileImageUrl(account?.account_img, account?.account_img_version);
  useEffect(() => {
    void refreshProfile()?.catch(() => undefined);
  }, []);
  function switchMode() {
    if (cashierBranch) {
      useAuthStore.getState().setCashierBranch();
      void navigate({ to: "/" });
      return;
    }
    setBranchId("");
    setChooseBranch(true);
  }
  function openCashier() {
    if (!useAuthStore.getState().setCashierBranch(branchId)) return;
    setChooseBranch(false);
    void navigate({ to: "/" });
  }
  async function logout() {
    try {
      await logoutSession();
    } catch {
      toast.error(t("profile.logoutServerError"));
    }
    await navigate({ to: "/login", search: { redirect: "/" }, replace: true });
  }
  const clearCacheRow = (
    <li>
      <button
        type="button"
        className={cn(menuRowClass, "text-left disabled:opacity-50")}
        disabled={clearCache.isPending}
        aria-busy={clearCache.isPending}
        onClick={() => clearCache.mutate()}
      >
        <Eraser className="size-4 shrink-0" aria-hidden="true" />
        <span className="font-medium">
          {clearCache.isPending ? t("profile.clearingCache") : t("profile.clearCache")}
        </span>
      </button>
    </li>
  );
  return (
    <PageLayout title={t("profile.title")} wide={!isCashier}>
      <div
        className={cn(
          "grid items-start gap-4",
          !isCashier && "md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
        )}
      >
        <section
          aria-label={t("profile.userSectionAria")}
          className="bento-surface col-span-full overflow-hidden"
        >
          <div className="flex items-center gap-3 p-4 sm:p-5">
            <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted">
              <SkeletonImage
                src={image}
                alt={t("profile.photoAlt")}
                className="size-full"
                fallback={
                  <UserRound
                    className="size-7 text-muted-foreground"
                    aria-label={t("profile.photoUnavailableAria")}
                  />
                }
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold">
                {account?.account_fullname || account?.account_username}
              </p>
              <p className="mt-1 break-all text-sm text-muted-foreground">
                {account?.account_email || "-"}
              </p>
              {licenseText && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {licenseText}
                </p>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0"
              aria-label={t("profile.editProfile")}
              title={t("profile.editProfile")}
              asChild
            >
              <Link to="/profil/edit">
                <Pencil aria-hidden="true" />
              </Link>
            </Button>
          </div>
          {isAdmin && (
            <ProfileAction
              onClick={switchMode}
              icon={cashierBranch ? UserRound : Store}
              label={cashierBranch ? t("profile.openAdmin") : t("profile.openCashier")}
              status={cashierBranch?.name}
            />
          )}
          {isCashier && usesShift && (
            <ProfileAction
              to="/sesi-kas"
              icon={Clock}
              label={t("profile.menu.shift")}
              status={
                shiftActive ? (
                  <StatusBadge tone="ready">{t("common.active")}</StatusBadge>
                ) : (
                  t("profile.shiftNotOpen")
                )
              }
            />
          )}
        </section>
        <section
          aria-labelledby="profile-account-heading"
          className="bento-surface overflow-hidden"
        >
          <h2
            id="profile-account-heading"
            className="border-b px-4 py-3 text-sm font-semibold"
          >
            {isCashier ? t("profile.accountHeading") : t("profile.accountUsersHeading")}
          </h2>
          <ul className="divide-y">
            {visibleAccountMenus.map(({ labelKey, icon: Icon, to }) => (
              <li key={to}>
                <Link to={to} className={menuRowClass}>
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1 font-medium">{t(labelKey)}</span>
                  <ChevronRight
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
            <li>
              <LanguageSetting className={menuRowClass} />
            </li>
            {cashierMode && clearCacheRow}
          </ul>
        </section>
        {!isCashier && (
          <section
            aria-labelledby="profile-settings-heading"
            className="bento-surface overflow-hidden md:row-span-2"
          >
            <h2
              id="profile-settings-heading"
              className="border-b px-4 py-3 text-sm font-semibold"
            >
              {t("profile.storeSettingsHeading")}
            </h2>
            <ul className="divide-y">
              {(
                [
                  { labelKey: "profile.menu.store", icon: Store, to: "/store" },
                  {
                    labelKey: "profile.menu.paymentAndFees",
                    icon: CreditCard,
                    to: "/settings/pembayaran",
                  },
                  { labelKey: "profile.menu.tax", icon: Percent, to: "/settings/ppn" },
                  { labelKey: "profile.menu.shift", icon: Clock, to: "/settings/shift" },
                  {
                    labelKey: "profile.menu.shiftHistory",
                    icon: RotateCcwClock,
                    to: "/sesi-kas",
                  },
                ] as const
              )
                .filter(({ to }) => to !== "/sesi-kas" || usesShift)
                .map(({ labelKey, icon: Icon, to }) => (
                  <li key={to}>
                    <Link to={to} className={menuRowClass}>
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      <span className="flex-1 font-medium">{t(labelKey)}</span>
                      <ChevronRight
                        className="size-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              {adminMode && <li><HppSetting className={menuRowClass} /></li>}
              {adminMode && clearCacheRow}
            </ul>
          </section>
        )}
        {demoResetEnabled && adminMode && (
          <DemoResetButton
            className={cn(
              menuRowClass,
              "bento-surface text-left text-destructive",
            )}
          />
        )}
        <button
          type="button"
          onClick={() => {
            if (!isAdmin && cashSession.data?.session) setConfirmLogout(true);
            else void logout();
          }}
          className={cn(
            menuRowClass,
            "bento-surface text-left text-destructive",
          )}
        >
          <LogOut className="size-4 shrink-0" aria-hidden="true" />
          <span className="font-medium">{t("profile.logout")}</span>
        </button>
      </div>
      <Drawer open={chooseBranch} onOpenChange={setChooseBranch}>
        <DrawerContent aria-describedby={undefined}>
          <DrawerHeader>
            <DrawerTitle>{t("profile.chooseCashierBranchTitle")}</DrawerTitle>
          </DrawerHeader>
          <DrawerBody className="space-y-2">
            <label htmlFor={branchInputId} className="font-medium">
              {t("branch.label")}
            </label>
            <SelectCombobox
              id={branchInputId}
              placeholder={t("branch.placeholder")}
              disabled={!branches.length}
              options={branches.map(({ id, name }) => ({
                value: id,
                label: name,
              }))}
              value={branchId}
              onChange={setBranchId}
            />
            {!branches.length && (
              <p className="text-muted-foreground">
                {t("profile.noBranchesAvailable")}
              </p>
            )}
          </DrawerBody>
          <DrawerFooter>
            <div className="modal-actions">
              <DrawerClose asChild>
                <Button type="button" variant="outline">
                  {t("common.cancel")}
                </Button>
              </DrawerClose>
              <Button
                type="button"
                disabled={!branches.some(({ id }) => id === branchId)}
                onClick={openCashier}
              >
                {t("profile.openCashier")}
              </Button>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
      <Dialog open={confirmLogout} onOpenChange={setConfirmLogout}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("profile.activeShiftDialog.title")}</DialogTitle>
            <DialogDescription>
              {t("profile.activeShiftDialog.description")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="grid-cols-1!">
            <Button
              type="button"
              variant="outline"
              onClick={() => void logout()}
            >
              {t("profile.activeShiftDialog.logoutWithoutClosing")}
            </Button>
            <Button asChild>
              <Link
                to="/sesi-kas"
                search={{ close: true }}
                onClick={() => setConfirmLogout(false)}
              >
                {t("profile.activeShiftDialog.closeShift")}
              </Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageLayout>
  );
}
