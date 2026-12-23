import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { buildWidgetCorsHeaders, isOriginAllowed } from '@/lib/security/cors';
import { getAppOrigin } from '@/lib/http/origin';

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
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    },
  );
}
