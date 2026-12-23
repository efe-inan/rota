'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronUp } from 'lucide-react';
import { useI18n } from '@/i18n/provider';
import { CategoryBadge } from '@/components/shared/Badges';
import { updateFeedbackStatusAction } from '@/app/app/[workspaceSlug]/feedback/actions';
import type { FeedbackItemView } from './FeedbackDrawer';

const COLUMNS = ['planned', 'in_progress', 'shipped'] as const;

const COLUMN_DOT: Record<(typeof COLUMNS)[number], string> = {
  planned: 'bg-blue-500',
  in_progress: 'bg-amber-500',
  shipped: 'bg-emerald-500',
};

export function RoadmapBoard({
  workspaceSlug,
  initialItems,
}: {
  workspaceSlug: string;
  initialItems: FeedbackItemView[];
}) {
  const { dict } = useI18n();
  const [items, setItems] = useState(initialItems);
  const [prevInitialItems, setPrevInitialItems] = useState(initialItems);
  if (prevInitialItems !== initialItems) {
    setPrevInitialItems(initialItems);
    setItems(initialItems);
  }
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  function notify(kind: 'ok' | 'err', text: string) {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 3000);
  }

  async function moveItem(id: string, nextStatus: string) {
    const prev = items;
    setItems((curr) => curr.map((i) => (i.id === id ? { ...i, status: nextStatus } : i)));
    const res = await updateFeedbackStatusAction(workspaceSlug, id, nextStatus);
    if (!res.ok) {
      setItems(prev);
      notify('err', dict.feedback.statusUpdateFailed);
      return;
    }
    notify('ok', dict.feedback.statusUpdated);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink)]">
          {dict.roadmap.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">{dict.roadmap.subtitle}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const colItems = items
            .filter((i) => i.status === col)
            .sort((a, b) => b.vote_count - a.vote_count);
          return (
            <section
              key={col}
              className="flex flex-col rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/50 p-3"
              aria-label={dict.status[col]}
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                  <span className={`h-2 w-2 rounded-full ${COLUMN_DOT[col]}`} />
                  {dict.status[col]}
                </h2>
                <span className="rounded-md bg-[var(--surface)] px-2 py-0.5 text-xs font-medium text-[var(--ink-muted)] border border-[var(--border)] tabular-nums">
                  {colItems.length}
                </span>
              </div>

              {colItems.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--border-strong)] px-4 py-8 text-center text-xs text-[var(--ink-muted)]">
                  {dict.roadmap.emptyColumn}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {colItems.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/app/${workspaceSlug}/feedback?item=${encodeURIComponent(item.id)}`}
                          className="text-sm font-medium leading-snug text-[var(--ink)] hover:text-[var(--accent)]"
                        >
                          {item.title}
                        </Link>
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 text-xs font-semibold tabular-nums">
                          <ChevronUp className="h-3 w-3 text-[var(--ink-muted)]" />
                          {item.vote_count}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <CategoryBadge category={item.category} />
                        <select
                          aria-label={`${dict.roadmap.moveTo}: ${item.title}`}
                          value={item.status}
                          onChange={(e) => void moveItem(item.id, e.target.value)}
                          className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[11px] font-medium text-[var(--ink-secondary)]"
                        >
                          <option value="open">{dict.status.open}</option>
                          <option value="planned">{dict.status.planned}</option>
                          <option value="in_progress">{dict.status.in_progress}</option>
                          <option value="shipped">{dict.status.shipped}</option>
                          <option value="closed">{dict.status.closed}</option>
                        </select>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          );
        })}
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
