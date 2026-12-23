import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, getAuthenticatedUser } from '@/lib/supabase/server';
import { buildRateLimitHeaders, extractClientIp, hashIp } from '@/lib/security/rate-limit';
import { dispatchProjectEvent } from '@/lib/webhooks/dispatch';
import { getAppOrigin } from '@/lib/http/origin';

const schema = z.object({
  projectSlug: z.string().trim().min(1).max(60),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(4000).default(''),
  category: z.enum(['feature', 'bug', 'improvement', 'integration']).default('feature'),
  authorName: z.string().trim().max(80).optional(),
  authorEmail: z.string().trim().email().max(160).optional().or(z.literal('')),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please provide a valid title (min 3 characters) and category.' },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const { data: project } = await admin
    .from('projects')
    .select('id, slug')
    .eq('slug', parsed.data.projectSlug)
    .maybeSingle();

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const ipHash = hashIp(extractClientIp(request.headers), process.env.IP_HASH_SALT || 'rota-ip');
  const { data: rl, error: rlErr } = await admin.rpc('consume_rate_limit', {
    p_key: `portal-fb:${project.id}:${ipHash}`,
    p_limit: 10,
    p_window_seconds: 600,
  });
  if (rlErr) {
    return NextResponse.json({ error: 'Rate limit service unavailable.' }, { status: 503 });
  }
  const rlRow = rl?.[0];
  const rlHeaders = rlRow
    ? buildRateLimitHeaders({
        limit: 10,
        remaining: rlRow.remaining,
        resetAt: rlRow.reset_at,
      })
    : {};

  if (rlRow && !rlRow.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please wait before submitting again.' },
      { status: 429, headers: rlHeaders },
    );
  }

  const user = await getAuthenticatedUser();
  const rawAuthorName = parsed.data.authorName || user?.user_metadata?.full_name || null;
  const authorName = typeof rawAuthorName === 'string' ? rawAuthorName.slice(0, 80) : null;

  const { data: created, error } = await admin
    .from('feedback_items')
    .insert({
      project_id: project.id,
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category,
      status: 'open',
      source: 'portal',
      author_user_id: user?.id ?? null,
      author_name: authorName,
      author_email: parsed.data.authorEmail || user?.email || null,
    })
    .select('id, project_id, title, description, status, category, vote_count, author_name, source, created_at')
    .single();

  if (error || !created) {
    return NextResponse.json(
      { error: 'Could not save feedback.' },
      { status: 500, headers: rlHeaders },
    );
  }

  const origin = getAppOrigin(request);
  after(async () => {
    await dispatchProjectEvent({
      projectId: project.id,
      event: 'feedback.created',
      appOrigin: origin,
      data: {
        id: created.id,
        title: created.title,
        status: created.status,
        category: created.category,
        source: created.source,
      },
    });
  });

  return NextResponse.json({ item: created }, { status: 201, headers: rlHeaders });
}
