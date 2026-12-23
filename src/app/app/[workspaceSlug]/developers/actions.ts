'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getWorkspaceContext } from '@/lib/workspace/context';
import { ALL_API_SCOPES, generateApiKey } from '@/lib/security/api-keys';
import { canPerform } from '@/lib/security/rbac';
import {
  ALL_WEBHOOK_EVENTS,
  DEMO_WEBHOOK_SINK_PATH,
  generateWebhookSecret,
  validateWebhookUrl,
} from '@/lib/security/webhooks';
import { getServerAppOrigin } from '@/lib/http/origin';

const createKeySchema = z.object({
  name: z.string().trim().min(2).max(80),
  scopes: z.array(z.enum(ALL_API_SCOPES as [string, ...string[]])).min(1),
});

const createWebhookSchema = z.object({
  url: z.string().trim().url().max(500),
  events: z.array(z.enum(ALL_WEBHOOK_EVENTS as [string, ...string[]])).min(1),
});

export async function createApiKeyAction(
  workspaceSlug: string,
  input: { name: string; scopes: string[] },
) {
  const ctx = await getWorkspaceContext(workspaceSlug);
  if (!canPerform(ctx.role, 'apikeys:manage')) {
    return { ok: false as const, error: 'Unauthorized' };
  }

  const parsed = createKeySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: 'Enter a name and select at least one scope.' };
  }

  const generated = generateApiKey();
  const supabase = await createServerSupabaseClient();
  const { data: created, error } = await supabase
    .from('api_keys')
    .insert({
      workspace_id: ctx.workspace.id,
      project_id: ctx.project.id,
      name: parsed.data.name,
      key_prefix: generated.prefix,
      key_hash: generated.hash,
      scopes: parsed.data.scopes,
      created_by: ctx.user.id,
    })
    .select('id, name, key_prefix, scopes, last_used_at, revoked_at, created_at')
    .single();

  if (error || !created) {
    return { ok: false as const, error: error?.message || 'Failed to create API key.' };
  }

  revalidatePath(`/app/${workspaceSlug}/developers`);
  return { ok: true as const, apiKey: created, plaintext: generated.plaintext };
}

export async function revokeApiKeyAction(workspaceSlug: string, keyId: string) {
  if (!z.string().uuid().safeParse(keyId).success) {
    return { ok: false as const, error: 'Invalid API key ID.' };
  }
  const ctx = await getWorkspaceContext(workspaceSlug);
  if (!canPerform(ctx.role, 'apikeys:manage')) {
    return { ok: false as const, error: 'Unauthorized' };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from('api_keys')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', keyId)
    .eq('workspace_id', ctx.workspace.id);

  if (error) return { ok: false as const, error: error.message };
  revalidatePath(`/app/${workspaceSlug}/developers`);
  return { ok: true as const };
}

export async function createWebhookAction(
  workspaceSlug: string,
  input: { url: string; events: string[] },
) {
  const ctx = await getWorkspaceContext(workspaceSlug);
  if (!canPerform(ctx.role, 'webhooks:manage')) {
    return { ok: false as const, error: 'Unauthorized' };
  }

  const appOrigin = getServerAppOrigin();
  const rawUrl = ctx.workspace.is_demo
    ? `${appOrigin}${DEMO_WEBHOOK_SINK_PATH}`
    : input.url.trim();

  const parsed = createWebhookSchema.safeParse({
    url: rawUrl,
    events: input.events,
  });
  if (!parsed.success) {
    return { ok: false as const, error: 'Enter a valid URL and select at least one event.' };
  }

  const validation = await validateWebhookUrl(parsed.data.url, {
    allowDemoSinkOrigin: appOrigin,
    isDemoWorkspace: ctx.workspace.is_demo,
  });

  if (!validation.ok) {
    return { ok: false as const, error: validation.reason };
  }

  const secret = generateWebhookSecret();
  const supabase = await createServerSupabaseClient();
  const { data: created, error } = await supabase
    .from('webhooks')
    .insert({
      workspace_id: ctx.workspace.id,
      project_id: ctx.project.id,
      url: validation.url.toString(),
      secret,
      events: parsed.data.events,
      is_active: true,
      is_demo_sink: validation.isDemoSink,
    })
    .select('id, url, events, is_active, is_demo_sink, created_at')
    .single();

  if (error || !created) {
    return { ok: false as const, error: error?.message || 'Could not create webhook.' };
  }

  revalidatePath(`/app/${workspaceSlug}/developers`);
  return { ok: true as const, webhook: created, secret };
}

export async function toggleWebhookAction(
  workspaceSlug: string,
  webhookId: string,
  isActive: boolean,
) {
  if (!z.string().uuid().safeParse(webhookId).success) {
    return { ok: false as const, error: 'Invalid webhook ID.' };
  }
  const ctx = await getWorkspaceContext(workspaceSlug);
  if (!canPerform(ctx.role, 'webhooks:manage')) {
    return { ok: false as const, error: 'Unauthorized' };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from('webhooks')
    .update({ is_active: isActive })
    .eq('id', webhookId)
    .eq('workspace_id', ctx.workspace.id);

  if (error) return { ok: false as const, error: error.message };
  revalidatePath(`/app/${workspaceSlug}/developers`);
  return { ok: true as const };
}

export async function deleteWebhookAction(workspaceSlug: string, webhookId: string) {
  if (!z.string().uuid().safeParse(webhookId).success) {
    return { ok: false as const, error: 'Invalid webhook ID.' };
  }
  const ctx = await getWorkspaceContext(workspaceSlug);
  if (!canPerform(ctx.role, 'webhooks:manage')) {
    return { ok: false as const, error: 'Unauthorized' };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from('webhooks')
    .delete()
    .eq('id', webhookId)
    .eq('workspace_id', ctx.workspace.id);

  if (error) return { ok: false as const, error: error.message };
  revalidatePath(`/app/${workspaceSlug}/developers`);
  return { ok: true as const };
}
