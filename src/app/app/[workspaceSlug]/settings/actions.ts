'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server';
import { getWorkspaceContext } from '@/lib/workspace/context';
import { canChangeRole, canPerform, type WorkspaceRole } from '@/lib/security/rbac';
import { hashApiKey } from '@/lib/security/api-keys';
import { getServerAppOrigin, slugify } from '@/lib/http/origin';

const generalSchema = z.object({
  workspaceName: z.string().trim().min(2).max(80),
  projectName: z.string().trim().min(2).max(80),
  projectSlug: z
    .string()
    .trim()
    .regex(/^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/),
});

export async function updateGeneralSettingsAction(
  workspaceSlug: string,
  input: { workspaceName: string; projectName: string; projectSlug: string },
) {
  const ctx = await getWorkspaceContext(workspaceSlug);
  if (!canPerform(ctx.role, 'settings:manage')) {
    return { ok: false as const, error: 'Unauthorized' };
  }

  const parsed = generalSchema.safeParse({
    ...input,
    projectSlug: slugify(input.projectSlug),
  });
  if (!parsed.success) {
    return { ok: false as const, error: 'Invalid workspace or project settings.' };
  }

  const supabase = await createServerSupabaseClient();
  const nextSlug = ctx.workspace.is_demo ? ctx.project.slug : parsed.data.projectSlug;

  // Check slug uniqueness before updating workspace name to avoid partial commits
  if (nextSlug !== ctx.project.slug) {
    const admin = createAdminClient();
    const { data: slugConflict } = await admin
      .from('projects')
      .select('id')
      .eq('slug', nextSlug)
      .neq('id', ctx.project.id)
      .maybeSingle();
    if (slugConflict) {
      return { ok: false as const, error: 'That public portal slug is already taken.' };
    }
  }

  const { error: wsErr } = await supabase
    .from('workspaces')
    .update({ name: parsed.data.workspaceName })
    .eq('id', ctx.workspace.id);
  if (wsErr) return { ok: false as const, error: wsErr.message };

  const { error: projErr } = await supabase
    .from('projects')
    .update({
      name: parsed.data.projectName,
      slug: nextSlug,
    })
    .eq('id', ctx.project.id);
  if (projErr) return { ok: false as const, error: projErr.message };

  revalidatePath(`/app/${workspaceSlug}/settings`);
  revalidatePath(`/p/${ctx.project.slug}`);
  revalidatePath(`/p/${nextSlug}`);
  return { ok: true as const, projectSlug: nextSlug };
}

export async function createInviteAction(
  workspaceSlug: string,
  role: 'admin' | 'member',
) {
  const ctx = await getWorkspaceContext(workspaceSlug);
  if (ctx.workspace.is_demo) {
    return { ok: false as const, error: 'Invites are disabled in the live demo workspace.' };
  }
  if (!z.enum(['admin', 'member']).safeParse(role).success) {
    return { ok: false as const, error: 'Invalid invite role.' };
  }
  if (!canPerform(ctx.role, 'invites:manage')) {
    return { ok: false as const, error: 'Unauthorized' };
  }

  const rawToken = randomBytes(24).toString('base64url');
  const tokenHash = hashApiKey(rawToken);
  const expiresAt = new Date(Date.now() + 7 * 86_400_000).toISOString();

  const supabase = await createServerSupabaseClient();
  const { data: invite, error } = await supabase
    .from('workspace_invites')
    .insert({
      workspace_id: ctx.workspace.id,
      role,
      token_hash: tokenHash,
      expires_at: expiresAt,
      created_by: ctx.user.id,
    })
    .select('id, role, expires_at, created_at')
    .single();

  if (error || !invite) {
    return { ok: false as const, error: error?.message || 'Failed to create invite.' };
  }

  revalidatePath(`/app/${workspaceSlug}/settings`);
  return {
    ok: true as const,
    invite,
    inviteUrl: `${getServerAppOrigin()}/invite/${rawToken}`,
  };
}

export async function revokeInviteAction(workspaceSlug: string, inviteId: string) {
  if (!z.string().uuid().safeParse(inviteId).success) {
    return { ok: false as const, error: 'Invalid invite ID.' };
  }
  const ctx = await getWorkspaceContext(workspaceSlug);
  if (ctx.workspace.is_demo) {
    return { ok: false as const, error: 'Invites are disabled in the live demo workspace.' };
  }
  if (!canPerform(ctx.role, 'invites:manage')) {
    return { ok: false as const, error: 'Unauthorized' };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from('workspace_invites')
    .delete()
    .eq('id', inviteId)
    .eq('workspace_id', ctx.workspace.id);

  if (error) return { ok: false as const, error: error.message };
  revalidatePath(`/app/${workspaceSlug}/settings`);
  return { ok: true as const };
}

export async function updateMemberRoleAction(
  workspaceSlug: string,
  targetUserId: string,
  nextRole: WorkspaceRole,
) {
  if (
    !z.string().uuid().safeParse(targetUserId).success ||
    !z.enum(['owner', 'admin', 'member']).safeParse(nextRole).success
  ) {
    return { ok: false as const, error: 'Invalid member or role.' };
  }
  const ctx = await getWorkspaceContext(workspaceSlug);
  const admin = createAdminClient();

  const { data: target } = await admin
    .from('workspace_members')
    .select('user_id, role')
    .eq('workspace_id', ctx.workspace.id)
    .eq('user_id', targetUserId)
    .maybeSingle();

  if (!target) return { ok: false as const, error: 'Member not found.' };

  const { data: targetProfile } = await admin
    .from('profiles')
    .select('is_demo')
    .eq('id', targetUserId)
    .maybeSingle();

  const allowed = canChangeRole(ctx.role, target.role as WorkspaceRole, nextRole, {
    isDemoWorkspace: ctx.workspace.is_demo,
    targetIsDemoOwner: Boolean(targetProfile?.is_demo && target.role === 'owner'),
  });

  if (!allowed) {
    return {
      ok: false as const,
      error: ctx.workspace.is_demo ? 'DEMO_OWNER_LOCKED' : 'Unauthorized',
    };
  }

  // Prevent demoting the sole remaining owner of a workspace
  if (target.role === 'owner' && nextRole !== 'owner') {
    const { count: ownerCount } = await admin
      .from('workspace_members')
      .select('user_id', { count: 'exact', head: true })
      .eq('workspace_id', ctx.workspace.id)
      .eq('role', 'owner');
    if ((ownerCount ?? 0) <= 1) {
      return { ok: false as const, error: 'Workspace must keep at least one owner.' };
    }
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from('workspace_members')
    .update({ role: nextRole })
    .eq('workspace_id', ctx.workspace.id)
    .eq('user_id', targetUserId);

  if (error) return { ok: false as const, error: error.message };
  revalidatePath(`/app/${workspaceSlug}/settings`);
  return { ok: true as const };
}

export async function deleteWorkspaceAction(workspaceSlug: string, confirmSlug: string) {
  const ctx = await getWorkspaceContext(workspaceSlug);
  if (
    !canPerform(ctx.role, 'workspace:delete', {
      isDemoWorkspace: ctx.workspace.is_demo,
    })
  ) {
    return { ok: false as const, error: 'Cannot delete this workspace.' };
  }

  if (confirmSlug.trim() !== ctx.workspace.slug) {
    return { ok: false as const, error: 'Confirmation slug does not match.' };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from('workspaces')
    .delete()
    .eq('id', ctx.workspace.id);

  if (error) return { ok: false as const, error: error.message };
  return { ok: true as const, redirectTo: '/app' };
}
