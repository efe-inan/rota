import { getWorkspaceContext } from '@/lib/workspace/context';
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server';
import { FeedbackBoard } from '@/components/admin/FeedbackBoard';
import type { FeedbackCommentView } from '@/components/admin/FeedbackDrawer';

export default async function FeedbackPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const ctx = await getWorkspaceContext(workspaceSlug);
  const supabase = await createServerSupabaseClient();

  const { data: items } = await supabase
    .from('feedback_items')
    .select('id, title, description, status, category, vote_count, author_name, source, created_at')
    .eq('project_id', ctx.project.id)
    .order('vote_count', { ascending: false })
    .limit(100);

  const feedbackIds = (items ?? []).map((i) => i.id);
  let comments: FeedbackCommentView[] = [];

  if (feedbackIds.length > 0) {
    const { data: rawComments } = await supabase
      .from('feedback_comments')
      .select('id, feedback_id, author_user_id, body, is_official, created_at')
      .in('feedback_id', feedbackIds)
      .order('created_at', { ascending: true })
      .limit(500);

    const authorIds = Array.from(new Set((rawComments ?? []).map((c) => c.author_user_id)));
    const profileMap = new Map<string, string>();
    if (authorIds.length > 0) {
      const admin = createAdminClient();
      const { data: profiles } = await admin
        .from('profiles')
        .select('id, full_name')
        .in('id', authorIds);
      for (const p of profiles ?? []) {
        if (p.full_name) profileMap.set(p.id, p.full_name);
      }
    }

    comments = (rawComments ?? []).map((c) => ({
      id: c.id,
      feedback_id: c.feedback_id,
      body: c.body,
      is_official: c.is_official,
      created_at: c.created_at,
      author_name: profileMap.get(c.author_user_id) || (c.is_official ? 'Team Member' : 'User'),
    }));
  }

  return (
    <FeedbackBoard
      workspaceSlug={ctx.workspace.slug}
      initialItems={items ?? []}
      initialComments={comments}
    />
  );
}
