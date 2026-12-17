import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Plus,
  Search,
  SlidersHorizontal,
  UserRound,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { SkeletonGroup, SkeletonRows } from "@/components/ui/skeleton";
import { SkeletonImage } from "@/components/ui/skeleton-image";
import { StatusBadge } from "@/components/ui/status-badge";
import { Input } from "@/components/ui/input";
import {
  Drawer,
  DrawerTrigger,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerFooter,
} from "@/components/ui/drawer";
import { API_BASE_URL } from "@/lib/api";
import {
  getAdminBranch,
  getBranchFilterId,
  isTrialAccount,
  useAuthStore,
} from "@/features/auth/auth-store";
import { AdminBranchSwitcher } from "@/features/auth/admin-branch-drawer";
import { TrialDialog } from "@/features/auth/trial-dialog";
import {
  canManageUsers,
  useUsers,
  userDisplayName,
  type UserRecord,
} from "./users-api";

interface UserFilters {
  status: string;
}
const defaultFilters: UserFilters = {
  status: "all",
};
const hasFilters = (filters: UserFilters) =>
  Object.values(filters).some((value) => value !== "all");

function UserFilterDrawer({
  filters,
  onSave,
}: {
  filters: UserFilters;
  onSave: (value: UserFilters) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(filters);
  const fields = [
    {
      key: "status",
      label: t("users.filter.status"),
      options: [
        { value: "active", label: t("common.active") },
        { value: "noactive", label: t("common.inactive") },
      ],
    },
  ] as const;
  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft({ ...filters });
        setOpen(next);
      }}
    >
      <DrawerTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="relative size-12"
          aria-label={
            hasFilters(filters)
              ? t("users.filter.activeAria")
              : t("users.filter.aria")
          }
        >
          <SlidersHorizontal aria-hidden="true" />
          {hasFilters(filters) && (
            <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-ring" />
          )}
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{t("users.filter.title")}</DrawerTitle>
        </DrawerHeader>
        <DrawerBody className="space-y-5">
          {fields.map(({ key, label, options }) => (
            <fieldset key={key} className="min-w-0 space-y-2">
              <legend className="mb-2 text-sm font-medium">{label}</legend>
              <div className="flex flex-wrap gap-2">
                {[{ value: "all", label: t("common.all") }, ...options].map(
                  (option) => (
                    <Button
                      key={option.value}
                      type="button"
                      size="sm"
                      className="w-fit max-w-full rounded-full px-3 wrap-anywhere whitespace-normal"
                      variant={
                        draft[key] === option.value ? "default" : "outline"
                      }
                      aria-pressed={draft[key] === option.value}
                      onClick={() =>
                        setDraft((current) => ({
                          ...current,
                          [key]: option.value,
                        }))
                      }
                    >
                      {option.label}
                    </Button>
                  ),
                )}
              </div>
            </fieldset>
          ))}
        </DrawerBody>
        <DrawerFooter>
          <div className="modal-actions">
            {hasFilters(draft) && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setDraft({ ...defaultFilters })}
              >
                {t("users.filter.reset")}
              </Button>
            )}
            <Button
              type="button"
              onClick={() => {
                onSave({ ...draft });
                setOpen(false);
              }}
            >
              {t("common.save")}
            </Button>
          </div>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

function UserCard({ user }: { user: UserRecord }) {
  const { t } = useTranslation();
  const image = user.user_foto
    ? new URL(user.user_foto, `${API_BASE_URL.replace(/\/$/, "")}/`).href
    : "";
  return (
    <article className="bento-surface flex items-start gap-3 p-4">
      <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted">
        <SkeletonImage
          src={image}
          alt={t("users.photoAlt", { name: userDisplayName(user) })}
          loading="lazy"
          className="size-full"
          fallback={
            <UserRound
              className="size-6 text-muted-foreground"
              aria-hidden="true"
            />
          }
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h2 className="min-w-0 break-words text-sm font-semibold">
            {userDisplayName(user)}
          </h2>
          <StatusBadge
            tone={user.user_status === "active" ? "ready" : "neutral"}
            className="shrink-0"
          >
            {user.user_status === "active" ? t("common.active") : t("common.inactive")}
          </StatusBadge>
        </div>
        <p className="mt-2 break-words text-xs text-muted-foreground">
          {user.user_store_name ||
            user.user_store_id ||
            t("users.unassignedStore")}
        </p>
        {user.is_cashier && (
          <span className="mt-2 inline-block rounded bg-secondary px-2 py-0.5 text-xs font-medium">
            {t("users.cashierRole")}
          </span>
        )}
      </div>
    </article>
  );
}

