import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { buildWidgetCorsHeaders, isOriginAllowed } from '@/lib/security/cors';
import { getAppOrigin } from '@/lib/http/origin';
import { buildRateLimitHeaders, extractClientIp, hashIp } from '@/lib/security/rate-limit';

export async function OPTIONS(request: Request) {
  const origin = request.headers.get('origin');
  return new NextResponse(null, {
    status: 204,
    headers: buildWidgetCorsHeaders(origin, true),
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const projectKey = url.searchParams.get('projectKey')?.trim();
  const origin = request.headers.get('origin');
  const appOrigin = getAppOrigin(request);

  if (!projectKey) {
    return NextResponse.json(
      { error: 'Missing projectKey' },
      { status: 400, headers: buildWidgetCorsHeaders(origin, false) },
    );
  }

  const admin = createAdminClient();
  const { data: project } = await admin
    .from('projects')
    .select('id, name, slug, widget_config, allowed_origins')
    .eq('public_key', projectKey)
    .maybeSingle();

  if (!project) {
    return NextResponse.json(
      { error: 'Project not found' },
      { status: 404, headers: buildWidgetCorsHeaders(origin, false) },
    );
  }

  const allowed = isOriginAllowed(origin, project.allowed_origins ?? [], appOrigin);
  const corsHeaders = buildWidgetCorsHeaders(origin, allowed);

  if (!allowed) {
    return NextResponse.json(
      { error: 'Origin is not permitted for this widget.' },
      { status: 403, headers: corsHeaders },
    );
  }

  const ipHash = hashIp(extractClientIp(request.headers), process.env.IP_HASH_SALT || 'rota-ip');
  const { data: rl, error: rlErr } = await admin.rpc('consume_rate_limit', {
    p_key: `widget-boot:${ipHash}`,
    p_limit: 120,
    p_window_seconds: 60,
  });
  if (rlErr) {
    return NextResponse.json(
      { error: 'Rate limit service unavailable.' },
      { status: 503, headers: corsHeaders },
    );
  }
  const rlRow = rl?.[0];
  const rlHeaders = rlRow
    ? buildRateLimitHeaders({ limit: 120, remaining: rlRow.remaining, resetAt: rlRow.reset_at })
    : {};
  if (rlRow && !rlRow.allowed) {
    return NextResponse.json(
      { error: 'Too many requests.' },
      { status: 429, headers: { ...corsHeaders, ...rlHeaders } },
    );
  }

  const { data: changelog } = await admin
    .from('changelog_entries')
    .select('id, title, version, label, published_at')
    .eq('project_id', project.id)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(5);

  return NextResponse.json(
    {
      project: {
        name: project.name,
        slug: project.slug,
        widget_config: project.widget_config,
      },
      changelog: changelog ?? [],
    },
    {
      headers: {
        ...corsHeaders,
        ...rlHeaders,
        'Cache-Control': 'private, no-store',
      },
    },
  );
}
