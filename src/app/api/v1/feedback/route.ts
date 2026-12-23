import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/server';
import { authenticateApiRequest } from '@/lib/api/auth-key';
import { dispatchProjectEvent } from '@/lib/webhooks/dispatch';
import { getAppOrigin } from '@/lib/http/origin';

const createSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(4000).default(''),
  category: z.enum(['feature', 'bug', 'improvement', 'integration']).default('feature'),
  status: z.enum(['open', 'planned', 'in_progress', 'shipped', 'closed']).default('open'),
  authorName: z.string().trim().max(80).optional(),
  authorEmail: z.string().trim().email().max(160).optional().or(z.literal('')),
});

export async function GET(request: Request) {
  const auth = await authenticateApiRequest(request, 'feedback:read');
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const status = url.searchParams.get('status');
  const rawLimit = Number(url.searchParams.get('limit'));
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 100) : 50;

  const admin = createAdminClient();
  let query = admin
    .from('feedback_items')
    .select('id, title, description, status, category, vote_count, source, author_name, created_at, updated_at')
    .eq('project_id', auth.projectId)
    .order('vote_count', { ascending: false })
    .limit(limit);

  if (status) {
    if (!['open', 'planned', 'in_progress', 'shipped', 'closed'].includes(status)) {
      return NextResponse.json(
        { error: 'Invalid status filter.' },
        { status: 400, headers: auth.headers },
      );
    }
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: 'Failed to load feedback.' }, { status: 500, headers: auth.headers });
  }
  return NextResponse.json({ data: data ?? [] }, { headers: auth.headers });
}

export async function POST(request: Request) {
  const auth = await authenticateApiRequest(request, 'feedback:write');
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid feedback payload.', details: parsed.error.flatten() },
      { status: 400, headers: auth.headers },
    );
  }

  const admin = createAdminClient();
  const { data: created, error } = await admin
    .from('feedback_items')
    .insert({
      project_id: auth.projectId,
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category,
      status: parsed.data.status,
      source: 'api',
      author_name: parsed.data.authorName ?? null,
      author_email: parsed.data.authorEmail || null,
    })
    .select('id, title, description, status, category, vote_count, source, author_name, created_at')
    .single();

  if (error || !created) {
    return NextResponse.json(
      { error: 'Failed to create feedback.' },
      { status: 500, headers: auth.headers },
    );
  }

  const origin = getAppOrigin(request);
  after(async () => {
    await dispatchProjectEvent({
      projectId: auth.projectId,
      event: 'feedback.created',
      appOrigin: origin,
      data: {
        id: created.id,
        title: created.title,
        status: created.status,
        category: created.category,
        source: 'api',
      },
    });
  });

  return NextResponse.json({ data: created }, { status: 201, headers: auth.headers });
}
