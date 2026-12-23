import type { Metadata } from 'next';
import Link from 'next/link';
import { hashApiKey } from '@/lib/security/api-keys';
import { createAdminClient, getAuthenticatedUser } from '@/lib/supabase/server';
import { getDictionary, getLocale } from '@/i18n/server';
import { LogoMark } from '@/components/shared/LogoMark';
import { LocaleToggle } from '@/components/shared/LocaleToggle';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { AuthorLinks } from '@/components/shared/AuthorLinks';
import { acceptInviteAction } from './actions';

export const metadata: Metadata = {
  title: 'Workspace Invitation',
  robots: { index: false, follow: false },
};

async function loadInviteData(token: string) {
  const admin = createAdminClient();
  const tokenHash = hashApiKey(token);
  const { data: invite } = await admin
    .from('workspace_invites')
    .select('id, workspace_id, role, expires_at, accepted_by')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  const isExpired = invite ? new Date(invite.expires_at).getTime() <= Date.now() : false;
  const isInvalid = !invite || Boolean(invite.accepted_by);

  let workspaceName = '';
  if (invite && !isInvalid) {
    const { data: ws } = await admin
      .from('workspaces')
      .select('name')
      .eq('id', invite.workspace_id)
      .maybeSingle();
    workspaceName = ws?.name ?? '';
  }

  return { invite, isExpired, isInvalid, workspaceName };
}

export default async function InvitePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const user = await getAuthenticatedUser();

  const loaded = await loadInviteData(token);
  const invite = loaded.invite;
  const isExpired = loaded.isExpired || error === 'expired';
  const isInvalid = loaded.isInvalid || error === 'invalid';
  const workspaceName = loaded.workspaceName;

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[var(--bg)] px-4 py-6">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold">
          <LogoMark className="h-6 w-6" />
          <span>{dict.common.brand}</span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LocaleToggle />
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="mx-auto my-8 w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-xs focus:outline-none">
        <h1 className="text-xl font-semibold">{dict.auth.inviteTitle}</h1>

        {isInvalid ? (
          <p className="mt-3 text-sm text-[var(--danger)]">{dict.auth.inviteInvalid}</p>
        ) : isExpired ? (
          <p className="mt-3 text-sm text-[var(--danger)]">{dict.auth.inviteExpired}</p>
        ) : (
          <div className="mt-3 space-y-4">
            <p className="text-sm text-[var(--ink-secondary)]">
              {dict.auth.inviteSubtitle}
            </p>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-sm">
              <div className="font-medium text-[var(--ink)]">{workspaceName}</div>
              <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                {dict.role[invite!.role as 'admin' | 'member']}
              </div>
            </div>

            {user ? (
              <form action={acceptInviteAction.bind(null, token)}>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[var(--accent-btn-bg)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-btn-hover)] cursor-pointer"
                >
                  {dict.auth.inviteAccept}
                </button>
              </form>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-[var(--ink-muted)]">{dict.auth.inviteLoginPrompt}</p>
                <div className="flex gap-2">
                  <Link
                    href={`/signup?next=${encodeURIComponent(`/invite/${token}`)}`}
                    className="flex-1 rounded-lg bg-[var(--accent-btn-bg)] px-3 py-2 text-center text-sm font-medium text-white hover:bg-[var(--accent-btn-hover)]"
                  >
                    {dict.common.signUp}
                  </Link>
                  <Link
                    href={`/login?next=${encodeURIComponent(`/invite/${token}`)}`}
                    className="flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-center text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                  >
                    {dict.common.signIn}
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-center gap-4 text-xs text-[var(--ink-muted)]">
        <span>{dict.landing.builtBy}</span>
        <AuthorLinks
          portfolioLabel={dict.landing.portfolioLink}
          githubLabel={dict.landing.githubLink}
        />
      </footer>
    </div>
  );
}
