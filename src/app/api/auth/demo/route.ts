import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import {
  DEMO_USER_EMAIL,
  DEMO_WORKSPACE_SLUG,
  ensureDemoSeeded,
  resyncDemoUserPassword,
} from '@/lib/demo/seed';
import { getAppOrigin } from '@/lib/http/origin';

export async function POST(request: Request) {
  try {
    const demoPassword = process.env.DEMO_USER_PASSWORD;
    if (!demoPassword) {
      return NextResponse.json(
        { error: 'Demo mode is not configured on this server.' },
        { status: 500 },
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
      return NextResponse.json({ error: error.message }, { status: 401 });
    }

    return NextResponse.json({
      redirectTo: `/app/${DEMO_WORKSPACE_SLUG}/feedback`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to start demo session.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
