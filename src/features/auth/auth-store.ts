import { create } from 'zustand'

export interface Branch {
  id: string
  name: string
  address?: string | null
}

export interface AccountLicense {
  status: string
  status_label: string
  is_active: boolean
  read_only: boolean
  expiring_soon: boolean
  expires_at: string | null
  days_left: number
  warn_days: number
  has_license: boolean
  plan_code?: string
  plan_name?: string
  trial: {
    is_trial: boolean
    limit: number
    used: number
    left?: number
    limit_reached: boolean
    days_limit?: number
  }
}

export interface Account {
  account_img: string
  account_img_version?: number
  account_username: string
  account_fullname: string
  account_email: string
  account_phone: string
  account_address: string
  account_id: string
  account_level?: string
  account_role?: string
  account_language?: string
  license?: Partial<Omit<AccountLicense, 'trial'>> & Pick<AccountLicense, 'trial'>
  store?: {
    id: string; name: string; city: string; address: string; all_branches: boolean
    branch_id?: string
    branches: Branch[] | { id: string; name: string[] }
  }
  event_id: string
  event_level: string
  event_location: string
  event_shift: string
}

export type SessionLicense = Partial<Omit<AccountLicense, 'days_left' | 'trial'>> & Partial<AccountLicense['trial']> & {
  days_left?: number | null
  trial?: AccountLicense['trial']
  plan?: { code: string; name: string; duration_months: number; is_trial: boolean } | null
  license_key?: string | null
  payment_url?: string | null
}

export function normalizeSessionLicense({ plan, trial, is_trial, limit, used, left, limit_reached, days_limit, days_left, ...license }: SessionLicense): NonNullable<Account['license']> {
  const trialLimit = limit ?? trial?.limit
  const trialUsed = used ?? trial?.used
  const trialDays = days_limit ?? trial?.days_limit
  return {
    ...license,
    ...(days_left == null ? {} : { days_left }),
    ...(plan && {
      plan_code: plan.code || license.plan_code,
      plan_name: plan.name || license.plan_name,
    }),
    trial: {
      is_trial: is_trial ?? trial?.is_trial ?? plan?.is_trial ?? (license.status === 'trial'),
      limit: trialLimit ?? 0,
      used: trialUsed ?? 0,
      left: left ?? trial?.left ?? (trialLimit !== undefined && trialUsed !== undefined ? Math.max(0, trialLimit - trialUsed) : undefined),
      limit_reached: limit_reached ?? trial?.limit_reached ?? false,
      ...(trialDays === undefined ? {} : { days_limit: trialDays }),
    },
  }
}

export function isTrialAccount(account: Account | undefined) {
  return account?.license?.trial?.is_trial === true
}

export function hasReachedTrialLimit(account: Pick<Account, 'license'> | undefined) {
  const trial = account?.license?.trial
  return trial?.is_trial === true && (trial.left === 0 || trial.limit_reached === true)
}

export function hasTrialEnded(account: Account | undefined) {
  const license = account?.license
  if (!license?.trial?.is_trial) return false
  return hasReachedTrialLimit(account) || license.is_active === false || license.status === 'expired' ||
    (license.days_left != null && license.days_left < 0)
}

export function getAccountBranches(store: Account['store']): Branch[] {
  const branches = store?.branches
  if (Array.isArray(branches)) return branches
  return (branches?.name ?? []).map((id) => ({ id, name: id }))
}

export function isAdminAccount(account: Account | undefined) {
  const role = account?.account_role?.trim().toLowerCase()
  if (role) return role === 'admin' || role === 'administrator'
  return (account?.event_level || account?.account_level || '').toLowerCase().includes('admin')
}

export function isCashierEventLevel(eventLevel: string | undefined) {
  return eventLevel?.trim().toLowerCase() === 'kasir'
}

export interface AuthSession {
  account: Account
  adminBranchId?: string
  cashierBranchId?: string
  token: string
  expiresAt: number
  remainingDays?: number
  sessionId?: string
  refresh?: { token: string; expiresAt: number }
}

export function usesCashierMode(session: AuthSession | null) {
  return isCashierEventLevel(session?.account.event_level) || !!getCashierBranch(session)
}

