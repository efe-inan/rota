import { NextResponse } from 'next/server';
import { z } from 'zod';
import { THEME_COOKIE } from '@/lib/theme/server';

const schema = z.object({
  theme: z.enum(['light', 'dark']),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid theme' }, { status: 400 });
  }

  const res = NextResponse.json({ theme: parsed.data.theme });
  res.cookies.set(THEME_COOKIE, parsed.data.theme, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });
  return res;
}
