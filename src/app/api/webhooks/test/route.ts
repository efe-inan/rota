import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, createServerSupabaseClient, getAuthenticatedUser } from '@/lib/supabase/server';
import { deliverWebhook } from '@/lib/security/webhooks';
import { getAppOrigin } from '@/lib/http/origin';
import type { Json } from '@/types/database';

const schema = z.object({
  webhookId: z.string().uuid(),
});

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid webhook ID' }, { status: 400 });

  // RLS ensures only admin/owner of the webhook's workspace can read it
  const supabase = await createServerSupabaseClient();
  const { data: hook } = await supabase
    .from('webhooks')
    .select('id, workspace_id, project_id, url, secret, is_demo_sink, workspaces ( is_demo )')
    .eq('id', parsed.data.webhookId)
    .maybeSingle();

  if (!hook) {
    return NextResponse.json({ error: 'Webhook not found or forbidden.' }, { status: 404 });
  }

  const admin = createAdminClient();
  const { data: rl, error: rlErr } = await admin.rpc('consume_rate_limit', {
    p_key: `wh-test:${hook.workspace_id}`,
    p_limit: 10,
    p_window_seconds: 60,
  });
  if (rlErr) {
    return NextResponse.json({ error: 'Rate limit service unavailable.' }, { status: 503 });
  }
  if (rl?.[0] && !rl[0].allowed) {
    return NextResponse.json({ error: 'Too many test deliveries. Please wait a minute.' }, { status: 429 });
  }

  const isDemoWorkspace = Boolean(
    (hook.workspaces as unknown as { is_demo?: boolean } | null)?.is_demo,
  );
  const deliveryId = randomUUID();
  const payload = {
    id: deliveryId,
    event: 'webhook.test',
    createdAt: new Date().toISOString(),
    data: { message: 'Signed test event from Rota Developers Console.' },
  };

  const result = await deliverWebhook({
    url: hook.url,
    secret: hook.secret,
    event: 'webhook.test',
    deliveryId,
    payload,
    allowDemoSinkOrigin: getAppOrigin(request),
    isDemoWorkspace,
  });

  const { data: delivery } = await admin
    .from('webhook_deliveries')
    .insert({
      id: deliveryId,
      webhook_id: hook.id,
      event_type: 'webhook.test',
      payload: payload as unknown as NonNullable<Json>,
      signature: result.signature,
      status_code: result.statusCode,
      response_body: result.responseBody,
      duration_ms: result.durationMs,
      success: result.ok,
      attempt: 1,
    })
    .select('*')
    .single();

  return NextResponse.json({
    ok: result.ok,
    delivery,
  });
}
