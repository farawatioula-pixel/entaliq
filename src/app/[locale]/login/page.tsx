"use client";

import { Suspense, useState } from "react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, useRouter } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const t = useTranslations("loginPage");
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/marketplace";
  const reason = searchParams.get("reason");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (signInError) {
      setError(signInError.message);
      return;
    }

    router.push(next);
    router.refresh();
  }

  return (
    <main className="border-t-4 border-cyan bg-paper px-5 py-20 sm:px-8">
      <div className="mx-auto max-w-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-deep">
          {t("welcomeBack")}
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold text-fg">{t("title")}</h1>
        {(reason === "order" || reason === "contact") && (
          <div className="mt-5 rounded-sm border border-cyan/40 bg-cyan/10 p-4 text-sm leading-relaxed text-fg">
            <p>{reason === "order" ? t("reasonOrder") : t("reasonContact")}</p>
            <Link
              href={`/signup?next=${encodeURIComponent(next)}`}
              className="mt-3 inline-block rounded-sm bg-red px-4 py-2 font-semibold text-white hover:opacity-90"
            >
              {t("reasonSignupCta")}
            </Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-neutral-600">
              {t("email")}
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-sm border border-line bg-surface px-4 py-3 text-[15px] text-fg focus:border-red focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="password" className="text-sm font-medium text-neutral-600">
                {t("password")}
              </label>
              <Link href="/forgot-password" className="text-sm text-cyan-deep hover:underline">
                {t("forgotPassword")}
              </Link>
            </div>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-sm border border-line bg-surface px-4 py-3 text-[15px] text-fg focus:border-red focus:outline-none"
            />
          </div>

          {error && <p className="text-sm text-red-dark">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-sm bg-red px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-dark disabled:opacity-60"
          >
            {loading ? t("loggingIn") : t("title")}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-neutral-600">
          {t("noAccount")}{" "}
          <Link href={next !== "/marketplace" ? `/signup?next=${encodeURIComponent(next)}` : "/signup"} className="text-cyan-deep hover:underline">
            {t("signUp")}
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
