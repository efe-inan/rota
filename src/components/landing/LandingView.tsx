'use client';

import Link from 'next/link';
import {
  ChevronUp,
  Code2,
  ExternalLink,
  FlaskConical,
  KeyRound,
  Lock,
  MessageSquare,
  Webhook,
} from 'lucide-react';
import { useI18n } from '@/i18n/provider';
import { LogoMark } from '@/components/shared/LogoMark';
import { LocaleToggle } from '@/components/shared/LocaleToggle';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { AuthorLinks } from '@/components/shared/AuthorLinks';
import { DemoLoginButton } from '@/components/auth/DemoLoginButton';

export function LandingView() {
  const { dict } = useI18n();

  const proofs = [
    {
      icon: Lock,
      title: dict.landing.proofRlsTitle,
      body: dict.landing.proofRlsBody,
      metric: '13 tables · RLS',
    },
    {
      icon: Code2,
      title: dict.landing.proofWidgetTitle,
      body: dict.landing.proofWidgetBody,
      metric: '4.7 KB gzip',
    },
    {
      icon: KeyRound,
      title: dict.landing.proofApiTitle,
      body: dict.landing.proofApiBody,
      metric: 'SHA-256 · 60/min',
    },
    {
      icon: Webhook,
      title: dict.landing.proofWebhookTitle,
      body: dict.landing.proofWebhookBody,
      metric: 'HMAC · SSRF-safe',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-[var(--bg)] text-[var(--ink)]">
      {/* Top Navigation */}
      <header className="border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-xs">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 lg:px-6">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold">
            <LogoMark className="h-6 w-6" />
            <span>{dict.common.brand}</span>
          </Link>

          <nav className="hidden items-center gap-5 text-xs font-medium text-[var(--ink-secondary)] md:flex">
            <Link href="/playground" className="hover:text-[var(--ink)] transition-colors">
              {dict.common.playground}
            </Link>
            <Link href="/p/acme-cloud" className="hover:text-[var(--ink)] transition-colors">
              {dict.landing.portalCta}
            </Link>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <ThemeToggle />
            <LocaleToggle />
            <Link
              href="/login"
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)]"
            >
              {dict.common.signIn}
            </Link>
            <DemoLoginButton className="px-3 py-2 text-xs" />
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-14 pb-16 lg:px-6 lg:pt-20 lg:pb-20">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="min-w-0 lg:col-span-6 space-y-6">
              <p className="inline-flex items-center gap-2 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--ink-secondary)]">
                {dict.landing.kicker}
              </p>

              <h1 className="text-4xl font-semibold tracking-tight leading-[1.1] text-[var(--ink)] sm:text-5xl">
                {dict.landing.headline}
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[var(--ink-secondary)]">
                {dict.landing.subcopy}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <DemoLoginButton />
                <Link
                  href="/playground"
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                >
                  <FlaskConical className="h-4 w-4 text-[var(--ink-secondary)]" />
                  {dict.landing.secondaryCta}
                </Link>
                <Link
                  href="/p/acme-cloud"
                  className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                >
                  {dict.landing.portalCta}
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Crisp Product UI Preview */}
            <div className="min-w-0 lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)]/70 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
                    <span className="ml-2 font-mono text-[11px] text-[var(--ink-muted)]">
                      acme-cloud / feedback
                    </span>
                  </div>
                  <span className="rounded border border-[var(--success-border)] bg-[var(--success-soft)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--success)]">
                    200 OK · HMAC
                  </span>
                </div>

                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--ink)]">
                      {dict.landing.previewFeedbackTitle}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                      {dict.landing.previewRoadmapTitle}
                    </span>
                  </div>

                  <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg)]">
                    {[
                      {
                        votes: 68,
                        title: 'Linear & Jira two-way status sync',
                        badge: dict.status.in_progress,
                        tone: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
                      },
                      {
                        votes: 42,
                        title: 'Role-scoped webhook signing secrets rotation',
                        badge: dict.status.planned,
                        tone: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800',
                      },
                      {
                        votes: 54,
                        title: 'Dark mode surface for Shadow DOM widget',
                        badge: dict.status.shipped,
                        tone: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
                      },
                    ].map((row) => (
                      <div key={row.title} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[11px] font-semibold tabular-nums">
                            <ChevronUp className="h-3 w-3 text-[var(--ink-muted)] -mb-0.5" />
                            {row.votes}
                          </span>
                          <span className="truncate text-xs font-medium text-[var(--ink)]">
                            {row.title}
                          </span>
                        </div>
                        <span className={`shrink-0 rounded border px-2 py-0.5 text-[10px] font-medium ${row.tone}`}>
                          {row.badge}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-medium text-[var(--ink)]">
                        {dict.landing.previewWidgetTitle}
                      </p>
                      <p className="font-mono text-[10px] text-[var(--ink-muted)]">
                        {dict.landing.previewWidgetTag}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-btn-bg)] px-3 py-1.5 text-[11px] font-semibold text-white">
                      <MessageSquare className="h-3 w-3" />
                      {dict.nav.feedback}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Engineering Proof Section */}
        <section className="border-t border-[var(--border)] bg-[var(--surface)] py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-4 lg:px-6">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)]">
                {dict.landing.proofHeading}
              </h2>
              <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                {dict.landing.proofSubheading}
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {proofs.map((proof) => {
                const Icon = proof.icon;
                return (
                  <article
                    key={proof.title}
                    className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] p-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--ink-secondary)]">
                          {proof.metric}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-[var(--ink)]">{proof.title}</h3>
                      <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {proof.body}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--bg)] py-6">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-[var(--ink-muted)] lg:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{dict.landing.builtBy}</span>
            <span className="text-[var(--border-strong)]">·</span>
            <span>{dict.landing.footerNote}</span>
          </div>
          <AuthorLinks
            portfolioLabel={dict.landing.portfolioLink}
            githubLabel={dict.landing.githubLink}
          />
        </div>
      </footer>
    </div>
  );
}
