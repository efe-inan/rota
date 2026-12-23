'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Copy, FlaskConical, Loader2, MessageSquare } from 'lucide-react';
import { useI18n } from '@/i18n/provider';
import { updateWidgetConfigAction } from '@/app/app/[workspaceSlug]/widget/actions';
import type { ProjectSummary } from '@/lib/workspace/context';

export function WidgetStudio({
  workspaceSlug,
  project,
  appOrigin,
  canManage,
}: {
  workspaceSlug: string;
  project: ProjectSummary;
  appOrigin: string;
  canManage: boolean;
}) {
  const { dict } = useI18n();
  const [accentColor, setAccentColor] = useState(project.widget_config.accentColor || '#1d4ed8');
  const [position, setPosition] = useState<'bottom-right' | 'bottom-left'>(
    project.widget_config.position || 'bottom-right',
  );
  const [defaultLang, setDefaultLang] = useState<'en' | 'tr' | 'auto'>(
    project.widget_config.defaultLang || 'auto',
  );
  const [theme, setTheme] = useState<'light' | 'dark' | 'auto'>(
    project.widget_config.theme || 'light',
  );
  const [originsText, setOriginsText] = useState((project.allowed_origins ?? []).join('\n'));
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const snippet = `<script
  src="${appOrigin}/widget.js"
  data-project-key="${project.public_key}"
  data-lang="${defaultLang}"
  data-position="${position}"
  data-accent="${accentColor}"
  data-theme="${theme}"
  defer
></script>`;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateWidgetConfigAction(workspaceSlug, {
      accentColor,
      position,
      defaultLang,
      theme,
      allowedOriginsText: originsText,
    });
    setSaving(false);
    if (!res.ok) {
      setToast({ kind: 'err', text: res.error });
    } else {
      setOriginsText(res.allowedOrigins.join('\n'));
      setToast({ kind: 'ok', text: dict.widgetStudio.saveSuccess });
    }
    setTimeout(() => setToast(null), 3200);
  }

  async function copySnippet() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setToast({ kind: 'err', text: dict.common.errorGeneric });
      setTimeout(() => setToast(null), 3000);
    }
  }

  const isDarkPreview = theme === 'dark';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{dict.widgetStudio.title}</h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">{dict.widgetStudio.subtitle}</p>
        </div>
        <Link
          href="/playground"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)]"
        >
          <FlaskConical className="h-3.5 w-3.5" />
          {dict.widgetStudio.openPlayground}
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={(e) => void handleSave(e)}
          className="lg:col-span-6 space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
        >
          <h2 className="text-sm font-semibold">{dict.widgetStudio.configHeading}</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="w-accent" className="block text-xs font-medium">
                {dict.widgetStudio.accentColor}
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="w-accent"
                  type="color"
                  disabled={!canManage}
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="h-9 w-10 rounded border border-[var(--border-strong)] bg-[var(--input-bg)] p-0.5"
                />
                <input
                  type="text"
                  aria-label={dict.widgetStudio.accentColor}
                  disabled={!canManage}
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="w-pos" className="block text-xs font-medium">
                {dict.widgetStudio.position}
              </label>
              <select
                id="w-pos"
                disabled={!canManage}
                value={position}
                onChange={(e) => setPosition(e.target.value as 'bottom-right' | 'bottom-left')}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-2.5 py-2 text-sm text-[var(--ink)]"
              >
                <option value="bottom-right">{dict.widgetStudio.positionRight}</option>
                <option value="bottom-left">{dict.widgetStudio.positionLeft}</option>
              </select>
            </div>

            <div>
              <label htmlFor="w-lang" className="block text-xs font-medium">
                {dict.widgetStudio.defaultLang}
              </label>
              <select
                id="w-lang"
                disabled={!canManage}
                value={defaultLang}
                onChange={(e) => setDefaultLang(e.target.value as 'en' | 'tr' | 'auto')}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-2.5 py-2 text-sm text-[var(--ink)]"
              >
                <option value="auto">{dict.widgetStudio.langAuto}</option>
                <option value="en">English (en)</option>
                <option value="tr">Türkçe (tr)</option>
              </select>
            </div>

            <div>
              <label htmlFor="w-theme" className="block text-xs font-medium">
                {dict.widgetStudio.theme}
              </label>
              <select
                id="w-theme"
                disabled={!canManage}
                value={theme}
                onChange={(e) => setTheme(e.target.value as 'light' | 'dark' | 'auto')}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-2.5 py-2 text-sm text-[var(--ink)]"
              >
                <option value="light">{dict.widgetStudio.themeLight}</option>
                <option value="dark">{dict.widgetStudio.themeDark}</option>
                <option value="auto">{dict.widgetStudio.themeAuto}</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="w-origins" className="block text-xs font-medium">
              {dict.widgetStudio.allowedOrigins}
            </label>
            <textarea
              id="w-origins"
              rows={3}
              disabled={!canManage}
              value={originsText}
              onChange={(e) => setOriginsText(e.target.value)}
              placeholder={dict.widgetStudio.allowedOriginsPlaceholder}
              className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 font-mono text-xs text-[var(--ink)]"
            />
            <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
              {dict.widgetStudio.allowedOriginsHint}
            </p>
          </div>

          {canManage ? (
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] px-3.5 py-2 text-xs font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {dict.common.save}
            </button>
          ) : (
            <p className="text-xs text-[var(--ink-muted)]">{dict.widgetStudio.adminOnlyHint}</p>
          )}
        </form>

        <div className="lg:col-span-6 space-y-4">
          {/* Embed snippet */}
          <div className="rounded-xl border border-[var(--border)] bg-[#18181b] p-4 text-zinc-100 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-semibold text-white">
                  {dict.widgetStudio.snippetHeading}
                </h2>
                <p className="text-[11px] text-zinc-400">{dict.widgetStudio.snippetHint}</p>
              </div>
              <button
                type="button"
                onClick={() => void copySnippet()}
                className="inline-flex shrink-0 items-center gap-1 rounded-md bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-700 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? dict.common.copied : dict.common.copy}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-lg bg-black/40 p-3 font-mono text-[11px] leading-relaxed text-blue-200">
              <code>{snippet}</code>
            </pre>
            <p className="text-[11px] text-zinc-400">
              {dict.widgetStudio.publicKeyLabel}:{' '}
              <code className="font-mono text-zinc-200">{project.public_key}</code>
            </p>
          </div>

          {/* Static preview */}
          <div className="relative flex min-h-[220px] flex-col justify-between overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-5">
            <div>
              <h3 className="text-xs font-semibold text-[var(--ink)]">
                {dict.widgetStudio.previewHeading}
              </h3>
              <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                {dict.widgetStudio.previewNote}
              </p>
            </div>

            <div
              className={`mt-4 flex flex-col gap-2 ${
                position === 'bottom-left' ? 'items-start' : 'items-end'
              }`}
            >
              <div
                className={`w-64 rounded-xl border p-3 shadow-lg text-xs ${
                  isDarkPreview
                    ? 'border-zinc-700 bg-zinc-900 text-zinc-100'
                    : 'border-zinc-200 bg-white text-zinc-900'
                }`}
              >
                <p className="font-semibold">{project.name}</p>
                <div className="mt-2 flex gap-3 border-b border-current/10 pb-1 text-[11px]">
                  <span style={{ borderBottom: `2px solid ${accentColor}` }} className="pb-1 font-medium">
                    {defaultLang === 'tr' ? 'Geri Bildirim' : 'Feedback'}
                  </span>
                  <span className="opacity-60">
                    {defaultLang === 'tr' ? 'Yenilikler' : 'Updates'}
                  </span>
                </div>
                <div className="mt-2 rounded-md border border-current/15 px-2 py-1.5 text-[11px] opacity-60">
                  {defaultLang === 'tr' ? 'Neyi geliştirmeliyiz?' : 'What should we improve?'}
                </div>
              </div>

              <span
                style={{ backgroundColor: accentColor }}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-white shadow-md"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                {defaultLang === 'tr' ? 'Geri Bildirim' : 'Feedback'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {toast ? (
        <div
          role="status"
          className={`fixed right-5 bottom-5 z-50 rounded-lg border px-4 py-2.5 text-xs font-medium shadow-lg ${
            toast.kind === 'ok'
              ? 'border-[var(--success-border)] bg-[var(--success-soft)] text-[var(--success)]'
              : 'border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger)]'
          }`}
        >
          {toast.text}
        </div>
      ) : null}
    </div>
  );
}
