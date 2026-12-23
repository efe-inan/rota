'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2 } from 'lucide-react';
import { useI18n } from '@/i18n/provider';

export function DemoLoginButton({
  className = '',
  variant = 'primary',
}: {
  className?: string;
  variant?: 'primary' | 'outline';
}) {
  const { dict } = useI18n();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLaunch() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/demo', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || dict.common.errorGeneric);
        setLoading(false);
        return;
      }
      router.push(data.redirectTo || '/app/acme-cloud/feedback');
      router.refresh();
    } catch {
      setError(dict.common.errorGeneric);
      setLoading(false);
    }
  }

  const styles =
    variant === 'primary'
      ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)]'
      : 'border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-muted)]';

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => void handleLaunch()}
        disabled={loading}
        className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer ${styles} ${className}`}
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {dict.common.launchingDemo}
          </>
        ) : (
          <>
            {dict.common.tryDemo}
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>
      {error ? (
        <p className="text-xs text-[var(--danger)]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
