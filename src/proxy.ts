import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icon\\.svg|robots\\.txt|sitemap\\.xml|widget\\.js|api/v1/|api/demo/webhook-sink|api/locale|api/theme|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
