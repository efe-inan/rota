import { getWorkspaceContext } from '@/lib/workspace/context';
import { getServerAppOrigin } from '@/lib/http/origin';
import { canPerform } from '@/lib/security/rbac';
import { WidgetStudio } from '@/components/admin/WidgetStudio';

export default async function WidgetStudioPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const ctx = await getWorkspaceContext(workspaceSlug);

  return (
    <WidgetStudio
      workspaceSlug={ctx.workspace.slug}
      project={ctx.project}
      appOrigin={getServerAppOrigin()}
      canManage={canPerform(ctx.role, 'widget:manage')}
    />
  );
}
