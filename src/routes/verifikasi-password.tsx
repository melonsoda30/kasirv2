import { useState } from "react";
import type { FormEvent } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getAuthSession } from "@/features/auth/auth-store";
import { LoginBrand } from "@/features/auth/login-brand";
import {
  confirmPasswordReset,
  passwordResetError,
} from "@/features/auth/password-reset-api";
import { refreshAuthSession } from "@/lib/api";

export const Route = createFileRoute("/verifikasi-password")({
  validateSearch: (search: Record<string, unknown>) => {
    const rawToken =
      typeof search.token === "string"
        ? search.token
        : typeof search.code === "string"
          ? search.code
          : "";
    return {
      token: rawToken.trim(),
    };
  },
  beforeLoad: () => {
    const check = () => {
      if (getAuthSession()) {
        throw redirect({ to: "/", replace: true });
      }
    };
    const refresh = refreshAuthSession();
    return refresh ? refresh.then(check, check) : check();
  },
  component: VerifyPasswordPage,
});

function VerifyPasswordPage() {
  const { token } = Route.useSearch();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !token) return;
    setError("");

    if (password.length < 8) {
      setError("Password baru minimal 8 karakter.");
      return;
    }
    if (password !== confirmation) {
      setError("Konfirmasi password baru tidak cocok.");
      return;
    }

    setBusy(true);
    try {
      const message = await confirmPasswordReset(token, password);
      setPassword("");
      setConfirmation("");
      setDoneMessage(message);
      toast.success(message);
    } catch (cause) {
      const message = passwordResetError(
        cause,
        "Gagal menyimpan password baru.",
      );
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  const missingToken = !token && !doneMessage;
  const showForm = Boolean(token) && !doneMessage;

  return (
    <main
      id="main-content"
      className="page-gutter grid min-h-dvh place-items-center bg-background pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-foreground"
    >
      <div className="w-full max-w-sm">
        <div className="mb-[clamp(2.25rem,9dvh,4.5rem)]">
          <LoginBrand />
        </div>

        <header className="mb-5 space-y-2">
          <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight text-link">
            Verifikasi password baru
          </h1>
          <p className="text-sm text-muted-foreground">
            Atur password baru untuk akun Anda menggunakan tautan reset yang
            dikirim ke email.
          </p>
        </header>

        {missingToken && (
          <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <AlertCircle
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-destructive"
              />
              <div className="space-y-1">
                <h2 className="text-sm font-semibold">
                  Token verifikasi tidak ditemukan
                </h2>
                <p className="text-sm text-muted-foreground">
                  Tautan reset password tidak lengkap atau tidak valid. Silakan
                  ajukan permintaan reset password baru.
                </p>
              </div>
            </div>

            <Button
              asChild
              size="lg"
              className="w-full rounded-xl font-semibold"
            >
              <Link to="/lupa-password">Minta tautan reset baru</Link>
            </Button>
          </section>
        )}

        {showForm && (
          <form onSubmit={submit} className="space-y-4" aria-busy={busy}>
            <div className="space-y-2">
              <label
                htmlFor="new-password"
                className="block text-sm font-medium"
              >
                Password baru
              </label>
              <div className="relative">
                <LockKeyhole
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-2.5 size-8 -translate-y-1/2 rounded-lg border border-border bg-card p-1.5 text-muted-foreground"
                />
                <Input
                  id="new-password"
                  name="new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  disabled={busy}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="h-13 rounded-xl border-border bg-muted/50 pr-12 pl-13"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  disabled={busy}
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute top-1/2 right-1.5 size-10 -translate-y-1/2 text-muted-foreground"
                  aria-label={
                    showPassword
                      ? "Sembunyikan password baru"
                      : "Tampilkan password baru"
                  }
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" />
                  ) : (
                    <Eye aria-hidden="true" />
                  )}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="confirm-password"
                className="block text-sm font-medium"
              >
                Konfirmasi password baru
              </label>
              <div className="relative">
                <LockKeyhole
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-2.5 size-8 -translate-y-1/2 rounded-lg border border-border bg-card p-1.5 text-muted-foreground"
                />
                <Input
                  id="confirm-password"
                  name="confirm-password"
                  type={showConfirmation ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  disabled={busy}
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  placeholder="Ulangi password baru"
                  className="h-13 rounded-xl border-border bg-muted/50 pr-12 pl-13"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  disabled={busy}
                  onClick={() => setShowConfirmation((value) => !value)}
                  className="absolute top-1/2 right-1.5 size-10 -translate-y-1/2 text-muted-foreground"
                  aria-label={
                    showConfirmation
                      ? "Sembunyikan konfirmasi password"
                      : "Tampilkan konfirmasi password"
                  }
                  aria-pressed={showConfirmation}
                >
                  {showConfirmation ? (
                    <EyeOff aria-hidden="true" />
                  ) : (
                    <Eye aria-hidden="true" />
                  )}
                </Button>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              loading={busy}
              disabled={!password || !confirmation}
              className="w-full rounded-xl font-semibold"
            >
              {busy ? "Menyimpan…" : "Simpan password baru"}
            </Button>
          </form>
        )}

        {doneMessage && (
          <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <CheckCircle2
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-emerald-600"
              />
              <div className="space-y-1">
                <h2 className="text-sm font-semibold">
                  Password berhasil diperbarui
                </h2>
                <p className="text-sm text-muted-foreground">{doneMessage}</p>
              </div>
            </div>

            <Button
              asChild
              size="lg"
              className="w-full rounded-xl font-semibold"
            >
              <Link to="/login" search={{ redirect: "/" }}>
                Masuk sekarang
              </Link>
            </Button>
          </section>
        )}

        <p className="mt-5 text-center text-sm text-muted-foreground">
          <Link
            to="/login"
            search={{ redirect: "/" }}
            className="inline-flex items-center gap-1.5 font-semibold text-link underline underline-offset-4"
          >
            Kembali ke Login
          </Link>
        </p>
      </div>
    </main>
  );
}
