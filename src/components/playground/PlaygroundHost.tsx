'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, ShieldAlert } from 'lucide-react';
import { useI18n } from '@/i18n/provider';
import { LocaleToggle } from '@/components/shared/LocaleToggle';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { AuthorLinks } from '@/components/shared/AuthorLinks';
import { LogoMark } from '@/components/shared/LogoMark';

declare global {
  interface Window {
    __ROTA_WIDGET_UNMOUNT__?: () => void;
  }
}

export function PlaygroundHost({ projectKey }: { projectKey: string }) {
  const { locale, dict } = useI18n();
  const [stressTest, setStressTest] = useState(false);
  const [widgetLang, setWidgetLang] = useState<'en' | 'tr'>(locale);
  const [position, setPosition] = useState<'bottom-right' | 'bottom-left'>('bottom-right');
  const [accent, setAccent] = useState('#1d4ed8');

  // Mount/remount the real /widget.js bundle whenever props change
  useEffect(() => {
    const existingScript = document.getElementById('rota-playground-script');
    existingScript?.remove();
    window.__ROTA_WIDGET_UNMOUNT__?.();

    const script = document.createElement('script');
    script.id = 'rota-playground-script';
    script.src = `/widget.js?v=${Date.now()}`;
    script.setAttribute('data-project-key', projectKey);
    script.setAttribute('data-lang', widgetLang);
    script.setAttribute('data-position', position);
    script.setAttribute('data-accent', accent);
    script.setAttribute('data-api-base', window.location.origin);
    script.defer = true;
    document.body.appendChild(script);

    return () => {
      script.remove();
      window.__ROTA_WIDGET_UNMOUNT__?.();
    };
  }, [accent, position, projectKey, widgetLang]);

  // Inject aggressive host CSS to prove Shadow DOM isolation
  useEffect(() => {
    const styleId = 'rota-css-stress-test';
    document.getElementById(styleId)?.remove();

    if (!stressTest) return;

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .host-stress-scope,
      .host-stress-scope *,
      #rota-widget-root,
      #rota-widget-root * {
        color: #dc2626 !important;
        font-family: "Comic Sans MS", cursive !important;
        border-radius: 0 !important;
        letter-spacing: 0.04em !important;
      }
    `;
    document.head.appendChild(style);
    return () => {
      style.remove();
    };
  }, [stressTest]);

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      {/* Control bar (never mutated by stress scope) */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {dict.playground.backHome}
            </Link>
            <span className="text-[var(--border-strong)]">|</span>
            <h1 className="inline-flex items-center gap-2 text-sm font-semibold">
              <LogoMark className="h-5 w-5" />
              {dict.playground.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ThemeToggle />
            <LocaleToggle />
            <Link
              href="/p/acme-cloud"
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)]"
            >
              {dict.playground.openDemoPortal}
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="mx-auto grid max-w-6xl gap-6 px-4 py-8 focus:outline-none lg:grid-cols-12">
        {/* Live Widget Controls */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <h2 className="text-sm font-semibold">{dict.playground.controlsHeading}</h2>

            {/* CSS Stress Test Toggle */}
            <label className="flex items-start gap-3 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)]/70 p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={stressTest}
                onChange={(e) => setStressTest(e.target.checked)}
                data-testid="stress-test-toggle"
                className="mt-0.5 h-4 w-4 accent-red-600"
              />
              <span className="space-y-0.5">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--danger-ink)]">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {dict.playground.stressTestLabel}
                </span>
                <span className="block text-[11px] leading-snug text-[var(--danger)]">
                  {dict.playground.stressTestDesc}
                </span>
              </span>
            </label>

            <div>
              <label htmlFor="pg-lang" className="block text-xs font-medium">
                {dict.playground.langControl}
              </label>
              <select
                id="pg-lang"
                value={widgetLang}
                onChange={(e) => setWidgetLang(e.target.value as 'en' | 'tr')}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-2.5 py-2 text-sm text-[var(--ink)]"
              >
                <option value="en">English (en)</option>
                <option value="tr">Türkçe (tr)</option>
              </select>
            </div>

            <div>
              <label htmlFor="pg-pos" className="block text-xs font-medium">
                {dict.playground.positionControl}
              </label>
              <select
                id="pg-pos"
                value={position}
                onChange={(e) => setPosition(e.target.value as 'bottom-right' | 'bottom-left')}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-2.5 py-2 text-sm text-[var(--ink)]"
              >
                <option value="bottom-right">{dict.widgetStudio.positionRight}</option>
                <option value="bottom-left">{dict.widgetStudio.positionLeft}</option>
              </select>
            </div>

            <div>
              <label htmlFor="pg-accent" className="block text-xs font-medium">
                {dict.playground.accentControl}
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                {['#1d4ed8', '#111113', '#047857', '#b45309'].map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setAccent(swatch)}
                    aria-label={`Color ${swatch}`}
                    style={{ backgroundColor: swatch }}
                    className={`h-7 w-7 rounded-full cursor-pointer ${
                      accent === swatch ? 'ring-2 ring-offset-2 ring-[var(--ink)]' : ''
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4 text-xs text-[var(--ink-secondary)]">
            <p className="font-semibold text-[var(--ink)]">{dict.playground.instructionTitle}</p>
            <p className="mt-1 leading-relaxed">{dict.playground.instructionBody}</p>
          </div>
        </aside>

        {/* Simulated Host SaaS Application */}
        <section
          className={`host-stress-scope lg:col-span-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 space-y-6 shadow-xs ${
            stressTest ? 'border-red-400' : ''
          }`}
        >
          <span className="inline-block rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--ink-secondary)]">
            {dict.playground.mockHostBadge}
          </span>

          <div className="space-y-2">
            <h2
              data-testid="host-heading"
              className="text-3xl font-semibold tracking-tight text-[var(--ink)]"
            >
              {dict.playground.mockHostHeading}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
              {dict.playground.mockHostBody}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 pt-2">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
              <p className="text-xs text-[var(--ink-muted)]">{dict.playground.mockMetricOne}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">1,284</p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
              <p className="text-xs text-[var(--ink-muted)]">{dict.playground.mockMetricTwo}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">48.2K</p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
              <p className="text-xs text-[var(--ink-muted)]">{dict.playground.mockMetricThree}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">64ms</p>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2">
            <div className="h-3 w-36 rounded bg-[var(--border)]" />
            <div className="h-2.5 w-full rounded bg-[var(--border)]/70" />
            <div className="h-2.5 w-4/5 rounded bg-[var(--border)]/70" />
            <div className="h-2.5 w-3/5 rounded bg-[var(--border)]/70" />
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--bg)] py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-[var(--ink-muted)]">
          <span>{dict.landing.builtBy}</span>
          <AuthorLinks
            portfolioLabel={dict.landing.portfolioLink}
            githubLabel={dict.landing.githubLink}
          />
        </div>
      </footer>
    </div>
  );
}
