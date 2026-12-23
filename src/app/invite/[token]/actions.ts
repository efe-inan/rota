'use server';

import { redirect } from 'next/navigation';
import { hashApiKey } from '@/lib/security/api-keys';
import { createAdminClient, getAuthenticatedUser } from '@/lib/supabase/server';
import { DEMO_WORKSPACE_SLUG } from '@/lib/demo/seed';

export async function acceptInviteAction(token: string) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect(`/signup?next=${encodeURIComponent(`/invite/${token}`)}`);
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('is_demo')
    .eq('id', user.id)
    .maybeSingle();
  if (profile?.is_demo) {
    redirect(`/app/${DEMO_WORKSPACE_SLUG}/feedback`);
  }

  const tokenHash = hashApiKey(token);
  const { data: invite } = await admin
    .from('workspace_invites')
    .select('id, workspace_id, role, accepted_by, expires_at')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (!invite || invite.accepted_by) {
    redirect(`/invite/${token}?error=invalid`);
  }
  if (new Date(invite.expires_at).getTime() <= Date.now()) {
    redirect(`/invite/${token}?error=expired`);
  }

  // If already a member, redirect without burning the single-use invite token
  const { data: existingMember } = await admin
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', invite.workspace_id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (existingMember) {
    const { data: ws } = await admin
      .from('workspaces')
      .select('slug')
      .eq('id', invite.workspace_id)
      .single();
    redirect(ws ? `/app/${ws.slug}/feedback` : '/app');
  }

  const nowIso = new Date().toISOString();
  // Atomically claim the single-use invite token BEFORE inserting membership
  const { data: claimed, error: claimErr } = await admin
    .from('workspace_invites')
    .update({ accepted_by: user.id })
    .eq('id', invite.id)
    .is('accepted_by', null)
    .gt('expires_at', nowIso)
    .select('id, workspace_id, role')
    .maybeSingle();

  if (claimErr || !claimed) {
    redirect(`/invite/${token}?error=invalid`);
  }

  const { error: memberErr } = await admin.from('workspace_members').insert({
    workspace_id: claimed.workspace_id,
    user_id: user.id,
    role: claimed.role,
  });
  if (memberErr && memberErr.code !== '23505') {
    // Roll back the claim on failure
    await admin
      .from('workspace_invites')
      .update({ accepted_by: null })
      .eq('id', claimed.id)
      .eq('accepted_by', user.id);
    redirect(`/invite/${token}?error=invalid`);
  }

  const { data: ws } = await admin
    .from('workspaces')
    .select('slug')
    .eq('id', claimed.workspace_id)
    .single();

  redirect(ws ? `/app/${ws.slug}/feedback` : '/app');
}