export function getCashierBranches(store: Account['store']) {
  return getAccountBranches(store).filter(({ id }) =>
    id && id !== 'all' && (store?.all_branches || id === store?.branch_id))
}

export function getCashierBranch(session: AuthSession | null) {
  if (!session?.cashierBranchId || !isAdminAccount(session.account)) return undefined
  return getCashierBranches(session.account.store).find(({ id }) => id === session.cashierBranchId)
}

export function isAdminMode(session: AuthSession | null) {
  return !!session && isAdminAccount(session.account) && !usesCashierMode(session)
}

const allBranches: Branch = { id: 'all', name: 'Semua cabang' }

export function getBranchFilterId(branchId?: string) {
  const id = branchId?.trim()
  return id && id !== allBranches.id ? id : undefined
}

export function getAdminBranches(account: Account) {
  const branches = getCashierBranches(account.store)
  const branchId = getBranchFilterId(account.store?.branch_id)
  if (!branches.length && branchId) branches.push({ id: branchId, name: branchId })
  return account.store?.all_branches === true ? [allBranches, ...branches] : branches
}

export function getAdminBranch(session: AuthSession | null) {
  if (!session?.adminBranchId || !isAdminMode(session)) return undefined
  return getAdminBranches(session.account).find(({ id }) => id === session.adminBranchId)
}

function adminBranchPreferenceKey(account: Account) {
  return `kasirv2.admin-branch:${JSON.stringify([account.account_id || account.account_username, account.store?.id ?? account.event_id])}`
}

export function getSuggestedAdminBranch(account: Account) {
  const branches = getAdminBranches(account)
  let previous: string | null = null
  try { previous = localStorage.getItem(adminBranchPreferenceKey(account)) } catch { /* Use the account default. */ }
  return branches.find(({ id }) => id === previous) ?? branches.find(({ id }) => id === account.store?.branch_id) ??
    (branches.length === 1 ? branches[0] : undefined)
}

const key = 'kasirv2.auth'

export function renewalStorageKey(account: Pick<Account, 'event_id' | 'account_id'>) {
  return JSON.stringify(['kasirv2.renewal', account.event_id, account.account_id])
}

export function hasValidRefreshToken(session: AuthSession) {
  return typeof session.refresh?.token === 'string' && !!session.refresh.token && session.refresh.expiresAt > Date.now()
}

function isSessionValid(session: AuthSession) {
  return session.expiresAt > Date.now() || hasValidRefreshToken(session)
}

function readSession(): AuthSession | null {
  try {
    for (const storage of [localStorage, sessionStorage]) {
      const raw = storage.getItem(key)
      if (!raw) continue
      let session: (Omit<AuthSession, 'account'> & { account: Omit<Account, 'license'> & { license?: SessionLicense } }) | null = null
      try { session = JSON.parse(raw) } catch { /* Discard invalid stored data. */ }
      if (typeof session?.token === 'string' && session.token && typeof session.expiresAt === 'number' &&
          typeof session.account?.account_username === 'string') {
        const { license, ...account } = session.account
        const restored = { ...session, account: { ...account, ...(license && { license: normalizeSessionLicense(license) }) } }
        if (isSessionValid(restored)) {
          if (storage === sessionStorage) localStorage.setItem(key, JSON.stringify(restored))
          try { sessionStorage.removeItem(key) } catch { /* The session is already persistent. */ }
          return restored
        }
      }
      storage.removeItem(key)
    }
  } catch { /* An unavailable storage requires login. */ }
  return null
}

