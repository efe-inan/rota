import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/server';
import { buildWidgetCorsHeaders, isOriginAllowed } from '@/lib/security/cors';
import { buildRateLimitHeaders, extractClientIp, hashIp } from '@/lib/security/rate-limit';
import { dispatchProjectEvent } from '@/lib/webhooks/dispatch';
import { getAppOrigin } from '@/lib/http/origin';

const schema = z.object({
  projectKey: z.string().trim().min(4).max(120),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(4000).default(''),
  category: z.enum(['feature', 'bug', 'improvement', 'integration']).default('feature'),
  authorEmail: z.string().trim().email().max(160).optional().or(z.literal('')),
});

export async function OPTIONS(request: Request) {
  const origin = request.headers.get('origin');
  return new NextResponse(null, {
    status: 204,
    headers: buildWidgetCorsHeaders(origin, true),
  });
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  const appOrigin = getAppOrigin(request);
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid widget feedback payload.' },
      { status: 400, headers: buildWidgetCorsHeaders(origin, false) },
    );
  }

  const admin = createAdminClient();
  const { data: project } = await admin
    .from('projects')
    .select('id, slug, allowed_origins')
    .eq('public_key', parsed.data.projectKey)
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
    p_key: `widget-fb:${project.id}:${ipHash}`,
    p_limit: 10,
    p_window_seconds: 600,
  });
  if (rlErr) {
    return NextResponse.json(
      { error: 'Rate limit service unavailable.' },
      { status: 503, headers: corsHeaders },
    );
  }
  const rlRow = rl?.[0];
  const headers = {
    ...corsHeaders,
    ...(rlRow
      ? buildRateLimitHeaders({
          limit: 10,
          remaining: rlRow.remaining,
          resetAt: rlRow.reset_at,
        })
      : {}),
  };

  if (rlRow && !rlRow.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please wait before submitting again.' },
      { status: 429, headers },
    );
  }

  const { data: created, error } = await admin
    .from('feedback_items')
    .insert({
      project_id: project.id,
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category,
      status: 'open',
      source: 'widget',
      author_email: parsed.data.authorEmail || null,
    })
    .select('id, title, status, category, source, created_at')
    .single();

  if (error || !created) {
    return NextResponse.json(
      { error: 'Could not save feedback.' },
      { status: 500, headers },
    );
  }

  after(async () => {
    await dispatchProjectEvent({
      projectId: project.id,
      event: 'feedback.created',
      appOrigin,
      data: {
        id: created.id,
        title: created.title,
        status: created.status,
        category: created.category,
        source: 'widget',
      },
    });
  });

  return NextResponse.json({ item: created }, { status: 201, headers });
}
