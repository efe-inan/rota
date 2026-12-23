import { randomUUID } from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/server';
import { deliverWebhook, type WebhookEvent } from '@/lib/security/webhooks';
import type { Json } from '@/types/database';

export async function dispatchProjectEvent(params: {
  projectId: string;
  event: WebhookEvent;
  data: Record<string, unknown>;
  appOrigin: string;
}): Promise<number> {
  const admin = createAdminClient();

  const { data: project } = await admin
    .from('projects')
    .select('id, slug, workspace_id, workspaces ( is_demo )')
    .eq('id', params.projectId)
    .maybeSingle();

  if (!project) return 0;

  const isDemoWorkspace = Boolean(
    (project.workspaces as unknown as { is_demo?: boolean } | null)?.is_demo,
  );

  const { data: hooks } = await admin
    .from('webhooks')
    .select('id, url, secret, events, is_active, is_demo_sink')
    .eq('workspace_id', project.workspace_id)
    .eq('project_id', params.projectId)
    .eq('is_active', true)
    .limit(10);

  const matching = (hooks ?? []).filter((h) => h.events.includes(params.event));
  if (matching.length === 0) return 0;

  const results = await Promise.all(
    matching.map(async (hook) => {
      const deliveryId = randomUUID();
      const payload = {
        id: deliveryId,
        event: params.event,
        project: project.slug,
        createdAt: new Date().toISOString(),
        data: params.data,
      };

      const delivery = await deliverWebhook({
        url: hook.url,
        secret: hook.secret,
        event: params.event,
        deliveryId,
        payload,
        allowDemoSinkOrigin: params.appOrigin,
        isDemoWorkspace,
      });

      const { error: insertErr } = await admin.from('webhook_deliveries').insert({
        id: deliveryId,
        webhook_id: hook.id,
        event_type: params.event,
        payload: payload as unknown as NonNullable<Json>,
        signature: delivery.signature,
        status_code: delivery.statusCode,
        response_body: delivery.responseBody,
        duration_ms: delivery.durationMs,
        success: delivery.ok,
        attempt: 1,
      });
      if (insertErr) {
        console.error('Failed to record webhook delivery:', insertErr.message);
      }

      return delivery.ok ? 1 : 0;
    }),
  );

  return results.reduce<number>((a, b) => a + b, 0);
}
