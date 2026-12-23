import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { createAdminClient, getAuthenticatedUser } from '@/lib/supabase/server';
import {
  VOTER_COOKIE_NAME,
  createSignedVoterToken,
  getVoterSecret,
  verifySignedVoterToken,
} from '@/lib/security/voter-cookie';
import { buildRateLimitHeaders, extractClientIp, hashIp } from '@/lib/security/rate-limit';

const schema = z.object({
  feedbackId: z.string().uuid(),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid feedback ID' }, { status: 400 });
  }

  const admin = createAdminClient();
  const ipHash = hashIp(extractClientIp(request.headers), process.env.IP_HASH_SALT || 'rota-ip');
  const { data: rl, error: rlErr } = await admin.rpc('consume_rate_limit', {
    p_key: `portal-vote:${ipHash}`,
    p_limit: 30,
    p_window_seconds: 60,
  });
  if (rlErr) {
    return NextResponse.json({ error: 'Rate limit service unavailable.' }, { status: 503 });
  }
  const rlRow = rl?.[0];
  const rlHeaders = rlRow
    ? buildRateLimitHeaders({
        limit: 30,
        remaining: rlRow.remaining,
        resetAt: rlRow.reset_at,
      })
    : {};

  if (rlRow && !rlRow.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please slow down.' },
      { status: 429, headers: rlHeaders },
    );
  }

  const user = await getAuthenticatedUser();
  let voterHash: string | null = null;
  let newCookieValue: string | null = null;

  if (!user) {
    const cookieStore = await cookies();
    const existing = cookieStore.get(VOTER_COOKIE_NAME)?.value;
    const secret = getVoterSecret();
    voterHash = verifySignedVoterToken(existing, secret);
    if (!voterHash) {
      const minted = createSignedVoterToken(secret);
      voterHash = minted.voterHash;
      newCookieValue = minted.cookieValue;
    }
  }

  const { data: item } = await admin
    .from('feedback_items')
    .select('id')
    .eq('id', parsed.data.feedbackId)
    .maybeSingle();

  if (!item) {
    return NextResponse.json({ error: 'Feedback item not found' }, { status: 404, headers: rlHeaders });
  }

  const existingQuery = admin
    .from('feedback_votes')
    .select('id')
    .eq('feedback_id', parsed.data.feedbackId);

  const { data: existingVote } = user
    ? await existingQuery.eq('user_id', user.id).maybeSingle()
    : await existingQuery.eq('voter_hash', voterHash!).maybeSingle();

  let voted: boolean;
  if (existingVote) {
    const { error: deleteErr } = await admin
      .from('feedback_votes')
      .delete()
      .eq('id', existingVote.id);
    if (deleteErr) {
      return NextResponse.json(
        { error: 'Could not remove vote.' },
        { status: 500, headers: rlHeaders },
      );
    }
    voted = false;
  } else {
    const insertRes = user
      ? await admin.from('feedback_votes').insert({
          feedback_id: parsed.data.feedbackId,
          user_id: user.id,
        })
      : await admin.from('feedback_votes').insert({
          feedback_id: parsed.data.feedbackId,
          voter_hash: voterHash!,
        });

    if (insertRes.error && insertRes.error.code !== '23505') {
      return NextResponse.json(
        { error: 'Could not record vote.' },
        { status: 500, headers: rlHeaders },
      );
    }
    voted = true;
  }

  const { data: updated, error: updatedErr } = await admin
    .from('feedback_items')
    .select('vote_count')
    .eq('id', parsed.data.feedbackId)
    .single();

  if (updatedErr || !updated) {
    return NextResponse.json(
      { error: 'Could not read updated vote count.' },
      { status: 500, headers: rlHeaders },
    );
  }

  const res = NextResponse.json(
    {
      voted,
      voteCount: updated.vote_count,
    },
    { headers: rlHeaders },
  );

  if (newCookieValue) {
    res.cookies.set(VOTER_COOKIE_NAME, newCookieValue, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  return res;
}
