import { createHash } from 'node:crypto';

export function hashIp(ip: string, salt: string): string {
  return createHash('sha256').update(`${salt}:${ip}`, 'utf8').digest('hex').slice(0, 32);
}

export function extractClientIp(headers: Headers): string {
  const vercelIp = headers.get('x-vercel-forwarded-for');
  if (vercelIp) {
    return vercelIp.split(',')[0].trim();
  }
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const parts = forwarded.split(',').map((s) => s.trim()).filter(Boolean);
    return parts[parts.length - 1] || '127.0.0.1';
  }
  return '127.0.0.1';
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
