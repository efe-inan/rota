'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { useI18n } from '@/i18n/provider';
import { LogoMark } from '@/components/shared/LogoMark';
import { LocaleToggle } from '@/components/shared/LocaleToggle';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { AuthorLinks } from '@/components/shared/AuthorLinks';
import { DemoLoginButton } from './DemoLoginButton';

export function AuthForm({
  mode,
  nextPath,
}: {
  mode: 'login' | 'signup';
  nextPath?: string;
}) {
  const { dict } = useI18n();
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const safeNext =
    nextPath && nextPath.startsWith('/') && !/^\/[\/\\]/.test(nextPath)
      ? nextPath
      : mode === 'signup'
        ? '/onboarding'
        : '/app';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (mode === 'signup' && password.length < 8) {
      setError(dict.auth.passwordMin);
      return;
    }

    setLoading(true);
    const supabase = createBrowserSupabaseClient();

    if (mode === 'login') {
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authErr) {
        setError(dict.auth.invalidCredentials);
        setLoading(false);
        return;
      }
      router.push(safeNext);
      router.refresh();
      return;
    }

    const { error: signUpErr } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() || undefined },
      },
    });
    if (signUpErr) {
      setError(
        signUpErr.message.toLowerCase().includes('already')
          ? dict.auth.emailTaken
          : signUpErr.message,
      );
      setLoading(false);
      return;
    }
    router.push(safeNext);
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[var(--bg)] px-4 py-6">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold">
          <LogoMark className="h-6 w-6" />
          <span>{dict.common.brand}</span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LocaleToggle />
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="mx-auto my-8 w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-xs focus:outline-none">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
          {mode === 'login' ? dict.auth.loginTitle : dict.auth.signupTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          {mode === 'login' ? dict.auth.loginSubtitle : dict.auth.signupSubtitle}
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
          {mode === 'signup' ? (
            <div>
              <label htmlFor="full-name" className="block text-xs font-medium text-[var(--ink)]">
                {dict.auth.fullName}
              </label>
              <input
                id="full-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
              />
            </div>
          ) : null}

          <div>
            <label htmlFor="email" className="block text-xs font-medium text-[var(--ink)]">
              {dict.auth.email}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-medium text-[var(--ink)]">
              {dict.auth.password}
            </label>
            <input
              id="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={mode === 'signup' ? 8 : undefined}
              className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>

          {error ? (
            <p
              className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-btn-bg)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-btn-hover)] disabled:opacity-60 cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {mode === 'login' ? dict.auth.loginSubmit : dict.auth.signupSubmit}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[var(--border)]" />
          <span className="text-xs text-[var(--ink-muted)]">{dict.auth.orDivider}</span>
          <div className="h-px flex-1 bg-[var(--border)]" />
        </div>

        <div className="flex flex-col items-stretch gap-2">
          <DemoLoginButton variant="outline" className="w-full" />
          <p className="text-center text-xs text-[var(--ink-muted)]">{dict.auth.demoNote}</p>
        </div>

        <p className="mt-6 text-center text-xs text-[var(--ink-secondary)]">
          {mode === 'login' ? dict.auth.noAccount : dict.auth.hasAccount}{' '}
          <Link
            href={
              mode === 'login'
                ? nextPath
                  ? `/signup?next=${encodeURIComponent(nextPath)}`
                  : '/signup'
                : nextPath
                  ? `/login?next=${encodeURIComponent(nextPath)}`
                  : '/login'
            }
            className="font-medium text-[var(--accent)] hover:underline"
          >
            {mode === 'login' ? dict.common.signUp : dict.common.signIn}
          </Link>
        </p>
      </main>

      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-center gap-4 text-xs text-[var(--ink-muted)]">
        <span>{dict.landing.builtBy}</span>
        <AuthorLinks
          portfolioLabel={dict.landing.portfolioLink}
          githubLabel={dict.landing.githubLink}
        />
      </footer>
    </div>
  );
}
