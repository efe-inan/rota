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

  const { data: invite } = await admin
    .from('workspace_invites')
    .select('id, workspace_id, role, expires_at, accepted_by')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (!invite || invite.accepted_by) {
    redirect(`/invite/${token}?error=invalid`);
  }

  if (new Date(invite.expires_at).getTime() <= Date.now()) {
    redirect(`/invite/${token}?error=expired`);
  }

  await admin.from('workspace_members').upsert(
    {
      workspace_id: invite.workspace_id,
      user_id: user.id,
      role: invite.role,
    },
    { onConflict: 'workspace_id,user_id' },
  );

  await admin
    .from('workspace_invites')
    .update({ accepted_by: user.id })
    .eq('id', invite.id);

  const { data: ws } = await admin
    .from('workspaces')
    .select('slug')
    .eq('id', invite.workspace_id)
    .single();

  redirect(ws ? `/app/${ws.slug}/feedback` : '/app');
}
