import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, createServerSupabaseClient, getAuthenticatedUser } from '@/lib/supabase/server';
import { deliverWebhook, type WebhookEvent } from '@/lib/security/webhooks';
import { getAppOrigin } from '@/lib/http/origin';
import type { Json } from '@/types/database';

const schema = z.object({
  deliveryId: z.string().uuid(),
});

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid delivery ID' }, { status: 400 });

  // Verify admin/owner access via RLS
  const supabase = await createServerSupabaseClient();
  const { data: prev } = await supabase
    .from('webhook_deliveries')
    .select('id, webhook_id, event_type, payload, attempt')
    .eq('id', parsed.data.deliveryId)
    .maybeSingle();

  if (!prev) {
    return NextResponse.json({ error: 'Delivery not found or forbidden.' }, { status: 404 });
  }

  const { data: hookMeta } = await supabase
    .from('webhooks')
    .select('id, url, workspaces ( is_demo )')
    .eq('id', prev.webhook_id)
    .maybeSingle();

  if (!hookMeta) {
    return NextResponse.json({ error: 'Webhook not found.' }, { status: 404 });
  }

  const admin = createAdminClient();
  const { data: rl, error: rlErr } = await admin.rpc('consume_rate_limit', {
    p_key: `wh-retry:${user.id}`,
    p_limit: 10,
    p_window_seconds: 60,
  });
  if (rlErr) {
    return NextResponse.json({ error: 'Rate limit service unavailable.' }, { status: 503 });
  }
  if (rl?.[0] && !rl[0].allowed) {
    return NextResponse.json(
      { error: 'Too many retries. Please wait a minute.' },
      { status: 429 },
    );
  }

  const { data: secretRow } = await admin
    .from('webhooks')
    .select('secret')
    .eq('id', hookMeta.id)
    .single();
  if (!secretRow?.secret) {
    return NextResponse.json({ error: 'Webhook secret not available.' }, { status: 500 });
  }

  const isDemoWorkspace = Boolean(
    (hookMeta.workspaces as unknown as { is_demo?: boolean } | null)?.is_demo,
  );
  const newDeliveryId = randomUUID();
  const result = await deliverWebhook({
    url: hookMeta.url,
    secret: secretRow.secret,
    event: prev.event_type as WebhookEvent,
    deliveryId: newDeliveryId,
    payload: prev.payload,
    allowDemoSinkOrigin: getAppOrigin(request),
    isDemoWorkspace,
  });

  const { data: retried, error: insertErr } = await admin
    .from('webhook_deliveries')
    .insert({
      id: newDeliveryId,
      webhook_id: hookMeta.id,
      event_type: prev.event_type,
      payload: prev.payload as unknown as NonNullable<Json>,
      signature: result.signature,
      status_code: result.statusCode,
      response_body: result.responseBody,
      duration_ms: result.durationMs,
      success: result.ok,
      attempt: prev.attempt + 1,
    })
    .select('*')
    .single();

  if (insertErr) {
    return NextResponse.json(
      { error: 'Retry executed but could not be logged.' },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: result.ok, delivery: retried });
}
