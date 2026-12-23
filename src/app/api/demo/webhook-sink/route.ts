import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { verifyWebhookSignature } from '@/lib/security/webhooks';
import { buildRateLimitHeaders, extractClientIp, hashIp } from '@/lib/security/rate-limit';

const MAX_BODY_BYTES = 65_536;

export async function POST(request: Request) {
  const admin = createAdminClient();
  const ipHash = hashIp(extractClientIp(request.headers), process.env.IP_HASH_SALT || 'rota-ip');
  const { data: rl, error: rlErr } = await admin.rpc('consume_rate_limit', {
    p_key: `demo-sink:${ipHash}`,
    p_limit: 60,
    p_window_seconds: 60,
  });
  if (rlErr) {
    return NextResponse.json({ verified: false, error: 'Rate limit service unavailable.' }, { status: 503 });
  }
  const rlRow = rl?.[0];
  const rlHeaders = rlRow
    ? buildRateLimitHeaders({ limit: 60, remaining: rlRow.remaining, resetAt: rlRow.reset_at })
    : {};
  if (rlRow && !rlRow.allowed) {
    return NextResponse.json(
      { verified: false, error: 'Too many requests.' },
      { status: 429, headers: rlHeaders },
    );
  }

  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { verified: false, error: 'Payload too large.' },
      { status: 413, headers: rlHeaders },
    );
  }

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
    return NextResponse.json(
      { verified: false, error: 'Payload too large.' },
      { status: 413, headers: rlHeaders },
    );
  }

  const signature = request.headers.get('x-rota-signature');
  const event = request.headers.get('x-rota-event') || 'unknown';
  const deliveryId = request.headers.get('x-rota-delivery-id') || null;

  if (!signature) {
    return NextResponse.json(
      { verified: false, error: 'Missing X-Rota-Signature header.' },
      { status: 401, headers: rlHeaders },
    );
  }

  const { data: sinkHooks } = await admin
    .from('webhooks')
    .select('secret')
    .eq('is_demo_sink', true)
    .limit(20);

  const matched = (sinkHooks ?? []).some((h) =>
    verifyWebhookSignature(h.secret, rawBody, signature),
  );

  if (!matched) {
    return NextResponse.json(
      { verified: false, error: 'Invalid or expired HMAC-SHA256 signature.' },
      { status: 401, headers: rlHeaders },
    );
  }

  return NextResponse.json(
    {
      verified: true,
      event,
      deliveryId,
      verifiedAt: new Date().toISOString(),
    },
    { headers: rlHeaders },
  );
}
