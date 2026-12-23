'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ChevronUp,
  Loader2,
  MessageSquare,
  Plus,
  Search,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useI18n } from '@/i18n/provider';
import { LogoMark } from '@/components/shared/LogoMark';
import { LocaleToggle } from '@/components/shared/LocaleToggle';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { AuthorLinks } from '@/components/shared/AuthorLinks';
import { useDialogA11y } from '@/components/shared/useDialogA11y';
import {
  CategoryBadge,
  ReleaseLabelBadge,
  StatusBadge,
} from '@/components/shared/Badges';

interface PortalItem {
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

interface PortalComment {
  id: string;
  feedback_id: string;
  body: string;
  is_official: boolean;
  created_at: string;
  author_name: string;
}

interface PortalChangelog {
  id: string;
  title: string;
  version: string | null;
  label: string;
  published_at: string | null;
  html: string;
}

const CATEGORIES = ['feature', 'bug', 'improvement', 'integration'] as const;
const STATUS_FILTERS = ['open', 'planned', 'in_progress', 'shipped', 'closed'] as const;
const ROADMAP_COLS = ['planned', 'in_progress', 'shipped'] as const;

export function PublicPortal({
  project,
  initialItems,
  initialComments,
  initialVotedIds,
  changelogEntries,
  isSignedIn,
  adminHref,
}: {
  project: { id: string; name: string; slug: string };
  initialItems: PortalItem[];
  initialComments: PortalComment[];
  initialVotedIds: string[];
  changelogEntries: PortalChangelog[];
  isSignedIn: boolean;
  adminHref: string | null;
}) {
  const { locale, dict } = useI18n();
  const [tab, setTab] = useState<'feedback' | 'roadmap' | 'changelog'>('feedback');
  const [items, setItems] = useState(initialItems);
  const [prevInitialItems, setPrevInitialItems] = useState(initialItems);
  if (prevInitialItems !== initialItems) {
    setPrevInitialItems(initialItems);
    setItems(initialItems);
  }
  const [comments, setComments] = useState(initialComments);
  const [prevInitialComments, setPrevInitialComments] = useState(initialComments);
  if (prevInitialComments !== initialComments) {
    setPrevInitialComments(initialComments);
    setComments(initialComments);
  }
  const [votedIds, setVotedIds] = useState<Set<string>>(() => new Set(initialVotedIds));
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'votes' | 'newest'>('votes');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [postingComment, setPostingComment] = useState(false);

  const [submitOpen, setSubmitOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('feature');
  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const votingInFlight = useRef<Set<string>>(new Set());

  useDialogA11y(submitOpen, () => setSubmitOpen(false));

  function notify(text: string) {
    setToast(text);
    setTimeout(() => setToast(null), 3200);
  }

  const filteredItems = useMemo(() => {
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

  async function toggleVote(feedbackId: string) {
    if (votingInFlight.current.has(feedbackId)) return;
    votingInFlight.current.add(feedbackId);

    const wasVoted = votedIds.has(feedbackId);
    const prevItems = items;
    const prevVoted = new Set(votedIds);

    const nextVoted = new Set(votedIds);
    if (wasVoted) nextVoted.delete(feedbackId);
    else nextVoted.add(feedbackId);
    setVotedIds(nextVoted);
    setItems((curr) =>
      curr.map((i) =>
        i.id === feedbackId
          ? { ...i, vote_count: Math.max(0, i.vote_count + (wasVoted ? -1 : 1)) }
          : i,
      ),
    );

    try {
      const res = await fetch('/api/portal/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedbackId }),
      });
      if (!res.ok) throw new Error('Vote failed');
      const data = await res.json();
      setItems((curr) =>
        curr.map((i) => (i.id === feedbackId ? { ...i, vote_count: data.voteCount } : i)),
      );
      setVotedIds((curr) => {
        const reconciled = new Set(curr);
        if (data.voted) reconciled.add(feedbackId);
        else reconciled.delete(feedbackId);
        return reconciled;
      });
    } catch {
      setItems(prevItems);
      setVotedIds(prevVoted);
      notify(dict.common.errorGeneric);
    } finally {
      votingInFlight.current.delete(feedbackId);
    }
  }

  async function handleSubmitFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch('/api/portal/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectSlug: project.slug,
          title: title.trim(),
          description: description.trim(),
          category,
          authorName: authorName.trim() || undefined,
          authorEmail: authorEmail.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(data.error || dict.common.errorGeneric);
        return;
      }
      setItems((prev) => [data.item, ...prev]);
      setTitle('');
      setDescription('');
      setAuthorName('');
      setAuthorEmail('');
      setSubmitOpen(false);
      notify(dict.portal.submittedSuccess);
    } catch {
      setSubmitError(dict.common.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePostComment(feedbackId: string) {
    const draft = (commentDrafts[feedbackId] ?? '').trim();
    if (!draft) return;
    setPostingComment(true);
    try {
      const res = await fetch('/api/portal/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedbackId, body: draft }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data.error || dict.common.errorGeneric);
        return;
      }
      setComments((prev) => [...prev, data.comment]);
      setCommentDrafts((prev) => ({ ...prev, [feedbackId]: '' }));
    } catch {
      notify(dict.common.errorGeneric);
    } finally {
      setPostingComment(false);
    }
  }

  const tabClass = (key: typeof tab) =>
    `border-b-2 px-1 pb-2.5 text-sm font-medium transition-colors cursor-pointer ${
      tab === key
        ? 'border-[var(--ink)] text-[var(--ink)]'
        : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink)]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-5xl px-4 pt-5 lg:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <LogoMark className="h-6 w-6" />
              <h1 className="text-base font-semibold tracking-tight text-[var(--ink)]">
                {project.name}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ThemeToggle />
              <LocaleToggle />
              {adminHref ? (
                <Link
                  href={adminHref}
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                >
                  {dict.portal.adminLink}
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                >
                  {dict.common.signIn}
                </Link>
              )}
              <button
                type="button"
                onClick={() => setSubmitOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] px-3 py-1.5 text-xs font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                {dict.portal.submitFeedback}
              </button>
            </div>
          </div>

          <nav className="mt-5 flex items-center gap-6" aria-label="Portal sections">
            <button type="button" onClick={() => setTab('feedback')} className={tabClass('feedback')}>
              {dict.portal.feedbackTab}
            </button>
            <button type="button" onClick={() => setTab('roadmap')} className={tabClass('roadmap')}>
              {dict.portal.roadmapTab}
            </button>
            <button type="button" onClick={() => setTab('changelog')} className={tabClass('changelog')}>
              {dict.portal.changelogTab}
            </button>
          </nav>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 py-7 focus:outline-none lg:px-6">
        {tab === 'feedback' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label={dict.feedback.searchPlaceholder}
                  placeholder={dict.feedback.searchPlaceholder}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--input-bg)] py-2 pr-3 pl-9 text-sm text-[var(--ink)]"
                />
              </div>
              <select
                aria-label={dict.feedback.filterStatus}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2.5 py-2 text-xs font-medium text-[var(--ink)]"
              >
                <option value="all">
                  {dict.common.status}: {dict.common.all}
                </option>
                {STATUS_FILTERS.map((s) => (
                  <option key={s} value={s}>
                    {dict.status[s]}
                  </option>
                ))}
              </select>
              <select
                aria-label={dict.feedback.filterCategory}
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2.5 py-2 text-xs font-medium text-[var(--ink)]"
              >
                <option value="all">
                  {dict.common.category}: {dict.common.all}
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
                onChange={(e) => setSortBy(e.target.value as 'votes' | 'newest')}
                className="rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2.5 py-2 text-xs font-medium text-[var(--ink)]"
              >
                <option value="votes">{dict.feedback.sortVotes}</option>
                <option value="newest">{dict.feedback.sortNewest}</option>
              </select>
            </div>

            {filteredItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--ink-muted)]">
                {dict.portal.noResults}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                {filteredItems.map((item) => {
                  const isVoted = votedIds.has(item.id);
                  const itemComments = comments.filter((c) => c.feedback_id === item.id);
                  const isExpanded = expandedId === item.id;

                  return (
                    <div key={item.id} className="p-4">
                      <div className="flex items-start gap-3.5">
                        <button
                          type="button"
                          onClick={() => void toggleVote(item.id)}
                          aria-pressed={isVoted}
                          aria-label={`${item.vote_count} — ${isVoted ? dict.portal.upvoted : dict.portal.upvote}: ${item.title}`}
                          className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                            isVoted
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                              : 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--ink)]'
                          }`}
                        >
                          <ChevronUp className="h-4 w-4" />
                          <span className="text-xs font-semibold tabular-nums leading-none">
                            {item.vote_count}
                          </span>
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setExpandedId(isExpanded ? null : item.id)}
                              className="text-left text-sm font-semibold text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer"
                            >
                              {item.title}
                            </button>
                            <StatusBadge status={item.status} />
                          </div>
                          {item.description ? (
                            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                              {item.description}
                            </p>
                          ) : null}
                          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[var(--ink-muted)]">
                            <CategoryBadge category={item.category} />
                            <button
                              type="button"
                              onClick={() => setExpandedId(isExpanded ? null : item.id)}
                              className="inline-flex items-center gap-1 hover:text-[var(--ink)] cursor-pointer"
                            >
                              <MessageSquare className="h-3.5 w-3.5" />
                              {itemComments.length} {dict.common.comments}
                            </button>
                          </div>

                          {isExpanded ? (
                            <div className="mt-4 space-y-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3.5">
                              {itemComments.length === 0 ? (
                                <p className="text-xs text-[var(--ink-muted)]">
                                  {dict.feedback.noComments}
                                </p>
                              ) : (
                                <ul className="space-y-2">
                                  {itemComments.map((c) => (
                                    <li
                                      key={c.id}
                                      className={`rounded-md border p-2.5 text-xs ${
                                        c.is_official
                                          ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]/70'
                                          : 'border-[var(--border)] bg-[var(--surface)]'
                                      }`}
                                    >
                                      <div className="flex items-center gap-1.5 font-medium text-[var(--ink)]">
                                        {c.author_name}
                                        {c.is_official ? (
                                          <span className="inline-flex items-center gap-0.5 rounded bg-[var(--accent-btn-bg)] px-1.5 py-0.5 text-[10px] text-white">
                                            <ShieldCheck className="h-2.5 w-2.5" />
                                            {dict.common.official}
                                          </span>
                                        ) : null}
                                      </div>
                                      <p className="mt-1 text-[var(--ink-secondary)] whitespace-pre-wrap">
                                        {c.body}
                                      </p>
                                    </li>
                                  ))}
                                </ul>
                              )}

                              {isSignedIn ? (
                                <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                                  <input
                                    type="text"
                                    value={commentDrafts[item.id] ?? ''}
                                    onChange={(e) =>
                                      setCommentDrafts((prev) => ({
                                        ...prev,
                                        [item.id]: e.target.value,
                                      }))
                                    }
                                    aria-label={dict.feedback.commentPlaceholder}
                                    placeholder={dict.feedback.commentPlaceholder}
                                    className="flex-1 rounded-md border border-[var(--border-strong)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                                  />
                                  <button
                                    type="button"
                                    disabled={postingComment || !(commentDrafts[item.id] ?? '').trim()}
                                    onClick={() => void handlePostComment(item.id)}
                                    className="inline-flex items-center gap-1 rounded-md bg-[var(--btn-primary-bg)] px-3 py-1.5 text-xs font-medium text-[var(--btn-primary-ink)] disabled:opacity-50 cursor-pointer"
                                  >
                                    <Send className="h-3 w-3" />
                                    {dict.feedback.postComment}
                                  </button>
                                </div>
                              ) : (
                                <p className="text-xs text-[var(--ink-muted)]">
                                  <Link href="/login" className="text-[var(--accent)] hover:underline">
                                    {dict.feedback.signInToComment}
                                  </Link>
                                </p>
                              )}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}

        {tab === 'roadmap' ? (
          <div className="grid gap-4 lg:grid-cols-3">
            {ROADMAP_COLS.map((col) => {
              const colItems = items
                .filter((i) => i.status === col)
                .sort((a, b) => b.vote_count - a.vote_count);
              return (
                <section
                  key={col}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/50 p-3.5"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-semibold">{dict.status[col]}</h2>
                    <span className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                      {colItems.length}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {colItems.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[var(--ink-muted)]">
                        {dict.roadmap.emptyColumn}
                      </p>
                    ) : (
                      colItems.map((item) => {
                        const isVoted = votedIds.has(item.id);
                        return (
                          <article
                            key={item.id}
                            className="flex items-start justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3"
                          >
                            <div className="space-y-1.5">
                              <h3 className="text-sm font-medium text-[var(--ink)]">
                                {item.title}
                              </h3>
                              <CategoryBadge category={item.category} />
                            </div>
                            <button
                              type="button"
                              onClick={() => void toggleVote(item.id)}
                              aria-pressed={isVoted}
                              aria-label={`${item.vote_count} — ${isVoted ? dict.portal.upvoted : dict.portal.upvote}: ${item.title}`}
                              className={`flex shrink-0 items-center gap-0.5 rounded border px-1.5 py-1 text-xs font-semibold tabular-nums cursor-pointer ${
                                isVoted
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                                  : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink)]'
                              }`}
                            >
                              <ChevronUp className="h-3 w-3" />
                              {item.vote_count}
                            </button>
                          </article>
                        );
                      })
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        ) : null}

        {tab === 'changelog' ? (
          <div className="mx-auto max-w-3xl space-y-6">
            {changelogEntries.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--ink-muted)]">
                {dict.portal.emptyChangelog}
              </div>
            ) : (
              changelogEntries.map((entry) => (
                <article
                  key={entry.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
                    <ReleaseLabelBadge label={entry.label} />
                    {entry.version ? (
                      <span className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)]">
                        {entry.version}
                      </span>
                    ) : null}
                    {entry.published_at ? (
                      <span>
                        {new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
                          dateStyle: 'long',
                        }).format(new Date(entry.published_at))}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mt-2.5 text-lg font-semibold text-[var(--ink)]">
                    {entry.title}
                  </h2>
                  <div
                    className="rota-prose mt-3"
                    dangerouslySetInnerHTML={{ __html: entry.html }}
                  />
                </article>
              ))
            )}
          </div>
        ) : null}
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-4 text-xs text-[var(--ink-muted)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 lg:px-6">
          <Link href="/" className="hover:text-[var(--ink)]">
            {dict.portal.poweredBy}
          </Link>
          <AuthorLinks
            portfolioLabel={dict.landing.portfolioLink}
            githubLabel={dict.landing.githubLink}
          />
        </div>
      </footer>

      {submitOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4"
          onClick={() => setSubmitOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={dict.portal.submitFeedback}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">{dict.portal.submitFeedback}</h2>
              <button
                type="button"
                onClick={() => setSubmitOpen(false)}
                aria-label={dict.common.close}
                className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSubmitFeedback(e)} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="p-title" className="block text-xs font-medium">
                  {dict.feedback.itemTitle}
                </label>
                <input
                  id="p-title"
                  required
                  minLength={3}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-strong)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="p-desc" className="block text-xs font-medium">
                  {dict.feedback.itemDescription}
                </label>
                <textarea
                  id="p-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-strong)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="p-cat" className="block text-xs font-medium">
                  {dict.common.category}
                </label>
                <select
                  id="p-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
                  className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-2.5 py-2 text-sm text-[var(--ink)]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {dict.category[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="p-name" className="block text-xs font-medium">
                    {dict.portal.yourName}
                  </label>
                  <input
                    id="p-name"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="p-email" className="block text-xs font-medium">
                    {dict.portal.yourEmail}
                  </label>
                  <input
                    id="p-email"
                    type="email"
                    value={authorEmail}
                    onChange={(e) => setAuthorEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-sm"
                  />
                </div>
              </div>
              {submitError ? (
                <p
                  role="alert"
                  className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]"
                >
                  {submitError}
                </p>
              ) : null}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmitOpen(false)}
                  className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs font-medium cursor-pointer"
                >
                  {dict.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-btn-bg)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-btn-hover)] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  {dict.portal.submitFeedback}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div
          role="status"
          className="fixed right-5 bottom-5 z-50 rounded-lg border border-[var(--border-strong)] bg-[var(--btn-primary-bg)] px-4 py-2.5 text-xs font-medium text-[var(--btn-primary-ink)] shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
