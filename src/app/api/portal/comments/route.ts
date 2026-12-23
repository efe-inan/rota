import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, getAuthenticatedUser } from '@/lib/supabase/server';
import { buildRateLimitHeaders } from '@/lib/security/rate-limit';

const schema = z.object({
  feedbackId: z.string().uuid(),
  body: z.string().trim().min(1).max(2000),
});

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required to comment.' }, { status: 401 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Comment cannot be empty.' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: rl, error: rlErr } = await admin.rpc('consume_rate_limit', {
    p_key: `portal-comment:${user.id}`,
    p_limit: 20,
    p_window_seconds: 600,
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
      { error: 'Too many comments. Please slow down.' },
      { status: 429, headers: rlHeaders },
    );
  }
  const { data: item } = await admin
    .from('feedback_items')
    .select('id, project_id, projects ( workspace_id )')
    .eq('id', parsed.data.feedbackId)
    .maybeSingle();

  if (!item) {
    return NextResponse.json({ error: 'Feedback item not found.' }, { status: 404 });
  }

  const workspaceId = (item.projects as unknown as { workspace_id?: string } | null)?.workspace_id;
  let isOfficial = false;
  if (workspaceId) {
    const { data: membership } = await admin
      .from('workspace_members')
      .select('role')
      .eq('workspace_id', workspaceId)
      .eq('user_id', user.id)
      .maybeSingle();
    isOfficial = Boolean(membership);
  }

  const { data: comment, error } = await admin
    .from('feedback_comments')
    .insert({
      feedback_id: parsed.data.feedbackId,
      author_user_id: user.id,
      body: parsed.data.body,
      is_official: isOfficial,
    })
    .select('id, feedback_id, body, is_official, created_at')
    .single();

  if (error || !comment) {
    return NextResponse.json({ error: 'Could not post comment.' }, { status: 500 });
  }

  const { data: profile } = await admin
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .maybeSingle();

  return NextResponse.json(
    {
      comment: {
        ...comment,
        author_name: profile?.full_name || (isOfficial ? 'Team Member' : 'User'),
      },
    },
    { status: 201, headers: rlHeaders },
  );
}
