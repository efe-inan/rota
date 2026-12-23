import { getWorkspaceContext } from '@/lib/workspace/context';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { RoadmapBoard } from '@/components/admin/RoadmapBoard';

export default async function RoadmapPage({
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
    .in('status', ['planned', 'in_progress', 'shipped'])
    .order('vote_count', { ascending: false })
    .limit(100);

  return <RoadmapBoard workspaceSlug={ctx.workspace.slug} initialItems={items ?? []} />;
}
