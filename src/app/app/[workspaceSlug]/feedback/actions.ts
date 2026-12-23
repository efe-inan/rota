'use server';

import { after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getWorkspaceContext } from '@/lib/workspace/context';
import { dispatchProjectEvent } from '@/lib/webhooks/dispatch';
import { getServerAppOrigin } from '@/lib/http/origin';

const STATUS_VALUES = ['open', 'planned', 'in_progress', 'shipped', 'closed'] as const;
const CATEGORY_VALUES = ['feature', 'bug', 'improvement', 'integration'] as const;

const createSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(4000).default(''),
  category: z.enum(CATEGORY_VALUES).default('feature'),
  status: z.enum(STATUS_VALUES).default('open'),
});

const statusSchema = z.object({
  feedbackId: z.string().uuid(),
  status: z.enum(STATUS_VALUES),
});

const commentSchema = z.object({
  feedbackId: z.string().uuid(),
  body: z.string().trim().min(1).max(2000),
});

export async function createFeedbackAction(
  workspaceSlug: string,
  input: {
    title: string;
    description: string;
    category: string;
    status?: string;
  },
) {
  const ctx = await getWorkspaceContext(workspaceSlug);
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: 'Invalid feedback input.' };
  }

  const supabase = await createServerSupabaseClient();
  const { data: created, error } = await supabase
    .from('feedback_items')
    .insert({
      project_id: ctx.project.id,
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category,
      status: parsed.data.status,
      author_user_id: ctx.user.id,
      author_name: ctx.user.fullName || ctx.user.email || 'Team',
      source: 'admin',
    })
    .select('id, title, description, status, category, vote_count, author_name, source, created_at')
    .single();

  if (error || !created) {
    return { ok: false as const, error: error?.message || 'Failed to create feedback.' };
  }

  const appOrigin = getServerAppOrigin();
  after(async () => {
    await dispatchProjectEvent({
      projectId: ctx.project.id,
      event: 'feedback.created',
      appOrigin,
      data: {
        id: created.id,
        title: created.title,
        status: created.status,
        category: created.category,
        source: created.source,
      },
    });
  });

  revalidatePath(`/app/${workspaceSlug}/feedback`);
  revalidatePath(`/app/${workspaceSlug}/roadmap`);
  revalidatePath(`/p/${ctx.project.slug}`);
  return { ok: true as const, item: created };
}

export async function updateFeedbackStatusAction(
  workspaceSlug: string,
  feedbackId: string,
  status: string,
) {
  const ctx = await getWorkspaceContext(workspaceSlug);
  const parsed = statusSchema.safeParse({ feedbackId, status });
  if (!parsed.success) {
    return { ok: false as const, error: 'Invalid status update.' };
  }

  const supabase = await createServerSupabaseClient();
  const { data: previous } = await supabase
    .from('feedback_items')
    .select('id, title, status, project_id')
    .eq('id', parsed.data.feedbackId)
    .eq('project_id', ctx.project.id)
    .maybeSingle();

  if (!previous) {
    return { ok: false as const, error: 'Feedback item not found.' };
  }

  const { error } = await supabase
    .from('feedback_items')
    .update({ status: parsed.data.status })
    .eq('id', parsed.data.feedbackId)
    .eq('project_id', ctx.project.id);

  if (error) {
    return { ok: false as const, error: error.message };
  }

  if (previous.status !== parsed.data.status) {
    const appOrigin = getServerAppOrigin();
    after(async () => {
      await dispatchProjectEvent({
        projectId: ctx.project.id,
        event: 'feedback.status_changed',
        appOrigin,
        data: {
          id: previous.id,
          title: previous.title,
          previousStatus: previous.status,
          status: parsed.data.status,
        },
      });
    });
  }

  revalidatePath(`/app/${workspaceSlug}/feedback`);
  revalidatePath(`/app/${workspaceSlug}/roadmap`);
  revalidatePath(`/p/${ctx.project.slug}`);
  return { ok: true as const };
}

export async function addOfficialCommentAction(
  workspaceSlug: string,
  feedbackId: string,
  body: string,
) {
  const ctx = await getWorkspaceContext(workspaceSlug);
  const parsed = commentSchema.safeParse({ feedbackId, body });
  if (!parsed.success) {
    return { ok: false as const, error: 'Comment cannot be empty.' };
  }

  const supabase = await createServerSupabaseClient();
  const { data: item } = await supabase
    .from('feedback_items')
    .select('id')
    .eq('id', parsed.data.feedbackId)
    .eq('project_id', ctx.project.id)
    .maybeSingle();

  if (!item) {
    return { ok: false as const, error: 'Feedback item not found.' };
  }

  const { data: comment, error } = await supabase
    .from('feedback_comments')
    .insert({
      feedback_id: parsed.data.feedbackId,
      author_user_id: ctx.user.id,
      body: parsed.data.body,
      is_official: true,
    })
    .select('id, feedback_id, author_user_id, body, is_official, created_at')
    .single();

  if (error || !comment) {
    return { ok: false as const, error: error?.message || 'Could not post comment.' };
  }

  revalidatePath(`/app/${workspaceSlug}/feedback`);
  revalidatePath(`/p/${ctx.project.slug}`);
  return {
    ok: true as const,
    comment: {
      ...comment,
      author_name: ctx.user.fullName || ctx.user.email || 'Team',
    },
  };
}
