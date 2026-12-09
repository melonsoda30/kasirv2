import { createFileRoute, redirect } from "@tanstack/react-router";
import { getAuthSession, isAdminAccount, useAuthStore } from "@/features/auth/auth-store";
import { SubscriptionPage } from "@/features/auth/subscription-page";

export const Route = createFileRoute("/langganan")({
  beforeLoad: () => {
    if (!isAdminAccount(getAuthSession()?.account)) {
      throw redirect({ to: "/profil", replace: true });
    }
  },
  component: SubscriptionRoute,
});

function SubscriptionRoute() {
  const account = useAuthStore((state) => state.session?.account);
  const sessionVersion = useAuthStore((state) => state.sessionVersion);
  if (!account || !isAdminAccount(account)) return null;

  return <SubscriptionPage key={JSON.stringify([account.event_id, account.account_id, sessionVersion])} account={account} sessionVersion={sessionVersion} />;
}
