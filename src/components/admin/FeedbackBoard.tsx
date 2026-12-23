'use client';

import { useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  ChevronUp,
  Loader2,
  MessageSquare,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useI18n } from '@/i18n/provider';
import { CategoryBadge } from '@/components/shared/Badges';
import { useDialogA11y } from '@/components/shared/useDialogA11y';
import {
  createFeedbackAction,
  updateFeedbackStatusAction,
} from '@/app/app/[workspaceSlug]/feedback/actions';
import {
  FeedbackDrawer,
  type FeedbackCommentView,
  type FeedbackItemView,
} from './FeedbackDrawer';

const STATUSES = ['open', 'planned', 'in_progress', 'shipped', 'closed'] as const;
const CATEGORIES = ['feature', 'bug', 'improvement', 'integration'] as const;

export function FeedbackBoard({
  workspaceSlug,
  initialItems,
  initialComments,
}: {
  workspaceSlug: string;
  initialItems: FeedbackItemView[];
  initialComments: FeedbackCommentView[];
}) {
  const { dict } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [items, setItems] = useState<FeedbackItemView[]>(initialItems);
  const [prevInitialItems, setPrevInitialItems] = useState(initialItems);
  if (prevInitialItems !== initialItems) {
    setPrevInitialItems(initialItems);
    setItems(initialItems);
  }
  const [comments, setComments] = useState<FeedbackCommentView[]>(initialComments);
  const [prevInitialComments, setPrevInitialComments] = useState(initialComments);
  if (prevInitialComments !== initialComments) {
    setPrevInitialComments(initialComments);
    setComments(initialComments);
  }
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useDialogA11y(modalOpen, () => setModalOpen(false));

  // New feedback form state
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<(typeof CATEGORIES)[number]>('feature');
  const [newStatus, setNewStatus] = useState<(typeof STATUSES)[number]>('open');
  const [creating, setCreating] = useState(false);

  const query = searchParams.get('q') ?? '';
  const statusFilter = searchParams.get('status') ?? 'all';
  const categoryFilter = searchParams.get('category') ?? 'all';
  const sortBy = searchParams.get('sort') === 'newest' ? 'newest' : 'votes';
  const selectedItemId = searchParams.get('item');

  function showToast(kind: 'ok' | 'err', text: string) {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 3200);
  }

  function updateQuery(patch: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (!v || v === 'all') next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((item) => {
        if (statusFilter !== 'all' && item.status !== statusFilter) return false;
        if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
        if (q && !item.title.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) =>
        sortBy === 'votes'
          ? b.vote_count - a.vote_count || b.created_at.localeCompare(a.created_at)
          : b.created_at.localeCompare(a.created_at),
      );
  }, [categoryFilter, items, query, sortBy, statusFilter]);

  const selectedItem = items.find((i) => i.id === selectedItemId) ?? null;
  const selectedComments = selectedItem
    ? comments.filter((c) => c.feedback_id === selectedItem.id)
    : [];

  async function handleStatusChange(feedbackId: string, nextStatus: string) {
    const prevItems = items;
    setItems((curr) =>
      curr.map((i) => (i.id === feedbackId ? { ...i, status: nextStatus } : i)),
    );

    const res = await updateFeedbackStatusAction(workspaceSlug, feedbackId, nextStatus);
    if (!res.ok) {
      setItems(prevItems);
      showToast('err', dict.feedback.statusUpdateFailed);
      return;
    }
    showToast('ok', dict.feedback.statusUpdated);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    const res = await createFeedbackAction(workspaceSlug, {
      title: newTitle.trim(),
      description: newDesc.trim(),
      category: newCategory,
      status: newStatus,
    });
    setCreating(false);
    if (!res.ok) {
      showToast('err', res.error);
      return;
    }
    setItems((prev) => [res.item, ...prev]);
    setNewTitle('');
    setNewDesc('');
    setNewCategory('feature');
    setNewStatus('open');
    setModalOpen(false);
    showToast('ok', dict.feedback.createSuccess);
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink)]">
            {dict.feedback.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            {dict.feedback.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] px-3.5 py-2 text-sm font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          {dict.feedback.newButton}
        </button>
      </div>

      {/* Filters bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => updateQuery({ q: e.target.value })}
            placeholder={dict.feedback.searchPlaceholder}
            aria-label={dict.feedback.searchPlaceholder}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] py-1.5 pr-3 pl-9 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
          />
        </div>

        <select
          aria-label={dict.feedback.filterStatus}
          value={statusFilter}
          onChange={(e) => updateQuery({ status: e.target.value })}
          className="rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)]"
        >
          <option value="all">
            {dict.feedback.filterStatus}: {dict.common.all}
          </option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {dict.status[s]}
            </option>
          ))}
        </select>

        <select
          aria-label={dict.feedback.filterCategory}
          value={categoryFilter}
          onChange={(e) => updateQuery({ category: e.target.value })}
          className="rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)]"
        >
          <option value="all">
            {dict.feedback.filterCategory}: {dict.common.all}
          </option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {dict.category[c]}
            </option>
          ))}
        </select>

        <select
          aria-label={dict.feedback.sortLabel}
          value={sortBy}
          onChange={(e) => updateQuery({ sort: e.target.value })}
          className="rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)]"
        >
          <option value="votes">{dict.feedback.sortVotes}</option>
          <option value="newest">{dict.feedback.sortNewest}</option>
        </select>
      </div>

      {/* Feedback list */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-12 text-center">
          <p className="text-sm font-medium text-[var(--ink)]">{dict.feedback.emptyTitle}</p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">{dict.feedback.emptyBody}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]">
          {filtered.map((item) => {
            const commentCount = comments.filter((c) => c.feedback_id === item.id).length;
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--surface-muted)]/40 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)]">
                    <ChevronUp className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                    <span className="text-xs font-semibold tabular-nums leading-none">
                      {item.vote_count}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => updateQuery({ item: item.id })}
                      className="text-left text-sm font-medium text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      {item.title}
                    </button>
                    {item.description ? (
                      <p className="mt-0.5 line-clamp-1 text-xs text-[var(--ink-secondary)]">
                        {item.description}
                      </p>
                    ) : null}
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
                      <CategoryBadge category={item.category} />
                      <span className="font-mono text-[11px]">
                        {dict.source[item.source as keyof typeof dict.source] ?? item.source}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3 w-3" />
                        {commentCount}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pl-14 sm:pl-0">
                  <select
                    aria-label={`${dict.common.status}: ${item.title}`}
                    value={item.status}
                    onChange={(e) => void handleStatusChange(item.id, e.target.value)}
                    className="rounded-md border border-[var(--border-strong)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)]"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {dict.status[s]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={dict.feedback.newButton}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--ink)]">
                {dict.feedback.newButton}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={dict.common.close}
                className="rounded-md p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleCreate(e)} className="mt-4 space-y-4">
              <div>
                <label htmlFor="fb-title" className="block text-xs font-medium">
                  {dict.feedback.itemTitle}
                </label>
                <input
                  id="fb-title"
                  type="text"
                  required
                  minLength={3}
                  maxLength={160}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={dict.feedback.itemTitlePlaceholder}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label htmlFor="fb-desc" className="block text-xs font-medium">
                  {dict.feedback.itemDescription}
                </label>
                <textarea
                  id="fb-desc"
                  rows={4}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder={dict.feedback.itemDescriptionPlaceholder}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="fb-cat" className="block text-xs font-medium">
                    {dict.common.category}
                  </label>
                  <select
                    id="fb-cat"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as (typeof CATEGORIES)[number])}
                    className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-2.5 py-2 text-sm text-[var(--ink)]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {dict.category[c]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="fb-status" className="block text-xs font-medium">
                    {dict.common.status}
                  </label>
                  <select
                    id="fb-status"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as (typeof STATUSES)[number])}
                    className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-2.5 py-2 text-sm text-[var(--ink)]"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {dict.status[s]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer"
                >
                  {dict.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-btn-bg)] px-3.5 py-2 text-sm font-medium text-white hover:bg-[var(--accent-btn-hover)] disabled:opacity-60 cursor-pointer"
                >
                  {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {creating ? dict.common.creating : dict.common.create}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Detail drawer */}
      <FeedbackDrawer
        key={selectedItem?.id ?? 'none'}
        item={selectedItem}
        comments={selectedComments}
        workspaceSlug={workspaceSlug}
        onClose={() => updateQuery({ item: null })}
        onStatusChange={(id, next) => void handleStatusChange(id, next)}
        onCommentAdded={(c) => setComments((prev) => [...prev, c])}
      />

      {/* Toast */}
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
