import { getWorkspaceContext } from '@/lib/workspace/context';
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server';
import {
  WorkspaceSettings,
  type InviteView,
  type MemberView,
} from '@/components/admin/WorkspaceSettings';
import type { WorkspaceRole } from '@/lib/security/rbac';

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const ctx = await getWorkspaceContext(workspaceSlug);
  const supabase = await createServerSupabaseClient();
  const admin = createAdminClient();

  const { data: rawMembers } = await supabase
    .from('workspace_members')
    .select('user_id, role')
    .eq('workspace_id', ctx.workspace.id);

  const memberIds = (rawMembers ?? []).map((m) => m.user_id);
  const profileMap = new Map<string, { full_name: string | null; is_demo: boolean }>();
  if (memberIds.length > 0) {
    const { data: profiles } = await admin
      .from('profiles')
      .select('id, full_name, is_demo')
      .in('id', memberIds);
    for (const p of profiles ?? []) {
      profileMap.set(p.id, { full_name: p.full_name, is_demo: p.is_demo });
    }
  }

  const members: MemberView[] = (rawMembers ?? []).map((m) => ({
    user_id: m.user_id,
    role: m.role as WorkspaceRole,
    full_name: profileMap.get(m.user_id)?.full_name ?? null,
    email: m.user_id === ctx.user.id ? ctx.user.email : null,
    is_demo: profileMap.get(m.user_id)?.is_demo ?? false,
  }));

  let invites: InviteView[] = [];
  if (ctx.role === 'owner' || ctx.role === 'admin') {
    const { data: rawInvites } = await supabase
      .from('workspace_invites')
      .select('id, role, expires_at, created_at')
      .eq('workspace_id', ctx.workspace.id)
      .is('accepted_by', null)
      .order('created_at', { ascending: false });
    invites = rawInvites ?? [];
  }

  return (
    <WorkspaceSettings
      workspace={ctx.workspace}
      project={ctx.project}
      role={ctx.role}
      members={members}
      invites={invites}
    />
  );
}
