'use server';

import { after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createServerSupabaseClient, getAuthenticatedUser } from '@/lib/supabase/server';
import { getWorkspaceContext } from '@/lib/workspace/context';
import { renderSanitizedMarkdown } from '@/lib/security/markdown';
import { dispatchProjectEvent } from '@/lib/webhooks/dispatch';
import { getServerAppOrigin } from '@/lib/http/origin';

const entrySchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(160),
  version: z.string().trim().max(32).optional().nullable(),
  label: z.enum(['new', 'improved', 'fixed']).default('new'),
  bodyMd: z.string().max(20000).default(''),
  status: z.enum(['draft', 'published']).default('draft'),
});

export async function previewMarkdownAction(markdown: string): Promise<string> {
  const user = await getAuthenticatedUser();
  if (!user) return '';
  return renderSanitizedMarkdown(String(markdown ?? '').slice(0, 20000));
}

export async function saveChangelogEntryAction(
  workspaceSlug: string,
  input: {
    id?: string;
    title: string;
    version?: string | null;
    label: string;
    bodyMd: string;
    status: string;
  },
) {
  const ctx = await getWorkspaceContext(workspaceSlug);
  const parsed = entrySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: 'Please check changelog entry fields.' };
  }

  const supabase = await createServerSupabaseClient();
  const isPublishing = parsed.data.status === 'published';

  let wasAlreadyPublished = false;
  if (parsed.data.id) {
    const { data: existing } = await supabase
      .from('changelog_entries')
      .select('id, status, published_at')
      .eq('id', parsed.data.id)
      .eq('project_id', ctx.project.id)
      .maybeSingle();

    if (!existing) {
      return { ok: false as const, error: 'Entry not found.' };
    }
    wasAlreadyPublished = existing.status === 'published';

    const { data: updated, error } = await supabase
      .from('changelog_entries')
      .update({
        title: parsed.data.title,
        version: parsed.data.version || null,
        label: parsed.data.label,
        body_md: parsed.data.bodyMd,
        status: parsed.data.status,
        published_at: isPublishing
          ? existing.published_at || new Date().toISOString()
          : null,
      })
      .eq('id', parsed.data.id)
      .eq('project_id', ctx.project.id)
      .select('*')
      .single();

    if (error || !updated) {
      return { ok: false as const, error: error?.message || 'Update failed.' };
    }

    if (isPublishing && !wasAlreadyPublished) {
      const appOrigin = getServerAppOrigin();
      after(async () => {
        await dispatchProjectEvent({
          projectId: ctx.project.id,
          event: 'changelog.published',
          appOrigin,
          data: {
            id: updated.id,
            title: updated.title,
            version: updated.version,
            label: updated.label,
          },
        });
      });
    }

    revalidatePath(`/app/${workspaceSlug}/changelog`);
    revalidatePath(`/p/${ctx.project.slug}`);
    return { ok: true as const, entry: updated, publishedNow: isPublishing && !wasAlreadyPublished };
  }

  const { data: created, error } = await supabase
    .from('changelog_entries')
    .insert({
      project_id: ctx.project.id,
      title: parsed.data.title,
      version: parsed.data.version || null,
      label: parsed.data.label,
      body_md: parsed.data.bodyMd,
      status: parsed.data.status,
      published_at: isPublishing ? new Date().toISOString() : null,
      author_user_id: ctx.user.id,
    })
    .select('*')
    .single();

  if (error || !created) {
    return { ok: false as const, error: error?.message || 'Creation failed.' };
  }

  if (isPublishing) {
    const appOrigin = getServerAppOrigin();
    after(async () => {
      await dispatchProjectEvent({
        projectId: ctx.project.id,
        event: 'changelog.published',
        appOrigin,
        data: {
          id: created.id,
          title: created.title,
          version: created.version,
          label: created.label,
        },
      });
    });
  }

  revalidatePath(`/app/${workspaceSlug}/changelog`);
  revalidatePath(`/p/${ctx.project.slug}`);
  return { ok: true as const, entry: created, publishedNow: isPublishing };
}

export async function deleteChangelogEntryAction(workspaceSlug: string, entryId: string) {
  if (!z.string().uuid().safeParse(entryId).success) {
    return { ok: false as const, error: 'Invalid changelog ID.' };
  }
  const ctx = await getWorkspaceContext(workspaceSlug);
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from('changelog_entries')
    .delete()
    .eq('id', entryId)
    .eq('project_id', ctx.project.id);

  if (error) {
    return { ok: false as const, error: error.message };
  }

  revalidatePath(`/app/${workspaceSlug}/changelog`);
  revalidatePath(`/p/${ctx.project.slug}`);
  return { ok: true as const };
}
