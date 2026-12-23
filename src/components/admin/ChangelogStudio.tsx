'use client';

import { useState } from 'react';
import { Loader2, Plus, Send, Trash2 } from 'lucide-react';
import { useI18n } from '@/i18n/provider';
import { ReleaseLabelBadge } from '@/components/shared/Badges';
import {
  deleteChangelogEntryAction,
  previewMarkdownAction,
  saveChangelogEntryAction,
} from '@/app/app/[workspaceSlug]/changelog/actions';

export interface ChangelogEntryView {
  id: string;
  title: string;
  version: string | null;
  label: string;
  body_md: string;
  status: string;
  published_at: string | null;
  created_at: string;
}

const LABELS = ['new', 'improved', 'fixed'] as const;

export function ChangelogStudio({
  workspaceSlug,
  initialEntries,
}: {
  workspaceSlug: string;
  initialEntries: ChangelogEntryView[];
}) {
  const { locale, dict } = useI18n();
  const [entries, setEntries] = useState(initialEntries);
  const [selectedId, setSelectedId] = useState<string | null>(initialEntries[0]?.id ?? null);
  const [isNew, setIsNew] = useState(initialEntries.length === 0);

  const active = entries.find((e) => e.id === selectedId) ?? null;

  const [title, setTitle] = useState(active?.title ?? '');
  const [version, setVersion] = useState(active?.version ?? '');
  const [label, setLabel] = useState<(typeof LABELS)[number]>(
    (active?.label as (typeof LABELS)[number]) ?? 'new',
  );
  const [bodyMd, setBodyMd] = useState(active?.body_md ?? '');
  const [prevInitialEntries, setPrevInitialEntries] = useState(initialEntries);
  if (prevInitialEntries !== initialEntries) {
    setPrevInitialEntries(initialEntries);
    setEntries(initialEntries);
    if (selectedId && !initialEntries.some((e) => e.id === selectedId)) {
      const next = initialEntries[0] ?? null;
      setSelectedId(next?.id ?? null);
      setIsNew(!next);
      setTitle(next?.title ?? '');
      setVersion(next?.version ?? '');
      setLabel((next?.label as (typeof LABELS)[number]) ?? 'new');
      setBodyMd(next?.body_md ?? '');
    }
  }
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  function notify(kind: 'ok' | 'err', text: string) {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 3200);
  }

  function loadEntry(entry: ChangelogEntryView) {
    setIsNew(false);
    setSelectedId(entry.id);
    setTitle(entry.title);
    setVersion(entry.version ?? '');
    setLabel(entry.label as (typeof LABELS)[number]);
    setBodyMd(entry.body_md);
    setTab('write');
    setPreviewHtml('');
  }

  function startNew() {
    setIsNew(true);
    setSelectedId(null);
    setTitle('');
    setVersion('');
    setLabel('new');
    setBodyMd('');
    setTab('write');
    setPreviewHtml('');
  }

  async function openPreview() {
    setTab('preview');
    setPreviewLoading(true);
    try {
      const html = await previewMarkdownAction(bodyMd);
      setPreviewHtml(html);
    } finally {
      setPreviewLoading(false);
    }
  }

  async function handleSave(status: 'draft' | 'published') {
    if (!title.trim()) return;
    setSaving(true);
    const res = await saveChangelogEntryAction(workspaceSlug, {
      id: isNew ? undefined : selectedId ?? undefined,
      title: title.trim(),
      version: version.trim() || null,
      label,
      bodyMd,
      status,
    });
    setSaving(false);

    if (!res.ok) {
      notify('err', res.error);
      return;
    }

    setEntries((prev) => {
      const exists = prev.some((e) => e.id === res.entry.id);
      if (exists) return prev.map((e) => (e.id === res.entry.id ? res.entry : e));
      return [res.entry, ...prev];
    });
    setIsNew(false);
    setSelectedId(res.entry.id);
    notify('ok', res.publishedNow ? dict.changelog.publishSuccess : dict.changelog.saveSuccess);
  }

  async function handleDelete() {
    if (!selectedId || isNew) return;
    if (!window.confirm(dict.changelog.deleteConfirm)) return;
    setSaving(true);
    const res = await deleteChangelogEntryAction(workspaceSlug, selectedId);
    setSaving(false);
    if (!res.ok) {
      notify('err', res.error);
      return;
    }
    const next = entries.filter((e) => e.id !== selectedId);
    setEntries(next);
    if (next[0]) loadEntry(next[0]);
    else startNew();
    notify('ok', dict.changelog.deleteSuccess);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{dict.changelog.title}</h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">{dict.changelog.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] px-3.5 py-2 text-sm font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          {dict.changelog.newEntry}
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Release list */}
        <aside className="lg:col-span-4 space-y-2">
          {entries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-4 py-8 text-center">
              <p className="text-sm font-medium">{dict.changelog.emptyTitle}</p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">{dict.changelog.emptyBody}</p>
            </div>
          ) : (
            entries.map((entry) => {
              const isSelected = !isNew && entry.id === selectedId;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => loadEntry(entry)}
                  className={`w-full rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[var(--ink)] bg-[var(--surface-elevated)] shadow-xs'
                      : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <ReleaseLabelBadge label={entry.label} />
                      {entry.version ? (
                        <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                          {entry.version}
                        </span>
                      ) : null}
                    </div>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                        entry.status === 'published'
                          ? 'bg-[var(--success-soft)] text-[var(--success)]'
                          : 'bg-[var(--surface-muted)] text-[var(--ink-muted)]'
                      }`}
                    >
                      {dict.releaseStatus[entry.status as 'draft' | 'published']}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-[var(--ink)]">{entry.title}</p>
                  <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                    {new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
                      dateStyle: 'medium',
                    }).format(new Date(entry.published_at || entry.created_at))}
                  </p>
                </button>
              );
            })
          )}
        </aside>

        {/* Editor */}
        <section className="lg:col-span-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              {isNew ? dict.changelog.newEntry : dict.changelog.editEntry}
            </h2>
            {!isNew && selectedId ? (
              <button
                type="button"
                onClick={() => void handleDelete()}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {dict.common.delete}
              </button>
            ) : null}
          </div>

          <div>
            <label htmlFor="cl-title" className="block text-xs font-medium">
              {dict.changelog.entryTitle}
            </label>
            <input
              id="cl-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="cl-version" className="block text-xs font-medium">
                {dict.changelog.version}
              </label>
              <input
                id="cl-version"
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder={dict.changelog.versionPlaceholder}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label htmlFor="cl-label" className="block text-xs font-medium">
                {dict.changelog.label}
              </label>
              <select
                id="cl-label"
                value={label}
                onChange={(e) => setLabel(e.target.value as (typeof LABELS)[number])}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                {LABELS.map((l) => (
                  <option key={l} value={l}>
                    {dict.releaseLabel[l]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="cl-body" className="text-xs font-medium">
                {dict.changelog.bodyMarkdown}
              </label>
              <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-0.5">
                <button
                  type="button"
                  onClick={() => setTab('write')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    tab === 'write' ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-2xs' : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  {dict.changelog.writeTab}
                </button>
                <button
                  type="button"
                  onClick={() => void openPreview()}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    tab === 'preview' ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-2xs' : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  {dict.changelog.previewTab}
                </button>
              </div>
            </div>

            {tab === 'write' ? (
              <textarea
                id="cl-body"
                rows={10}
                value={bodyMd}
                onChange={(e) => setBodyMd(e.target.value)}
                placeholder={dict.changelog.markdownPlaceholder}
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] p-3 font-mono text-xs leading-relaxed text-[var(--ink)]"
              />
            ) : previewLoading ? (
              <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 text-xs text-[var(--ink-muted)]">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {dict.common.loading}
              </div>
            ) : (
              <div
                className="rota-prose min-h-[220px] rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4"
                dangerouslySetInnerHTML={{ __html: previewHtml || `<p>${dict.common.empty}</p>` }}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <span className="text-xs text-[var(--ink-muted)]">{dict.changelog.readOnlyHint}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving || !title.trim()}
                onClick={() => void handleSave('draft')}
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)] disabled:opacity-50 cursor-pointer"
              >
                {active?.status === 'published' && !isNew
                  ? dict.changelog.unpublish
                  : dict.changelog.saveDraft}
              </button>
              <button
                type="button"
                disabled={saving || !title.trim()}
                onClick={() => void handleSave('published')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-btn-bg)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-btn-hover)] disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                {dict.changelog.publish}
              </button>
            </div>
          </div>
        </section>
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
