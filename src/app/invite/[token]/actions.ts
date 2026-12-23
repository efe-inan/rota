'use server';

import { redirect } from 'next/navigation';
import { hashApiKey } from '@/lib/security/api-keys';
import { createAdminClient, getAuthenticatedUser } from '@/lib/supabase/server';

export async function acceptInviteAction(token: string) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect(`/signup?next=${encodeURIComponent(`/invite/${token}`)}`);
  }

  const admin = createAdminClient();
  const tokenHash = hashApiKey(token);
  const nowIso = new Date().toISOString();

  // Atomically claim the single-use invite token BEFORE inserting membership
  const { data: claimed, error: claimErr } = await admin
    .from('workspace_invites')
    .update({ accepted_by: user.id })
    .eq('token_hash', tokenHash)
    .is('accepted_by', null)
    .gt('expires_at', nowIso)
    .select('id, workspace_id, role')
    .maybeSingle();

  if (claimErr || !claimed) {
    redirect(`/invite/${token}?error=invalid`);
  }

  // Never overwrite/downgrade an existing member's role
  const { data: existingMember } = await admin
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', claimed.workspace_id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!existingMember) {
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
  }

  const { data: ws } = await admin
    .from('workspaces')
    .select('slug')
    .eq('id', claimed.workspace_id)
    .single();

  redirect(ws ? `/app/${ws.slug}/feedback` : '/app');
}