export function UsersPage() {
  const { t } = useTranslation();
  const usersQuery = useUsers();
  const branchId = useAuthStore((state) =>
    getBranchFilterId(getAdminBranch(state.session)?.id),
  );
  const canManage = useAuthStore((state) => canManageUsers(state.session?.account));
  const isTrial = useAuthStore((state) => isTrialAccount(state.session?.account));
  const [trialDialogOpen, setTrialDialogOpen] = useState(false);
  const [showTitle, setShowTitle] = useState(true);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ ...defaultFilters });
  useEffect(() => {
    let anchor = Math.max(0, window.scrollY);
    const onScroll = () => {
      const position = Math.max(0, window.scrollY);
      if (position <= 12) {
        setShowTitle(true);
        anchor = position;
        return;
      }
      if (Math.abs(position - anchor) < 8) return;
      setShowTitle(position < anchor);
      anchor = position;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const query = search.trim().toLocaleLowerCase("id-ID");
  const users = (usersQuery.data ?? []).filter(
    (user) =>
      (!branchId ||
        user.user_branch_id === branchId ||
        user.user_branch_id === "all") &&
      (filters.status === "all" || user.user_status === filters.status) &&
      (!query ||
        [
          user.user_fullname,
          user.user_id,
          user.user_username,
          user.user_store_name,
          user.user_level,
        ].some((value) => value?.toLocaleLowerCase("id-ID").includes(query))),
  );
  return (
    <>
      <header className="users-toolbar fixed inset-x-0 top-0 z-20 border-b bg-background pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
        <div
          className={cn(
            "grid transition-[grid-template-rows] duration-200 motion-reduce:transition-none",
            showTitle ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
          )}
        >
          <div className="overflow-hidden" inert={!showTitle}>
            <div className="page-gutter flex h-12 items-center gap-2">
              <Button asChild type="button" variant="ghost" size="icon">
                <Link to="/profil" aria-label={t("users.backToProfile")}>
                  <ArrowLeft aria-hidden="true" />
                </Link>
              </Button>
              <h1 className="min-w-0 flex-1 truncate text-lg font-semibold tracking-tight">
                {t("users.title")} {usersQuery.isSuccess && `(${users.length})`}
              </h1>
              <div className="min-w-0 max-w-[45%] empty:hidden">
                <AdminBranchSwitcher />
              </div>
            </div>
          </div>
        </div>
        <div className="page-gutter flex gap-2 py-3">
          <Input
            type="search"
            aria-label={t("users.searchAria")}
            placeholder={t("users.searchPlaceholder")}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <UserFilterDrawer filters={filters} onSave={setFilters} />
          {canManage && isTrial && (
            <Button type="button" size="icon" className="size-12" aria-label={t("users.addTitle")} title={t("users.addTitle")}
              onClick={() => setTrialDialogOpen(true)}>
              <Plus aria-hidden="true" />
            </Button>
          )}
          {canManage && !isTrial && (
            <Button asChild size="icon" className="size-12">
              <Link to="/users/tambah" aria-label={t("users.addTitle")} title={t("users.addTitle")}>
                <Plus aria-hidden="true" />
              </Link>
            </Button>
          )}
        </div>
      </header>
      <main
        id="main-content"
        className="page-gutter min-w-0 flex-1 pt-[calc(121px+env(safe-area-inset-top)+1rem)] pb-6"
      >
        {usersQuery.isPending && (
          <SkeletonGroup label={t("users.loadingList")}>
            <SkeletonRows rows={4} media="avatar" className="gap-3" />
          </SkeletonGroup>
        )}
        {!usersQuery.isPending && usersQuery.isError && (
          <div className="space-y-3">
            <p role="alert">{t("users.loadListError")}</p>
            <Button
              type="button"
              variant="outline"
              loading={usersQuery.isFetching}
              onClick={() => void usersQuery.refetch()}
            >
              {t("common.retry")}
            </Button>
          </div>
        )}
        {usersQuery.isSuccess && users.length > 0 && (
          <ul className="space-y-3">
            {users.map((user) => (
              <li key={user.user_id}>
                <Link
                  to="/users/$userId"
                  params={{ userId: user.user_id }}
                  className="block rounded-2xl outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={t("users.detailAria", { name: userDisplayName(user) })}
                >
                  <UserCard user={user} />
                </Link>
              </li>
            ))}
          </ul>
        )}
        {!usersQuery.isPending && !usersQuery.isError && !users.length && (
          <div className="space-y-3 py-16 text-center">
            <Search
              className="mx-auto size-7 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-sm text-muted-foreground">
              {t("users.emptySearch")}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearch("");
                setFilters({ ...defaultFilters });
              }}
            >
              {t("users.resetSearch")}
            </Button>
          </div>
        )}
      </main>
      <TrialDialog open={trialDialogOpen} onClose={() => setTrialDialogOpen(false)} reason="add-user" />
    </>
  );
}
