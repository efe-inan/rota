import { NextResponse } from 'next/server';
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server';
import {
  DEMO_USER_EMAIL,
  DEMO_WORKSPACE_SLUG,
  ensureDemoSeeded,
  resyncDemoUserPassword,
} from '@/lib/demo/seed';
import { getAppOrigin } from '@/lib/http/origin';
import { buildRateLimitHeaders, extractClientIp, hashIp } from '@/lib/security/rate-limit';

export async function POST(request: Request) {
  try {
    const demoPassword = process.env.DEMO_USER_PASSWORD;
    if (!demoPassword) {
      return NextResponse.json(
        { error: 'Demo mode is not configured on this server.' },
        { status: 500 },
      );
    }

    const admin = createAdminClient();
    const ipHash = hashIp(extractClientIp(request.headers), process.env.IP_HASH_SALT || 'rota-ip');
    const { data: rl, error: rlErr } = await admin.rpc('consume_rate_limit', {
      p_key: `demo-auth:${ipHash}`,
      p_limit: 20,
      p_window_seconds: 60,
    });
    if (rlErr) {
      return NextResponse.json({ error: 'Rate limit service unavailable.' }, { status: 503 });
    }
    const rlRow = rl?.[0];
    const rlHeaders = rlRow
      ? buildRateLimitHeaders({ limit: 20, remaining: rlRow.remaining, resetAt: rlRow.reset_at })
      : {};
    if (rlRow && !rlRow.allowed) {
      return NextResponse.json(
        { error: 'Too many demo login attempts. Please wait a minute.' },
        { status: 429, headers: rlHeaders },
      );
    }

    const appOrigin = getAppOrigin(request);
    await ensureDemoSeeded(appOrigin);

    const supabase = await createServerSupabaseClient();
    let { error } = await supabase.auth.signInWithPassword({
      email: DEMO_USER_EMAIL,
      password: demoPassword,
    });

    // If a visitor mutated the shared demo password, resync and retry once
    if (error) {
      await resyncDemoUserPassword();
      const retry = await supabase.auth.signInWithPassword({
        email: DEMO_USER_EMAIL,
        password: demoPassword,
      });
      error = retry.error;
    }

    if (error) {
      return NextResponse.json(
        { error: 'Could not establish demo session.' },
        { status: 401, headers: rlHeaders },
      );
    }

    return NextResponse.json(
      { redirectTo: `/app/${DEMO_WORKSPACE_SLUG}/feedback` },
      { headers: rlHeaders },
    );
  } catch {
    return NextResponse.json({ error: 'Failed to start demo session.' }, { status: 500 });
  }
}
