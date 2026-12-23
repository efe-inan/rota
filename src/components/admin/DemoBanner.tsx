'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, RotateCcw } from 'lucide-react';
import { useI18n } from '@/i18n/provider';

export function DemoBanner() {
  const { dict } = useI18n();
  const router = useRouter();
  const [resetting, setResetting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleReset() {
    setResetting(true);
    setNotice(null);
    try {
      const res = await fetch('/api/demo/reset', { method: 'POST' });
      if (res.ok) {
        setNotice(dict.common.demoResetDone);
        router.refresh();
      } else {
        setNotice(dict.common.errorGeneric);
      }
    } catch {
      setNotice(dict.common.errorGeneric);
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--warning-border)] bg-[var(--warning-soft)] px-4 py-2 text-xs text-[var(--warning)] lg:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded bg-amber-200/70 px-1.5 py-0.5 font-semibold text-amber-950 dark:bg-amber-900/60 dark:text-amber-200">
          {dict.common.demoWorkspaceBadge}
        </span>
        <span className="text-[var(--warning-ink)]">{dict.demoBanner.message}</span>
        {notice ? <span className="font-medium text-[var(--success)]">{notice}</span> : null}
      </div>
      <button
        type="button"
        onClick={() => void handleReset()}
        disabled={resetting}
        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--warning-border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--warning-ink)] hover:bg-[var(--surface-muted)] disabled:opacity-60 cursor-pointer"
      >
        {resetting ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <RotateCcw className="h-3.5 w-3.5" />
        )}
        {resetting ? dict.common.resettingDemo : dict.common.resetDemo}
      </button>
    </div>
  );
}
