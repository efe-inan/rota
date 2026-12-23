import { getWorkspaceContext } from '@/lib/workspace/context';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { ChangelogStudio } from '@/components/admin/ChangelogStudio';

export default async function ChangelogPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const ctx = await getWorkspaceContext(workspaceSlug);
  const supabase = await createServerSupabaseClient();

  const { data: entries } = await supabase
    .from('changelog_entries')
    .select('id, title, version, label, body_md, status, published_at, created_at')
    .eq('project_id', ctx.project.id)
    .order('created_at', { ascending: false })
    .limit(100);

  return <ChangelogStudio workspaceSlug={ctx.workspace.slug} initialEntries={entries ?? []} />;
}
