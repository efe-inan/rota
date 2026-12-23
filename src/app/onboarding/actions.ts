'use server';

import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { createAdminClient, getAuthenticatedUser } from '@/lib/supabase/server';
import { getServerAppOrigin, slugify } from '@/lib/http/origin';

const schema = z.object({
  workspaceName: z.string().trim().min(2).max(80),
  workspaceSlug: z
    .string()
    .trim()
    .regex(/^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/),
  projectName: z.string().trim().min(2).max(80),
});

export async function createWorkspaceAction(input: {
  workspaceName: string;
  workspaceSlug: string;
  projectName: string;
}): Promise<{ ok: true; redirectTo: string } | { ok: false; error: string }> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: 'Unauthorized' };
  }

  const parsed = schema.safeParse({
    ...input,
    workspaceSlug: slugify(input.workspaceSlug || input.workspaceName),
  });
  if (!parsed.success) {
    return { ok: false, error: 'Please check workspace name and URL slug.' };
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('is_demo')
    .eq('id', user.id)
    .maybeSingle();
  if (profile?.is_demo) {
    return { ok: false, error: 'Demo accounts cannot create new workspaces.' };
  }

  const slug = parsed.data.workspaceSlug;

  const [{ data: existingWs }, { data: existingProj }] = await Promise.all([
    admin.from('workspaces').select('id').eq('slug', slug).maybeSingle(),
    admin.from('projects').select('id').eq('slug', slug).maybeSingle(),
  ]);

  if (existingWs || existingProj) {
    return { ok: false, error: 'SLUG_TAKEN' };
  }

  const { data: ws, error: wsErr } = await admin
    .from('workspaces')
    .insert({ name: parsed.data.workspaceName, slug, is_demo: false })
    .select('id, slug')
    .single();

  if (wsErr || !ws) {
    return { ok: false, error: 'Could not create workspace.' };
  }

  const { error: memberErr } = await admin.from('workspace_members').insert({
    workspace_id: ws.id,
    user_id: user.id,
    role: 'owner',
  });

  if (memberErr) {
    await admin.from('workspaces').delete().eq('id', ws.id);
    return { ok: false, error: 'Could not initialize workspace membership.' };
  }

  const publicKey = `proj_pub_${randomBytes(12).toString('base64url')}`;
  const { error: projErr } = await admin.from('projects').insert({
    workspace_id: ws.id,
    name: parsed.data.projectName,
    slug,
    public_key: publicKey,
    allowed_origins: [getServerAppOrigin()],
  });

  if (projErr) {
    await admin.from('workspaces').delete().eq('id', ws.id);
    return { ok: false, error: 'Could not create workspace project.' };
  }

  return { ok: true, redirectTo: `/app/${ws.slug}/feedback` };
}
