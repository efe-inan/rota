import { createHash } from 'node:crypto';

export function hashIp(ip: string, salt: string): string {
  return createHash('sha256').update(`${salt}:${ip}`, 'utf8').digest('hex').slice(0, 32);
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return headers.get('x-real-ip')?.trim() || '127.0.0.1';
}

export function buildRateLimitHeaders(result: {
  limit: number;
  remaining: number;
  resetAt: string;
}): Record<string, string> {
  const resetEpoch = Math.floor(new Date(result.resetAt).getTime() / 1000);
  return {
    'X-RateLimit-Limit': String(result.limit),
    'X-RateLimit-Remaining': String(Math.max(0, result.remaining)),
    'X-RateLimit-Reset': String(Number.isFinite(resetEpoch) ? resetEpoch : 0),
  };
}
