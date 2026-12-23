'use client';

import { useState } from 'react';
import { Loader2, MessageSquare, Send, ShieldCheck, ThumbsUp, X } from 'lucide-react';
import { useI18n } from '@/i18n/provider';
import { CategoryBadge } from '@/components/shared/Badges';
import { useDialogA11y } from '@/components/shared/useDialogA11y';
import { addOfficialCommentAction } from '@/app/app/[workspaceSlug]/feedback/actions';

export interface FeedbackCommentView {
  id: string;
  feedback_id: string;
  body: string;
  is_official: boolean;
  created_at: string;
  author_name: string;
}

export interface FeedbackItemView {
  id: string;
  title: string;
  description: string;
  status: string;
  category: string;
  vote_count: number;
  author_name: string | null;
  source: string;
  created_at: string;
}

const STATUSES = ['open', 'planned', 'in_progress', 'shipped', 'closed'] as const;

export function FeedbackDrawer({
  item,
  comments,
  workspaceSlug,
  onClose,
  onStatusChange,
  onCommentAdded,
}: {
  item: FeedbackItemView | null;
  comments: FeedbackCommentView[];
  workspaceSlug: string;
  onClose: () => void;
  onStatusChange: (id: string, nextStatus: string) => void;
  onCommentAdded: (comment: FeedbackCommentView) => void;
}) {
  const { locale, dict } = useI18n();
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useDialogA11y(Boolean(item), onClose);

  if (!item) return null;

  async function handleComment(e: React.FormEvent) {
    e.preventDefault();
    if (!item || !body.trim()) return;
    setPosting(true);
    setError(null);
    const res = await addOfficialCommentAction(workspaceSlug, item.id, body.trim());
    setPosting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setBody('');
    onCommentAdded(res.comment);
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={item.title}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-lg flex-col border-l border-[var(--border-strong)] bg-[var(--surface-elevated)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-5 py-4">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={item.category} />
              <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--ink-secondary)]">
                <ThumbsUp className="h-3 w-3" />
                {item.vote_count}
              </span>
              <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-muted)]">
                {dict.source[item.source as keyof typeof dict.source] ?? item.source}
              </span>
            </div>
            <h2 className="text-base font-semibold leading-snug text-[var(--ink)]">
              {item.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.common.close}
            className="rounded-md p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* Status selector */}
          <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3">
            <label htmlFor="drawer-status" className="text-xs font-medium text-[var(--ink-secondary)]">
              {dict.common.status}
            </label>
            <select
              id="drawer-status"
              value={item.status}
              onChange={(e) => onStatusChange(item.id, e.target.value)}
              className="rounded-md border border-[var(--border-strong)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)]"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {dict.status[s]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)] whitespace-pre-wrap">
              {item.description || dict.common.empty}
            </p>
            <p className="pt-2 text-xs text-[var(--ink-muted)]">
              {dict.feedback.authorLabel}:{' '}
              <span className="font-medium text-[var(--ink-secondary)]">
                {item.author_name || dict.feedback.anonymousAuthor}
              </span>{' '}
              ·{' '}
              {new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
                dateStyle: 'medium',
              }).format(new Date(item.created_at))}
            </p>
          </div>

          {/* Comments */}
          <div className="space-y-3 border-t border-[var(--border)] pt-5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
              <MessageSquare className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              {dict.common.comments} ({comments.length})
            </div>

            {comments.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)]">{dict.feedback.noComments}</p>
            ) : (
              <ul className="space-y-2.5">
                {comments.map((c) => (
                  <li
                    key={c.id}
                    className={`rounded-lg border p-3 text-sm ${
                      c.is_official
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]/60'
                        : 'border-[var(--border)] bg-[var(--surface)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-[var(--ink)]">
                        {c.author_name}
                        {c.is_official ? (
                          <span className="inline-flex items-center gap-1 rounded bg-[var(--accent-btn-bg)] px-1.5 py-0.5 text-[10px] font-medium text-white">
                            <ShieldCheck className="h-2.5 w-2.5" />
                            {dict.common.official}
                          </span>
                        ) : null}
                      </span>
                      <span className="text-[var(--ink-muted)]">
                        {new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
                          dateStyle: 'short',
                        }).format(new Date(c.created_at))}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)] whitespace-pre-wrap">
                      {c.body}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Add official comment form */}
        <form
          onSubmit={(e) => void handleComment(e)}
          className="border-t border-[var(--border)] bg-[var(--surface-muted)]/40 p-4 space-y-2"
        >
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={dict.feedback.commentPlaceholder}
            aria-label={dict.feedback.commentPlaceholder}
            rows={3}
            className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
          />
          {error ? <p className="text-xs text-[var(--danger)]">{error}</p> : null}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[var(--ink-muted)]">
              {dict.feedback.officialBadgeHint}
            </span>
            <button
              type="submit"
              disabled={posting || !body.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] px-3 py-1.5 text-xs font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-50 cursor-pointer"
            >
              {posting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              {dict.feedback.postComment}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
