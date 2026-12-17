import { X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

export function SubscriptionReminder({ trialEnded, expired, daysLeft, canRenew, onDismiss }: {
  trialEnded: boolean;
  expired?: boolean;
  daysLeft?: number;
  canRenew: boolean;
  onDismiss: () => void;
}) {
  const { t } = useTranslation();
  let title = t("subscription.reminder.expiringTitle");
  let message = daysLeft === 0
    ? t("subscription.reminder.expiresToday")
    : t("subscription.reminder.daysLeft", { count: daysLeft });
  if (trialEnded) {
    title = t("subscription.reminder.trialEndedTitle");
    message = canRenew
      ? t("subscription.reminder.trialEndedAdmin")
      : t("subscription.reminder.trialEndedStaff");
  } else if (expired) {
    title = t("subscription.reminder.expiredTitle");
    message = canRenew
      ? t("subscription.reminder.expiredAdmin")
      : t("subscription.reminder.expiredStaff");
  }
  return (
    <aside aria-label={t("subscription.reminder.aria")} className="bg-background pt-[env(safe-area-inset-top)]">
      <div className="page-gutter py-2">
        <div className="min-w-0 overflow-hidden rounded-2xl bg-yellow-200 text-yellow-950 dark:bg-yellow-300 dark:text-yellow-950">
          <div className="flex items-start justify-between gap-3 px-4 pt-3 pb-2">
            <div className="min-w-0 self-center">
              <h2 className="text-sm leading-snug font-semibold">
                {title}
              </h2>
              <p className="mt-1 text-xs">{message}</p>
            </div>
            <Button type="button" variant="ghost" size="icon-sm" className="shrink-0 hover:bg-yellow-950/10 hover:text-yellow-950 dark:hover:bg-yellow-950/10 dark:hover:text-yellow-950" aria-label={t("subscription.reminder.dismissAria")} onClick={onDismiss}>
              <X aria-hidden="true" />
            </Button>
          </div>
          {canRenew && (
            <div className="px-4 pb-3">
              <Button asChild variant="secondary" size="sm" className="bg-yellow-950/10 text-yellow-950 hover:bg-yellow-950/20">
                <Link to="/langganan">{trialEnded ? t("subscription.reminder.choosePlan") : t("subscription.reminder.renew")}</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
