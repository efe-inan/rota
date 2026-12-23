'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { createWorkspaceAction } from '@/app/onboarding/actions';
import { useI18n } from '@/i18n/provider';
import { LogoMark } from '@/components/shared/LogoMark';
import { LocaleToggle } from '@/components/shared/LocaleToggle';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { AuthorLinks } from '@/components/shared/AuthorLinks';

function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function OnboardingForm() {
  const { dict } = useI18n();
  const router = useRouter();
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspaceSlug, setWorkspaceSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const result = await createWorkspaceAction({
      workspaceName,
      workspaceSlug: workspaceSlug || toSlug(workspaceName),
      projectName: projectName || workspaceName,
    });
    if (!result.ok) {
      setError(result.error === 'SLUG_TAKEN' ? dict.auth.slugTaken : result.error);
      setLoading(false);
      return;
    }
    router.push(result.redirectTo);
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

      <main className="mx-auto my-8 w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-xs">
        <h1 className="text-xl font-semibold tracking-tight">{dict.auth.onboardingTitle}</h1>
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          {dict.auth.onboardingSubtitle}
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
          <div>
            <label htmlFor="ws-name" className="block text-xs font-medium">
              {dict.auth.workspaceName}
            </label>
            <input
              id="ws-name"
              type="text"
              value={workspaceName}
              onChange={(e) => {
                setWorkspaceName(e.target.value);
                if (!slugTouched) setWorkspaceSlug(toSlug(e.target.value));
                if (!projectName) setProjectName(e.target.value);
              }}
              required
              placeholder="Acme Studio"
              className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>

          <div>
            <label htmlFor="ws-slug" className="block text-xs font-medium">
              {dict.auth.workspaceSlug}
            </label>
            <div className="mt-1.5 flex items-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface-muted)] overflow-hidden">
              <span className="px-2.5 text-xs font-mono text-[var(--ink-muted)]">/p/</span>
              <input
                id="ws-slug"
                type="text"
                value={workspaceSlug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setWorkspaceSlug(toSlug(e.target.value));
                }}
                required
                placeholder="acme-studio"
                className="w-full bg-[var(--input-bg)] px-2.5 py-2 font-mono text-sm text-[var(--ink)]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="proj-name" className="block text-xs font-medium">
              {dict.auth.projectName}
            </label>
            <input
              id="proj-name"
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              required
              placeholder="Acme App"
              className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>

          {error ? (
            <p className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {dict.auth.createWorkspace}
          </button>
        </form>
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
