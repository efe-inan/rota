'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Code2,
  ExternalLink,
  FlaskConical,
  Languages,
  Map,
  Megaphone,
  MessageSquare,
  Moon,
  Search,
  Settings,
  Sun,
  Terminal,
} from 'lucide-react';
import { useI18n } from '@/i18n/provider';
import { useTheme } from '@/components/theme/ThemeProvider';
import { useDialogA11y } from '@/components/shared/useDialogA11y';

export interface PaletteFeedbackItem {
  id: string;
  title: string;
  status: string;
}

export function CommandPalette({
  open,
  onClose,
  workspaceSlug,
  projectSlug,
  feedbackItems,
}: {
  open: boolean;
  onClose: () => void;
  workspaceSlug: string;
  projectSlug: string;
  feedbackItems: PaletteFeedbackItem[];
}) {
  if (!open) return null;
  return (
    <CommandPaletteDialog
      onClose={onClose}
      workspaceSlug={workspaceSlug}
      projectSlug={projectSlug}
      feedbackItems={feedbackItems}
    />
  );
}

function CommandPaletteDialog({
  onClose,
  workspaceSlug,
  projectSlug,
  feedbackItems,
}: {
  onClose: () => void;
  workspaceSlug: string;
  projectSlug: string;
  feedbackItems: PaletteFeedbackItem[];
}) {
  const { locale, dict, setLocale } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useDialogA11y(true, onClose);

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 10);
    return () => clearTimeout(timer);
  }, []);

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const navItems = [
      {
        id: 'nav-feedback',
        group: dict.commandPalette.navigateGroup,
        label: dict.nav.feedback,
        icon: MessageSquare,
        run: () => router.push(`/app/${workspaceSlug}/feedback`),
      },
      {
        id: 'nav-roadmap',
        group: dict.commandPalette.navigateGroup,
        label: dict.nav.roadmap,
        icon: Map,
        run: () => router.push(`/app/${workspaceSlug}/roadmap`),
      },
      {
        id: 'nav-changelog',
        group: dict.commandPalette.navigateGroup,
        label: dict.nav.changelog,
        icon: Megaphone,
        run: () => router.push(`/app/${workspaceSlug}/changelog`),
      },
      {
        id: 'nav-widget',
        group: dict.commandPalette.navigateGroup,
        label: dict.nav.widget,
        icon: Code2,
        run: () => router.push(`/app/${workspaceSlug}/widget`),
      },
      {
        id: 'nav-developers',
        group: dict.commandPalette.navigateGroup,
        label: dict.nav.developers,
        icon: Terminal,
        run: () => router.push(`/app/${workspaceSlug}/developers`),
      },
      {
        id: 'nav-settings',
        group: dict.commandPalette.navigateGroup,
        label: dict.nav.settings,
        icon: Settings,
        run: () => router.push(`/app/${workspaceSlug}/settings`),
      },
    ];

    const quickActions = [
      {
        id: 'act-lang',
        group: dict.commandPalette.actionsGroup,
        label: dict.commandPalette.toggleLanguage,
        icon: Languages,
        run: () => void setLocale(locale === 'en' ? 'tr' : 'en'),
      },
      {
        id: 'act-theme',
        group: dict.commandPalette.actionsGroup,
        label: dict.commandPalette.toggleTheme,
        icon: theme === 'dark' ? Sun : Moon,
        run: () => void toggleTheme(),
      },
      {
        id: 'act-portal',
        group: dict.commandPalette.actionsGroup,
        label: dict.commandPalette.goPortal,
        icon: ExternalLink,
        run: () => router.push(`/p/${projectSlug}`),
      },
      {
        id: 'act-playground',
        group: dict.commandPalette.actionsGroup,
        label: dict.commandPalette.goPlayground,
        icon: FlaskConical,
        run: () => router.push('/playground'),
      },
    ];

    const matchedFeedback = feedbackItems
      .filter((item) => !q || item.title.toLowerCase().includes(q))
      .slice(0, 6)
      .map((item) => ({
        id: `fb-${item.id}`,
        group: dict.commandPalette.feedbackGroup,
        label: item.title,
        icon: ArrowRight,
        run: () =>
          router.push(`/app/${workspaceSlug}/feedback?item=${encodeURIComponent(item.id)}`),
      }));

    return [...navItems, ...quickActions]
      .filter((item) => !q || item.label.toLowerCase().includes(q))
      .concat(matchedFeedback);
  }, [dict, feedbackItems, locale, projectSlug, query, router, setLocale, theme, toggleTheme, workspaceSlug]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % Math.max(entries.length, 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + Math.max(entries.length, 1)) % Math.max(entries.length, 1));
    } else if (e.key === 'Enter' && entries[activeIndex]) {
      e.preventDefault();
      entries[activeIndex].run();
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/35 px-4 pt-[14vh]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={dict.commandPalette.placeholder}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] shadow-xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2 border-b border-[var(--border)] px-3.5 py-2.5">
          <Search className="h-4 w-4 text-[var(--ink-muted)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={dict.commandPalette.placeholder}
            className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
          <kbd className="rounded border border-[var(--border)] bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
            Esc
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-1.5">
          {entries.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-[var(--ink-muted)]">
              {dict.commandPalette.noResults}
            </p>
          ) : (
            entries.map((entry, idx) => {
              const Icon = entry.icon;
              const prevGroup = idx > 0 ? entries[idx - 1].group : null;
              return (
                <div key={entry.id}>
                  {entry.group !== prevGroup ? (
                    <div className="px-2.5 pt-2 pb-1 text-[11px] font-medium text-[var(--ink-muted)]">
                      {entry.group}
                    </div>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      entry.run();
                      onClose();
                    }}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm cursor-pointer ${
                      idx === activeIndex
                        ? 'bg-[var(--surface-muted)] text-[var(--ink)]'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                    <span className="truncate">{entry.label}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
