'use client';

import { useI18n } from '@/i18n/provider';

const STATUS_STYLES: Record<string, string> = {
  open: 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800/80 dark:text-zinc-300 dark:border-zinc-700',
  planned: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800',
  in_progress: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  shipped: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  closed: 'bg-stone-100 text-stone-500 border-stone-200 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800',
};

const CATEGORY_STYLES: Record<string, string> = {
  feature: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800',
  bug: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
  improvement: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
  integration: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
};

const RELEASE_LABEL_STYLES: Record<string, string> = {
  new: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800',
  improved: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  fixed: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
};

export function StatusBadge({ status }: { status: string }) {
  const { dict } = useI18n();
  const label = dict.status[status as keyof typeof dict.status] ?? status;
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
        STATUS_STYLES[status] ?? STATUS_STYLES.open
      }`}
    >
      {label}
    </span>
  );
}

export function CategoryBadge({ category }: { category: string }) {
  const { dict } = useI18n();
  const label = dict.category[category as keyof typeof dict.category] ?? category;
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
        CATEGORY_STYLES[category] ?? CATEGORY_STYLES.feature
      }`}
    >
      {label}
    </span>
  );
}

export function ReleaseLabelBadge({ label }: { label: string }) {
  const { dict } = useI18n();
  const text = dict.releaseLabel[label as keyof typeof dict.releaseLabel] ?? label;
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
        RELEASE_LABEL_STYLES[label] ?? RELEASE_LABEL_STYLES.new
      }`}
    >
      {text}
    </span>
  );
}
