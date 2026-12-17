import {
  createRootRouteWithContext,
  Link,
  Outlet,
  redirect,
  useLocation,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getAdminBranch, getAuthSession, hasTrialEnded, isAdminAccount, isAdminMode, isCashierEventLevel, isTrialAccount, useAuthStore } from '@/features/auth/auth-store';
import { AdminBranchSelection } from '@/features/auth/admin-branch-drawer';
import { TrialDialog } from '@/features/auth/trial-dialog';
import { SubscriptionReminder } from '@/features/auth/subscription-reminder';
import { refreshAuthSession } from '@/lib/api';
import type { QueryClient } from "@tanstack/react-query";
import { MobileLayout } from "../components/mobile-layout";
import { Button } from "../components/ui/button";

const authRoutes = new Set(['/login', '/daftar', '/lupa-password', '/verifikasi-password'])
const renewalDismissalKey = 'kasirv2.dismissed-renewals'
const profileRoutes = new Set(['/profil', '/profil_/edit', '/profil_/ganti-password'])
const cashierRoutes = new Set([
  ...profileRoutes,
  '/',
  '/order',
  '/cart',
  '/sesi-kas',
  '/penjualan',
  '/stok',
  '/payment/$orderId',
])

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    beforeLoad: ({ location, matches }) => {
      const searchParams = new URLSearchParams(location.searchStr)
      if (searchParams.get('action') === 'reset-password') {
        const token = searchParams.get('token')?.trim() ?? ''
        throw redirect({ to: '/verifikasi-password', search: { token }, replace: true })
      }
      if (authRoutes.has(location.pathname.replace(/\/+$/, ''))) return

      const check = () => {
        const session = getAuthSession()
        if (!session) {
          throw redirect({ to: '/login', search: { redirect: location.href }, replace: true })
        }

        const isCashier = isCashierEventLevel(session.account.event_level)
        if (!isCashier && isAdminAccount(session.account)) return

        const routeId = matches.at(-1)?.routeId
        const allowedRoutes = isCashier ? cashierRoutes : profileRoutes
        if (!routeId || !allowedRoutes.has(routeId)) {
          throw redirect({ to: isCashier ? '/' : '/profil', replace: true })
        }
      }
      const refresh = refreshAuthSession()
      return refresh ? refresh.then(check, check) : check()
    },
    component: RootLayout,
    notFoundComponent: RootNotFound,
    errorComponent: RootError,
  },
);

function RootNotFound() {
  const { t } = useTranslation();
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
      <Link to="/" className="text-link underline">
        {t('common.backToHome')}
      </Link>
    </main>
  );
}

function RootError({ reset }: { reset: () => void }) {
  const { t } = useTranslation();
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
      <h1 className="text-3xl font-semibold">{t('common.pageLoadError')}</h1>
      <Button type="button" onClick={reset}>
        {t('common.retry')}
      </Button>
      <Link to="/" className="text-link underline">
        {t('common.backToHome')}
      </Link>
    </main>
  );
}

function RootLayout() {
  const isAuthPage = useLocation({ select: (location) => authRoutes.has(location.pathname.replace(/\/+$/, '')) })
  const isSubscription = useLocation({ select: (location) => location.pathname.replace(/\/+$/, '') === '/langganan' })
  const isPayment = useRouterState({
    select: (state) => state.matches.some((match) => match.routeId === '/payment/$orderId'),
  })
  const session = useAuthStore((state) => state.session)
  const showTrialLimit = useAuthStore((state) => state.showTrialLimitAfterLogin)
  const dismissTrialLimit = useAuthStore((state) => state.dismissTrialLimitAfterLogin)
  const [dismissedRenewals, setDismissedRenewals] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(renewalDismissalKey) ?? '[]')
      return Array.isArray(saved) ? saved.filter((key): key is string => typeof key === 'string') : []
    } catch {
      return []
    }
  })
  useEffect(() => {
    if (!session) return
    const check = () => { void refreshAuthSession()?.catch(() => undefined) }
    const timer = window.setInterval(check, 30_000)
    window.addEventListener('focus', check)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', check) }
  }, [session])
  if (isAuthPage) return <Outlet />
  if (!session) return null
  const needsBranch = !isSubscription && isAdminMode(session) && !getAdminBranch(session)
  const license = session.account.license
  const daysLeft = license?.days_left
  const trial = isTrialAccount(session.account)
  const trialEnded = hasTrialEnded(session.account)
  const subscriptionExpired = !trial && Boolean(license) &&
    (license?.is_active === false || license?.status === 'expired' || (daysLeft != null && daysLeft < 0))
  const subscriptionExpiring = !trial && !subscriptionExpired && license?.has_license && license.is_active &&
    daysLeft != null && daysLeft >= 0 && daysLeft < 7
  let renewalKey = JSON.stringify([session.account.event_id, license?.expires_at])
  if (trialEnded) {
    renewalKey = JSON.stringify([session.account.event_id, session.account.account_id, 'trial'])
  } else if (subscriptionExpired) {
    renewalKey = JSON.stringify([session.account.event_id, license?.expires_at, 'expired'])
  }
  const showRenewal = (trialEnded || subscriptionExpired || subscriptionExpiring) && !dismissedRenewals.includes(renewalKey)

  function dismissRenewal() {
    const dismissed = [...dismissedRenewals, renewalKey]
    setDismissedRenewals(dismissed)
    try { localStorage.setItem(renewalDismissalKey, JSON.stringify(dismissed)) } catch { /* Keep the dismissal in memory. */ }
  }
  return (
    <MobileLayout
      showBottomNav={!isPayment && !needsBranch}
      banner={showRenewal && <SubscriptionReminder trialEnded={trialEnded} expired={subscriptionExpired} daysLeft={daysLeft} canRenew={isAdminAccount(session.account)} onDismiss={dismissRenewal} />}
    >
      {needsBranch && !showTrialLimit && <AdminBranchSelection key={session.account.account_id} account={session.account} />}
      {!needsBranch && <Outlet />}
      <TrialDialog open={showTrialLimit} onClose={dismissTrialLimit} reason="limit" />
    </MobileLayout>
  )
}
