import type { Metadata } from 'next';
import { getWorkspaceContext } from '@/lib/workspace/context';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { DemoBanner } from '@/components/admin/DemoBanner';

export const metadata: Metadata = {
  title: 'Workspace',
  robots: { index: false, follow: false },
};

export default async function WorkspaceLayout({
  params,
  children,
}: {
  params: Promise<{ workspaceSlug: string }>;
  children: React.ReactNode;
}) {
  const { workspaceSlug } = await params;
  const ctx = await getWorkspaceContext(workspaceSlug);
  const supabase = await createServerSupabaseClient();

  const { data: paletteFeedback } = await supabase
    .from('feedback_items')
    .select('id, title, status')
    .eq('project_id', ctx.project.id)
    .order('vote_count', { ascending: false })
    .limit(20);

  return (
    <AdminSidebar
      workspace={ctx.workspace}
      workspaces={ctx.workspaces}
      projectSlug={ctx.project.slug}
      userEmail={ctx.user.email}
      paletteFeedback={paletteFeedback ?? []}
      demoBanner={ctx.workspace.is_demo ? <DemoBanner /> : undefined}
    >
      {children}
    </AdminSidebar>
  );
}
