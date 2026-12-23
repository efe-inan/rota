import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/server';
import { authenticateApiRequest } from '@/lib/api/auth-key';
import { dispatchProjectEvent } from '@/lib/webhooks/dispatch';
import { getAppOrigin } from '@/lib/http/origin';

const createSchema = z.object({
  title: z.string().trim().min(2).max(160),
  version: z.string().trim().max(40).nullable().optional(),
  label: z.enum(['new', 'improved', 'fixed']).default('new'),
  bodyMd: z.string().max(20000).default(''),
  status: z.enum(['draft', 'published']).default('draft'),
});

export async function GET(request: Request) {
  const auth = await authenticateApiRequest(request, 'changelog:read');
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const rawLimit = Number(url.searchParams.get('limit'));
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 100) : 25;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('changelog_entries')
    .select('id, title, version, label, body_md, status, published_at, created_at')
    .eq('project_id', auth.projectId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    return NextResponse.json({ error: 'Failed to load changelog.' }, { status: 500, headers: auth.headers });
  }
  return NextResponse.json({ data: data ?? [] }, { headers: auth.headers });
}

export async function POST(request: Request) {
  const auth = await authenticateApiRequest(request, 'changelog:write');
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid changelog payload.', details: parsed.error.flatten() },
      { status: 400, headers: auth.headers },
    );
  }

  const admin = createAdminClient();
  const isPublished = parsed.data.status === 'published';
  const { data: created, error } = await admin
    .from('changelog_entries')
    .insert({
      project_id: auth.projectId,
      title: parsed.data.title,
      version: parsed.data.version ?? null,
      label: parsed.data.label,
      body_md: parsed.data.bodyMd,
      status: parsed.data.status,
      published_at: isPublished ? new Date().toISOString() : null,
    })
    .select('id, title, version, label, body_md, status, published_at, created_at')
    .single();

  if (error || !created) {
    return NextResponse.json(
      { error: 'Failed to create changelog entry.' },
      { status: 500, headers: auth.headers },
    );
  }

  if (isPublished) {
    const origin = getAppOrigin(request);
    after(async () => {
      await dispatchProjectEvent({
        projectId: auth.projectId,
        event: 'changelog.published',
        appOrigin: origin,
        data: {
          id: created.id,
          title: created.title,
          version: created.version,
          label: created.label,
        },
      });
    });
  }

  return NextResponse.json({ data: created }, { status: 201, headers: auth.headers });
}
