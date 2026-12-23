import { NextResponse } from 'next/server';
import { createServerSupabaseClient, getAuthenticatedUser } from '@/lib/supabase/server';
import { DEMO_WORKSPACE_SLUG, resetDemoWorkspace } from '@/lib/demo/seed';
import { getAppOrigin } from '@/lib/http/origin';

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

  try {
    await resetDemoWorkspace(getAppOrigin(request));
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Reset failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
