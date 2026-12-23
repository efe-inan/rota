'use client';

import { useI18n } from '@/i18n/provider';
import type { Locale } from '@/i18n/types';

export function LocaleToggle({ className = '' }: { className?: string }) {
  const { locale, dict, setLocale } = useI18n();

  const btnClass = (target: Locale) =>
    `px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
      locale === target
        ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]'
        : 'text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)]'
    }`;

  return (
    <div
      role="group"
      aria-label={dict.common.languageLabel}
      className={`inline-flex items-center gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5 ${className}`}
    >
      <button
        type="button"
        onClick={() => void setLocale('en')}
        aria-pressed={locale === 'en'}
        className={btnClass('en')}
      >
        {dict.common.switchToEn}
      </button>
      <button
        type="button"
        onClick={() => void setLocale('tr')}
        aria-pressed={locale === 'tr'}
        className={btnClass('tr')}
      >
        {dict.common.switchToTr}
      </button>
    </div>
  );
}
