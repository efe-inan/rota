import { NextResponse } from 'next/server';
import {
  createAdminClient,
  createServerSupabaseClient,
  getAuthenticatedUser,
} from '@/lib/supabase/server';
import { DEMO_WORKSPACE_SLUG, resetDemoWorkspace } from '@/lib/demo/seed';
import { getAppOrigin } from '@/lib/http/origin';
import { buildRateLimitHeaders } from '@/lib/security/rate-limit';

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = await createServerSupabaseClient();
  const { data: ws } = await supabase
    .from('workspaces')
    .select('id, is_demo')
    .eq('slug', DEMO_WORKSPACE_SLUG)
    .maybeSingle();

  if (!ws || !ws.is_demo) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const admin = createAdminClient();
  const { data: rl, error: rlErr } = await admin.rpc('consume_rate_limit', {
    p_key: `demo-reset:${user.id}`,
    p_limit: 5,
    p_window_seconds: 60,
  });
  if (rlErr) {
    return NextResponse.json({ error: 'Rate limit service unavailable.' }, { status: 503 });
  }
  const rlRow = rl?.[0];
  const rlHeaders = rlRow
    ? buildRateLimitHeaders({ limit: 5, remaining: rlRow.remaining, resetAt: rlRow.reset_at })
    : {};
  if (rlRow && !rlRow.allowed) {
    return NextResponse.json(
      { error: 'Too many demo resets. Please wait a minute.' },
      { status: 429, headers: rlHeaders },
    );
  }

  try {
    await resetDemoWorkspace(getAppOrigin(request));
    return NextResponse.json({ ok: true }, { headers: rlHeaders });
  } catch {
    return NextResponse.json({ error: 'Reset failed.' }, { status: 500, headers: rlHeaders });
  }
}
