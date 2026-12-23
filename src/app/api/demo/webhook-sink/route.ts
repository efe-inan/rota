import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { verifyWebhookSignature } from '@/lib/security/webhooks';

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get('x-rota-signature');
  const event = request.headers.get('x-rota-event') || 'unknown';
  const deliveryId = request.headers.get('x-rota-delivery-id') || null;

  if (!signature) {
    return NextResponse.json(
      { verified: false, error: 'Missing X-Rota-Signature header.' },
      { status: 401 },
    );
  }

  const admin = createAdminClient();
  const { data: sinkHooks } = await admin
    .from('webhooks')
    .select('secret')
    .eq('is_demo_sink', true);

  const matched = (sinkHooks ?? []).some((h) =>
    verifyWebhookSignature(h.secret, rawBody, signature),
  );

  if (!matched) {
    return NextResponse.json(
      { verified: false, error: 'Invalid or expired HMAC-SHA256 signature.' },
      { status: 401 },
    );
  }

  return NextResponse.json({
    verified: true,
    event,
    deliveryId,
    verifiedAt: new Date().toISOString(),
  });
}
