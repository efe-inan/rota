import { after, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import {
  extractBearerToken,
  hashApiKey,
  hasScope,
  type ApiScope,
} from '@/lib/security/api-keys';
import { buildRateLimitHeaders } from '@/lib/security/rate-limit';

export type ApiAuthResult =
  | {
      ok: true;
      keyId: string;
      workspaceId: string;
      projectId: string;
      scopes: string[];
      headers: Record<string, string>;
    }
  | { ok: false; response: NextResponse };

export async function authenticateApiRequest(
  request: Request,
  requiredScope: ApiScope,
): Promise<ApiAuthResult> {
  const token = extractBearerToken(request.headers.get('authorization'));
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Missing Bearer API key in Authorization header.' },
        { status: 401 },
      ),
    };
  }

  const admin = createAdminClient();
  const hash = hashApiKey(token);

  const { data: apiKey, error: apiKeyErr } = await admin
    .from('api_keys')
    .select('id, workspace_id, project_id, scopes, revoked_at, projects!api_keys_workspace_project_fkey!inner ( workspace_id )')
    .eq('key_hash', hash)
    .maybeSingle();

  if (apiKeyErr) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Authentication service unavailable.' },
        { status: 500 },
      ),
    };
  }

  const projectWsId = (apiKey?.projects as unknown as { workspace_id?: string } | null)?.workspace_id;
  if (!apiKey || apiKey.revoked_at || projectWsId !== apiKey.workspace_id) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Invalid or revoked API key.' },
        { status: 401 },
      ),
    };
  }

  if (!hasScope(apiKey.scopes, requiredScope)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Missing required scope: ${requiredScope}` },
        { status: 403 },
      ),
    };
  }

  const { data: rl, error: rlErr } = await admin.rpc('consume_rate_limit', {
    p_key: `api-key:${apiKey.id}`,
    p_limit: 60,
    p_window_seconds: 60,
  });
  if (rlErr) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Rate limit service unavailable.' },
        { status: 503 },
      ),
    };
  }
  const row = rl?.[0];
  const headers = row
    ? buildRateLimitHeaders({
        limit: 60,
        remaining: row.remaining,
        resetAt: row.reset_at,
      })
    : {};

  if (row && !row.allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Rate limit exceeded (60 requests/min per API key).' },
        { status: 429, headers },
      ),
    };
  }

  // Throttle last_used_at writes inside Next.js after() so Vercel does not abort them
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60_000).toISOString();
  after(async () => {
    await admin
      .from('api_keys')
      .update({ last_used_at: new Date().toISOString() })
      .eq('id', apiKey.id)
      .or(`last_used_at.is.null,last_used_at.lt.${fiveMinutesAgo}`);
  });

  return {
    ok: true,
    keyId: apiKey.id,
    workspaceId: apiKey.workspace_id,
    projectId: apiKey.project_id,
    scopes: apiKey.scopes,
    headers,
  };
}
