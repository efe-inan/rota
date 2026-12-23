'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Copy, Loader2, Trash2, UserPlus } from 'lucide-react';
import { useI18n } from '@/i18n/provider';
import {
  createInviteAction,
  deleteWorkspaceAction,
  revokeInviteAction,
  updateGeneralSettingsAction,
  updateMemberRoleAction,
} from '@/app/app/[workspaceSlug]/settings/actions';
import type { WorkspaceRole } from '@/lib/security/rbac';

export interface MemberView {
  user_id: string;
  role: WorkspaceRole;
  full_name: string | null;
  email: string | null;
  is_demo: boolean;
}

export interface InviteView {
  id: string;
  role: string;
  expires_at: string;
  created_at: string;
}

export function WorkspaceSettings({
  workspace,
  project,
  role,
  members: initialMembers,
  invites: initialInvites,
}: {
  workspace: { id: string; name: string; slug: string; is_demo: boolean };
  project: { id: string; name: string; slug: string };
  role: WorkspaceRole;
  members: MemberView[];
  invites: InviteView[];
}) {
  const { locale, dict } = useI18n();
  const router = useRouter();
  const isAdmin = role === 'owner' || role === 'admin';
  const isOwner = role === 'owner';

  const [wsName, setWsName] = useState(workspace.name);
  const [projName, setProjName] = useState(project.name);
  const [projSlug, setProjSlug] = useState(project.slug);
  const [savingGeneral, setSavingGeneral] = useState(false);

  const [members, setMembers] = useState(initialMembers);
  const [prevInitialMembers, setPrevInitialMembers] = useState(initialMembers);
  if (prevInitialMembers !== initialMembers) {
    setPrevInitialMembers(initialMembers);
    setMembers(initialMembers);
  }
  const [invites, setInvites] = useState(initialInvites);
  const [prevInitialInvites, setPrevInitialInvites] = useState(initialInvites);
  if (prevInitialInvites !== initialInvites) {
    setPrevInitialInvites(initialInvites);
    setInvites(initialInvites);
  }
  const [inviteRole, setInviteRole] = useState<'admin' | 'member'>('member');
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [creatingInvite, setCreatingInvite] = useState(false);

  const [confirmSlug, setConfirmSlug] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  function notify(kind: 'ok' | 'err', text: string) {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 3200);
  }

  async function handleSaveGeneral(e: React.FormEvent) {
    e.preventDefault();
    setSavingGeneral(true);
    const res = await updateGeneralSettingsAction(workspace.slug, {
      workspaceName: wsName,
      projectName: projName,
      projectSlug: projSlug,
    });
    setSavingGeneral(false);
    if (!res.ok) {
      notify('err', res.error);
      return;
    }
    setProjSlug(res.projectSlug);
    notify('ok', dict.settings.saveGeneralSuccess);
    router.refresh();
  }

  async function handleCreateInvite() {
    setCreatingInvite(true);
    const res = await createInviteAction(workspace.slug, inviteRole);
    setCreatingInvite(false);
    if (!res.ok) {
      notify('err', res.error);
      return;
    }
    setInvites((prev) => [res.invite, ...prev]);
    setGeneratedUrl(res.inviteUrl);
  }

  async function handleRevokeInvite(id: string) {
    const res = await revokeInviteAction(workspace.slug, id);
    if (!res.ok) {
      notify('err', res.error);
      return;
    }
    setInvites((prev) => prev.filter((i) => i.id !== id));
  }

  async function handleRoleChange(userId: string, nextRole: WorkspaceRole) {
    const res = await updateMemberRoleAction(workspace.slug, userId, nextRole);
    if (!res.ok) {
      notify('err', res.error === 'DEMO_OWNER_LOCKED' ? dict.settings.cannotChangeDemoOwner : res.error);
      return;
    }
    setMembers((prev) => prev.map((m) => (m.user_id === userId ? { ...m, role: nextRole } : m)));
    notify('ok', dict.settings.roleUpdated);
  }

  async function handleDeleteWorkspace() {
    setDeleting(true);
    const res = await deleteWorkspaceAction(workspace.slug, confirmSlug);
    setDeleting(false);
    if (!res.ok) {
      notify('err', res.error);
      return;
    }
    router.push(res.redirectTo);
    router.refresh();
  }

  async function copyUrl() {
    if (!generatedUrl) return;
    try {
      await navigator.clipboard.writeText(generatedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify('err', dict.common.errorGeneric);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{dict.settings.title}</h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">{dict.settings.subtitle}</p>
      </div>

      {/* General */}
      <form
        onSubmit={(e) => void handleSaveGeneral(e)}
        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold">{dict.settings.generalHeading}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="s-ws" className="block text-xs font-medium">
              {dict.settings.workspaceName}
            </label>
            <input
              id="s-ws"
              type="text"
              disabled={!isAdmin}
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--ink)] disabled:bg-[var(--surface-muted)]"
            />
          </div>
          <div>
            <label htmlFor="s-proj" className="block text-xs font-medium">
              {dict.settings.projectName}
            </label>
            <input
              id="s-proj"
              type="text"
              disabled={!isAdmin}
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--ink)] disabled:bg-[var(--surface-muted)]"
            />
          </div>
        </div>
        <div>
          <label htmlFor="s-slug" className="block text-xs font-medium">
            {dict.settings.projectSlug}
          </label>
          <div className="mt-1.5 flex max-w-md items-center overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[var(--surface-muted)]">
            <span className="px-2.5 font-mono text-xs text-[var(--ink-muted)]">/p/</span>
            <input
              id="s-slug"
              type="text"
              disabled={!isAdmin || workspace.is_demo}
              value={projSlug}
              onChange={(e) => setProjSlug(e.target.value)}
              className="w-full bg-[var(--input-bg)] px-2.5 py-2 font-mono text-sm text-[var(--ink)] disabled:bg-[var(--surface-muted)]"
            />
          </div>
        </div>
        {isAdmin ? (
          <div>
            <button
              type="submit"
              disabled={savingGeneral}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] px-3.5 py-2 text-xs font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-60 cursor-pointer"
            >
              {savingGeneral ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {dict.common.save}
            </button>
          </div>
        ) : (
          <p className="text-xs text-[var(--ink-muted)]">{dict.widgetStudio.adminOnlyHint}</p>
        )}
      </form>

      {/* Team & Invites */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-5">
        <h2 className="text-sm font-semibold">{dict.settings.teamHeading}</h2>
        <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
          {members.map((m) => {
            const ownerCount = members.filter((x) => x.role === 'owner').length;
            const isLocked =
              (workspace.is_demo && m.is_demo && m.role === 'owner') ||
              (m.role === 'owner' && ownerCount <= 1);
            return (
            <div
              key={m.user_id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
            >
              <div className="min-w-0">
                <p className="font-medium text-[var(--ink)] truncate">
                  {m.full_name || m.email || m.user_id.slice(0, 8)}
                </p>
                {m.email ? (
                  <p className="text-xs text-[var(--ink-muted)] truncate">{m.email}</p>
                ) : null}
              </div>
              {isOwner && !isLocked ? (
                <select
                  aria-label={`Role for ${m.full_name || m.user_id}`}
                  value={m.role}
                  onChange={(e) => void handleRoleChange(m.user_id, e.target.value as WorkspaceRole)}
                  className="rounded-md border border-[var(--border-strong)] bg-[var(--input-bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink)]"
                >
                  <option value="owner">{dict.role.owner}</option>
                  <option value="admin">{dict.role.admin}</option>
                  <option value="member">{dict.role.member}</option>
                </select>
              ) : (
                <span className="rounded-md bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)]">
                  {dict.role[m.role]}
                </span>
              )}
            </div>
            );
          })}
        </div>

        {isAdmin ? (
          <div className="space-y-3 border-t border-[var(--border)] pt-4">
            <h3 className="text-xs font-semibold text-[var(--ink)]">
              {dict.settings.inviteHeading}
            </h3>
            {workspace.is_demo ? (
              <p className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--ink-secondary)]">
                {dict.settings.dangerDemoNotice}
              </p>
            ) : (
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label={dict.settings.inviteRole}
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as 'admin' | 'member')}
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 text-xs font-medium text-[var(--ink)]"
              >
                <option value="member">{dict.role.member}</option>
                <option value="admin">{dict.role.admin}</option>
              </select>
              <button
                type="button"
                disabled={creatingInvite}
                onClick={() => void handleCreateInvite()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-btn-bg)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-btn-hover)] disabled:opacity-60 cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {dict.settings.generateInvite}
              </button>
            </div>
            )}

            {generatedUrl ? (
              <div className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 space-y-1.5">
                <p className="text-xs text-[var(--accent-ink)]">{dict.settings.inviteCreatedHint}</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 truncate rounded border border-[var(--accent-border)] bg-[var(--input-bg)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]">
                    {generatedUrl}
                  </code>
                  <button
                    type="button"
                    onClick={() => void copyUrl()}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--accent-border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--accent-ink)] cursor-pointer"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? dict.common.copied : dict.common.copy}
                  </button>
                </div>
              </div>
            ) : null}

            {invites.length > 0 ? (
              <div className="space-y-1.5 pt-2">
                <p className="text-xs font-medium text-[var(--ink-secondary)]">
                  {dict.settings.activeInvites}
                </p>
                {invites.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                  >
                    <span>
                      <strong className="font-medium">
                        {dict.role[inv.role as 'admin' | 'member']}
                      </strong>{' '}
                      · {dict.settings.expiresLabel}:{' '}
                      {new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
                        dateStyle: 'medium',
                      }).format(new Date(inv.expires_at))}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleRevokeInvite(inv.id)}
                      className="inline-flex items-center gap-1 text-[var(--danger)] hover:underline cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      {dict.settings.revokeInvite}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--ink-muted)]">{dict.settings.noInvites}</p>
            )}
          </div>
        ) : null}
      </section>

      {/* Danger zone */}
      <section className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)]/50 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--danger)]">
          {dict.settings.dangerHeading}
        </h2>
        {workspace.is_demo ? (
          <p className="text-xs text-[var(--danger-ink)]">{dict.settings.dangerDemoNotice}</p>
        ) : isOwner ? (
          <div className="space-y-3">
            <p className="text-xs text-[var(--danger-ink)]">{dict.settings.dangerDeleteHint}</p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={confirmSlug}
                onChange={(e) => setConfirmSlug(e.target.value)}
                placeholder={workspace.slug}
                aria-label={dict.settings.deleteWorkspaceConfirm}
                className="rounded-lg border border-[var(--danger-border)] bg-[var(--input-bg)] px-3 py-1.5 font-mono text-xs text-[var(--ink)]"
              />
              <button
                type="button"
                disabled={deleting || confirmSlug.trim() !== workspace.slug}
                onClick={() => void handleDeleteWorkspace()}
                className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-50 cursor-pointer hover:bg-red-700"
              >
                {dict.settings.deleteWorkspaceButton}
              </button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[var(--ink-secondary)]">{dict.common.unauthorized}</p>
        )}
      </section>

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
