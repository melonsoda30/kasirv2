import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { FormEvent } from "react";
import {
  createFileRoute,
  Link,
  redirect,
  useNavigate,
} from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { cn } from "cn";
import {
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Globe,
  LockKeyhole,
  UserRound,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  getAuthSession,
  safeRedirect,
  useAuthStore,
} from "@/features/auth/auth-store";
import { login, loginError } from "@/features/auth/login";
import { LoginBrand } from "@/features/auth/login-brand";
import { refreshAuthSession } from "@/lib/api";
import {
  SUPPORTED_LANGUAGES,
  getCurrentLanguage,
  setAppLanguage,
  type AppLanguage,
} from "@/lib/i18n";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>) => ({
    redirect: safeRedirect(search.redirect),
  }),
  beforeLoad: ({ search }) => {
    const check = () => {
      if (getAuthSession())
        throw redirect({ href: safeRedirect(search.redirect), replace: true });
    };
    const refresh = refreshAuthSession();
    return refresh ? refresh.then(check, check) : check();
  },
  component: LoginPage,
});

function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const languageMenuRef = useRef<HTMLDivElement>(null);
  const currentLanguage = getCurrentLanguage();
  const currentLanguageLabel =
    SUPPORTED_LANGUAGES.find((item) => item.value === currentLanguage)?.label ??
    "Indonesia";
console.log('TEST DEPLOY GITHUB ACTIONS')
  useEffect(() => {
    if (!languageMenuOpen) return;
    function handlePointerDown(event: MouseEvent) {
      if (
        languageMenuRef.current &&
        !languageMenuRef.current.contains(event.target as Node)
      ) {
        setLanguageMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setLanguageMenuOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [languageMenuOpen]);

  function changeLanguage(language: AppLanguage) {
    setLanguageMenuOpen(false);
    if (language === currentLanguage) return;
    void setAppLanguage(language);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !username.trim() || !password) return;
    setBusy(true);
    try {
      const session = await login(username, password, remember);
      useAuthStore.getState().setSession(session);
      setPassword("");
      await navigate({ href: safeRedirect(search.redirect), replace: true });
    } catch (cause) {
      toast.error(loginError(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main
      id="main-content"
      className="page-gutter grid min-h-dvh place-items-center bg-background pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-foreground"
    >
      <div className="w-full max-w-sm">
        <div className="mb-[clamp(2.25rem,9dvh,4.5rem)] flex items-center justify-between gap-3">
          <LoginBrand />
          <div ref={languageMenuRef} className="relative shrink-0">
            <button
              type="button"
              disabled={busy}
              aria-haspopup="listbox"
              aria-expanded={languageMenuOpen}
              aria-label={t("login.languageLabel")}
              onClick={() => setLanguageMenuOpen((open) => !open)}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full border border-border/80 bg-card px-3 text-xs font-medium text-foreground shadow-xs transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
                languageMenuOpen && "bg-muted/70",
              )}
            >
              <Globe
                aria-hidden="true"
                className="size-3.5 text-muted-foreground"
              />
              <span>{currentLanguageLabel}</span>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "size-3.5 text-muted-foreground transition-transform duration-150",
                  languageMenuOpen && "rotate-180",
                )}
              />
            </button>
            {languageMenuOpen && (
              <div
                role="listbox"
                aria-label={t("login.languageLabel")}
                className="absolute right-0 z-20 mt-2 w-40 overflow-hidden rounded-2xl border border-border bg-card p-1 shadow-lg"
              >
                {SUPPORTED_LANGUAGES.map(({ value, label }) => {
                  const selected = currentLanguage === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => changeLanguage(value)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selected
                          ? "bg-muted/80 font-semibold text-foreground"
                          : "font-medium text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span className="truncate">{label}</span>
                      {selected ? (
                        <Check
                          aria-hidden="true"
                          className="size-3.5 shrink-0 text-link"
                        />
                      ) : (
                        <span className="text-[10px] font-medium text-muted-foreground/70 uppercase">
                          {value}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        <header className="mb-5 space-y-2">
          <h1 className="text-[2rem] leading-tight font-bold tracking-tight text-link">
            <span lang="en" className="motion-safe:sr-only">
              Hello,
            </span>
            <span
              aria-hidden="true"
              className="hidden h-[1lh] overflow-hidden motion-safe:block"
            >
              <span className="block animate-[login-greeting_9s_ease-in-out_infinite] whitespace-nowrap">
                <span lang="en" className="block">
                  Hello,
                </span>
                <span lang="ja" className="block">
                  こんにちは,
                </span>
                <span lang="zh" className="block">
                  您好,
                </span>
                <span lang="en" className="block">
                  Hello,
                </span>
              </span>
            </span>
          </h1>
          <p className="text-sm text-muted-foreground">{t("login.subtitle")}</p>
        </header>
        <form onSubmit={submit} className="space-y-4" aria-busy={busy}>
          <div className="space-y-2">
            <label htmlFor="username" className="block text-sm font-medium">
              {t("login.usernameLabel")}
            </label>
            <div className="relative">
              <UserRound
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 size-8 -translate-y-1/2 rounded-lg border border-border bg-card p-1.5 text-muted-foreground"
              />
              <Input
                id="username"
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                disabled={busy}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder={t("login.usernamePlaceholder")}
                className="h-13 rounded-xl border-border bg-muted/50 pl-13"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="password" className="block text-sm font-medium">
              {t("login.passwordLabel")}
            </label>
            <div className="relative">
              <LockKeyhole
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 size-8 -translate-y-1/2 rounded-lg border border-border bg-card p-1.5 text-muted-foreground"
              />
              <Input
                id="password"
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                required
                disabled={busy}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                className="h-13 rounded-xl border-border bg-muted/50 pr-12 pl-13"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                disabled={busy}
                onClick={() => setVisible((value) => !value)}
                className="absolute top-1/2 right-1.5 size-10 -translate-y-1/2 text-muted-foreground"
                aria-label={
                  visible ? t("login.hidePassword") : t("login.showPassword")
                }
                aria-pressed={visible}
              >
                {visible ? (
                  <EyeOff aria-hidden="true" />
                ) : (
                  <Eye aria-hidden="true" />
                )}
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm has-disabled:cursor-not-allowed has-disabled:opacity-50">
              <Checkbox
                name="rememberme"
                checked={remember}
                disabled={busy}
                onChange={(event) => setRemember(event.target.checked)}
              />
              {t("login.rememberMe")}
            </label>
            <Link
              to="/lupa-password"
              className="text-sm font-medium text-link underline underline-offset-4"
            >
              {t("login.forgotPassword")}
            </Link>
          </div>
          <Button
            type="submit"
            size="lg"
            loading={busy}
            disabled={!username.trim() || !password}
            className="w-full rounded-xl font-semibold"
          >
            {busy ? t("login.submitting") : t("login.submit")}
          </Button>
        </form>
        <p className="mt-5 text-center text-sm text-muted-foreground">
          {t("login.noAccount")}{" "}
          <Link
            to="/daftar"
            className="font-semibold text-link underline underline-offset-4"
          >
            {t("login.register")}
          </Link>
        </p>
      </div>
    </main>
  );
}
