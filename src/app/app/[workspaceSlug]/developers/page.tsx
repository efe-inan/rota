import { getWorkspaceContext } from '@/lib/workspace/context';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getServerAppOrigin } from '@/lib/http/origin';
import { canPerform } from '@/lib/security/rbac';
import {
  DevelopersConsole,
  type ApiKeyView,
  type DeliveryView,
  type WebhookView,
} from '@/components/admin/DevelopersConsole';

export default async function DevelopersPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const ctx = await getWorkspaceContext(workspaceSlug);
  const canManage = canPerform(ctx.role, 'apikeys:manage');

  let keys: ApiKeyView[] = [];
  let webhooks: WebhookView[] = [];
  let deliveries: DeliveryView[] = [];

  if (canManage) {
    const supabase = await createServerSupabaseClient();
    const [{ data: k }, { data: w }] = await Promise.all([
      supabase
        .from('api_keys')
        .select('id, name, key_prefix, scopes, last_used_at, revoked_at, created_at')
        .eq('workspace_id', ctx.workspace.id)
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('webhooks')
        .select('id, url, events, is_active, is_demo_sink, created_at')
        .eq('workspace_id', ctx.workspace.id)
        .order('created_at', { ascending: false })
        .limit(50),
    ]);

    keys = k ?? [];
    webhooks = w ?? [];

    const hookIds = webhooks.map((h) => h.id);
    if (hookIds.length > 0) {
      const { data: d } = await supabase
        .from('webhook_deliveries')
        .select('*')
        .in('webhook_id', hookIds)
        .order('created_at', { ascending: false })
        .limit(30);
      deliveries = d ?? [];
    }
  }

  return (
    <DevelopersConsole
      workspaceSlug={ctx.workspace.slug}
      isDemoWorkspace={ctx.workspace.is_demo}
      appOrigin={getServerAppOrigin()}
      canManage={canManage}
      initialKeys={keys}
      initialWebhooks={webhooks}
      initialDeliveries={deliveries}
    />
  );
}