export const useAuthStore = create<{
  session: AuthSession | null
  sessionVersion: number
  showTrialLimitAfterLogin: boolean
  dismissTrialLimitAfterLogin: () => void
  setSession: (session: AuthSession) => void
  setAdminBranch: (branchId: string) => boolean
  setCashierBranch: (branchId?: string) => boolean
  replaceSessionTokens: (previousToken: string, tokens: Omit<AuthSession, 'account' | 'adminBranchId' | 'cashierBranchId'>, account?: Account) => boolean
  clearSession: () => void
  updateAccount: (account: Partial<Account>) => void
}>((set, get) => ({
  session: readSession(),
  sessionVersion: 0,
  showTrialLimitAfterLogin: false,
  dismissTrialLimitAfterLogin: () => set({ showTrialLimitAfterLogin: false }),
  updateAccount: (account) => {
    const current = get().session
    if (!current) return
    const session = { ...current, account: { ...current.account, ...account } }
    localStorage.setItem(key, JSON.stringify(session))
    set({ session })
  },
  setSession: (session) => {
    // Storage must succeed before treating login as complete.
    sessionStorage.removeItem(key)
    localStorage.setItem(key, JSON.stringify(session))
    set(({ sessionVersion }) => ({
      session,
      sessionVersion: sessionVersion + 1,
      showTrialLimitAfterLogin: hasReachedTrialLimit(session.account),
    }))
  },
  setAdminBranch: (branchId) => {
    const current = get().session
    if (!current || !isAdminMode(current) || !getAdminBranches(current.account).some(({ id }) => id === branchId)) return false
    const session = { ...current, adminBranchId: branchId }
    try {
      localStorage.setItem(key, JSON.stringify(session))
    } catch { /* Keep the selection in memory when session storage is unavailable. */ }
    try { localStorage.setItem(adminBranchPreferenceKey(current.account), branchId) } catch { /* Preferences are optional. */ }
    set({ session })
    return true
  },
  setCashierBranch: (branchId) => {
    const current = get().session
    if (!current || !isAdminAccount(current.account)) return false
    const session = { ...current, cashierBranchId: branchId }
    if (branchId !== undefined && !getCashierBranch(session)) return false
    try {
      localStorage.setItem(key, JSON.stringify(session))
    } catch { /* Keep the current mode if storage is unavailable. */ }
    set({ session })
    return true
  },
  replaceSessionTokens: (previousToken, tokens, account) => {
    const current = get().session
    if (!current || current.token !== previousToken) return false
    const session = { ...current, ...tokens, account: account ?? current.account }
    if (account) {
      const sameStore = (account.store?.id ?? account.event_id) === (current.account.store?.id ?? current.account.event_id)
      const previousLicense = current.account.license
      const nextLicense = account.license
      if (sameStore && previousLicense) {
        if (!nextLicense) session.account = { ...account, license: previousLicense }
        if (nextLicense?.expires_at && nextLicense.expires_at === previousLicense.expires_at &&
            previousLicense.plan_code && !nextLicense.plan_code && !nextLicense.trial?.is_trial) {
          session.account = {
            ...account,
            license: { ...nextLicense, plan_code: previousLicense.plan_code, plan_name: nextLicense.plan_name ?? previousLicense.plan_name },
          }
        }
      }
      if (account.account_img === current.account.account_img && current.account.account_img_version !== undefined) {
        session.account = { ...session.account, account_img_version: current.account.account_img_version }
      }
      if (!sameStore || !isAdminAccount(account) || !getAdminBranches(account).some(({ id }) => id === session.adminBranchId)) {
        delete session.adminBranchId
      }
      if (!sameStore || !getCashierBranch(session)) delete session.cashierBranchId
    }
    localStorage.setItem(key, JSON.stringify(session))
    set({ session })
    return true
  },
  clearSession: () => {
    const account = get().session?.account
    if (account) {
      try { sessionStorage.removeItem(renewalStorageKey(account)) } catch { /* Still clear the in-memory session. */ }
    }
    for (const storage of [localStorage, sessionStorage]) {
      try { storage.removeItem(key) } catch { /* Still clear the in-memory session. */ }
    }
    set(({ sessionVersion }) => ({ session: null, sessionVersion: sessionVersion + 1, showTrialLimitAfterLogin: false }))
  },
}))

export function getAuthSession() {
  const { session, clearSession } = useAuthStore.getState()
  if (session && !isSessionValid(session)) {
    clearSession()
    return null
  }
  return session
}

export function safeRedirect(value: unknown) {
  if (typeof value !== 'string' || !value.startsWith('/') ||
      value.startsWith('//') || [...value].some((character) => character <= ' ' || character === '\\')) return '/'
  try {
    const url = new URL(value, 'https://kasir.invalid')
    if (url.origin !== 'https://kasir.invalid' || url.pathname.replace(/\/+$/, '') === '/login') return '/'
    return `${url.pathname}${url.search}${url.hash}`
  } catch { return '/' }
}
