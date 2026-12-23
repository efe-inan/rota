'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  Code2,
  ExternalLink,
  FlaskConical,
  LogOut,
  Map,
  Megaphone,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Settings,
  Terminal,
  X,
} from 'lucide-react';
import { useI18n } from '@/i18n/provider';
import { LogoMark } from '@/components/shared/LogoMark';
import { LocaleToggle } from '@/components/shared/LocaleToggle';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { CommandPalette, type PaletteFeedbackItem } from './CommandPalette';
import type { WorkspaceSummary } from '@/lib/workspace/context';

export function AdminSidebar({
  workspace,
  workspaces,
  projectSlug,
  userEmail,
  paletteFeedback,
  children,
  demoBanner,
}: {
  workspace: WorkspaceSummary;
  workspaces: WorkspaceSummary[];
  projectSlug: string;
  userEmail: string | null;
  paletteFeedback: PaletteFeedbackItem[];
  children: React.ReactNode;
  demoBanner?: React.ReactNode;
}) {
  const { dict } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSwitcherOpen(false);
        setMobileOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navItems = [
    { href: `/app/${workspace.slug}/feedback`, label: dict.nav.feedback, icon: MessageSquare },
    { href: `/app/${workspace.slug}/roadmap`, label: dict.nav.roadmap, icon: Map },
    { href: `/app/${workspace.slug}/changelog`, label: dict.nav.changelog, icon: Megaphone },
    { href: `/app/${workspace.slug}/widget`, label: dict.nav.widget, icon: Code2 },
    { href: `/app/${workspace.slug}/developers`, label: dict.nav.developers, icon: Terminal },
    { href: `/app/${workspace.slug}/settings`, label: dict.nav.settings, icon: Settings },
  ];

  async function handleSignOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-3">
      <div className="space-y-4">
        {/* Brand + workspace switcher */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setSwitcherOpen((prev) => !prev)}
            aria-expanded={switcherOpen}
            aria-haspopup="menu"
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-left hover:bg-[var(--surface-muted)] cursor-pointer"
            aria-label={dict.nav.workspaceSwitcher}
          >
            <span className="flex min-w-0 items-center gap-2">
              <LogoMark className="h-5 w-5 shrink-0" />
              <span className="truncate text-sm font-semibold text-[var(--ink)]">
                {workspace.name}
              </span>
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
          </button>

          {switcherOpen ? (
            <div className="absolute left-0 right-0 z-30 mt-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-1 shadow-lg">
              {workspaces.map((ws) => (
                <Link
                  key={ws.id}
                  href={`/app/${ws.slug}/feedback`}
                  onClick={() => {
                    setSwitcherOpen(false);
                    setMobileOpen(false);
                  }}
                  className={`flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium ${
                    ws.id === workspace.id
                      ? 'bg-[var(--surface-muted)] text-[var(--ink)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <span className="truncate">{ws.name}</span>
                  <span className="text-[10px] text-[var(--ink-muted)]">
                    {dict.role[ws.role]}
                  </span>
                </Link>
              ))}
              {!workspace.is_demo ? (
                <>
                  <div className="my-1 h-px bg-[var(--border)]" />
                  <Link
                    href="/onboarding"
                    onClick={() => {
                      setSwitcherOpen(false);
                      setMobileOpen(false);
                    }}
                    className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {dict.nav.newWorkspace}
                  </Link>
                </>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Cmd+K search button */}
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="flex w-full items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--ink-muted)] hover:border-[var(--border-strong)] cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            {dict.nav.commandHint}
          </span>
          <kbd className="rounded border border-[var(--border)] bg-[var(--surface-muted)] px-1 font-mono text-[10px]">
            ⌘K
          </kbd>
        </button>

        {/* Main navigation */}
        <nav className="space-y-0.5" aria-label="Workspace">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-0.5 border-t border-[var(--border)] pt-3">
          <Link
            href={`/p/${projectSlug}`}
            className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
          >
            <span className="flex items-center gap-2">
              <ExternalLink className="h-3.5 w-3.5" />
              {dict.nav.publicPortal}
            </span>
          </Link>
          <Link
            href="/playground"
            className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            {dict.common.playground}
          </Link>
        </div>
      </div>

      <div className="space-y-3 border-t border-[var(--border)] pt-3">
        <div className="flex items-center justify-between gap-1.5 px-1">
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            <LocaleToggle />
          </div>
          <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
            {dict.role[workspace.role]}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="truncate text-xs text-[var(--ink-muted)]">{userEmail ?? ''}</span>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            title={dict.common.signOut}
            aria-label={dict.common.signOut}
            className="rounded-md p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg)]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-[var(--border)] bg-[var(--surface-muted)]/60">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-black/30" onClick={() => setMobileOpen(false)} />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={dict.common.openMenu}
            className="relative z-10 flex w-64 max-w-[82vw] flex-col border-r border-[var(--border)] bg-[var(--bg)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-2">
              <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                {dict.common.brand}
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label={dict.common.close}
                className="rounded-md p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{sidebarContent}</div>
          </aside>
        </div>
      ) : null}

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile topbar */}
        <header className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label={dict.common.openMenu}
            className="rounded-md p-1.5 text-[var(--ink)] hover:bg-[var(--surface-muted)]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="min-w-0 truncate px-2 text-sm font-semibold">{workspace.name}</span>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label={dict.common.search}
            className="rounded-md p-1.5 text-[var(--ink-secondary)]"
          >
            <Search className="h-4 w-4" />
          </button>
        </header>

        {demoBanner}

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 focus:outline-none lg:px-8 lg:py-8"
        >
          {children}
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        workspaceSlug={workspace.slug}
        projectSlug={projectSlug}
        feedbackItems={paletteFeedback}
      />
    </div>
  );
}
