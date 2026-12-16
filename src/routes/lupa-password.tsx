import { useState } from "react";
import type { FormEvent } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { toast } from "sonner";
import { CheckCircle2, Mail } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getAuthSession } from "@/features/auth/auth-store";
import { LoginBrand } from "@/features/auth/login-brand";
import {
  passwordResetError,
  requestPasswordReset,
} from "@/features/auth/password-reset-api";
import { refreshAuthSession } from "@/lib/api";

export const Route = createFileRoute("/lupa-password")({
  beforeLoad: () => {
    const check = () => {
      if (getAuthSession()) {
        throw redirect({ to: "/", replace: true });
      }
    };
    const refresh = refreshAuthSession();
    return refresh ? refresh.then(check, check) : check();
  },
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !email.trim()) return;
    setBusy(true);
    try {
      const message = await requestPasswordReset(email);
      setSentMessage(message);
      toast.success(message);
    } catch (cause) {
      toast.error(
        passwordResetError(cause, "Gagal mengirim permintaan reset password."),
      );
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
        <div className="mb-[clamp(2.25rem,9dvh,4.5rem)]">
          <LoginBrand />
        </div>

        <header className="mb-5 space-y-2">
          <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight text-link">
            Lupa password
          </h1>
          <p className="text-sm text-muted-foreground">
            Masukkan email akun Anda yang terdaftar untuk menerima tautan atur
            ulang password.
          </p>
        </header>

        {!sentMessage && (
          <form onSubmit={submit} className="space-y-4" aria-busy={busy}>
            <div className="space-y-2">
              <label htmlFor="email" className="block text-sm font-medium">
                Email
              </label>
              <div className="relative">
                <Mail
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-2.5 size-8 -translate-y-1/2 rounded-lg border border-border bg-card p-1.5 text-muted-foreground"
                />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  disabled={busy}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nama@email.com"
                  className="h-13 rounded-xl border-border bg-muted/50 pl-13"
                />
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              loading={busy}
              disabled={!email.trim()}
              className="w-full rounded-xl font-semibold"
            >
              {busy ? "Mengirim…" : "Kirim tautan reset"}
            </Button>
          </form>
        )}

        {sentMessage && (
          <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <CheckCircle2
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-emerald-600"
              />
              <div className="space-y-1">
                <h2 className="text-sm font-semibold">Periksa email Anda</h2>
                <p className="text-sm text-muted-foreground">{sentMessage}</p>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full rounded-xl"
              onClick={() => setSentMessage(null)}
            >
              Kirim ulang permintaan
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
