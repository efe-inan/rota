import { describe, it, expect } from 'vitest';
import { buildWidgetCorsHeaders, isOriginAllowed, normalizeOrigin } from '@/lib/security/cors';
import { buildRateLimitHeaders, hashIp } from '@/lib/security/rate-limit';
import { createSignedVoterToken, verifySignedVoterToken } from '@/lib/security/voter-cookie';

describe('CORS origin allowlist', () => {
  it('normalizes exact origins and rejects invalid strings', () => {
    expect(normalizeOrigin('https://app.example.com/path?a=1')).toBe('https://app.example.com');
    expect(normalizeOrigin('not-a-url')).toBeNull();
    expect(normalizeOrigin('ftp://example.com')).toBeNull();
  });

  it('allows same-origin appOrigin and exact allowlisted origins only', () => {
    expect(isOriginAllowed('https://rota.app', [], 'https://rota.app')).toBe(true);
    expect(isOriginAllowed('https://evil.com', [], 'https://rota.app')).toBe(false);
    expect(
      isOriginAllowed('https://client.example.com', ['https://client.example.com'], 'https://rota.app'),
    ).toBe(true);
    expect(
      isOriginAllowed('https://sub.client.example.com', ['https://client.example.com'], 'https://rota.app'),
    ).toBe(false);
    expect(isOriginAllowed('https://any.com', ['*'], 'https://rota.app')).toBe(false);

    const headers = buildWidgetCorsHeaders('https://client.example.com', true);
    expect(headers['Access-Control-Allow-Origin']).toBe('https://client.example.com');
    expect(headers['Vary']).toBe('Origin');

    const denied = buildWidgetCorsHeaders('https://evil.com', false);
    expect(denied['Access-Control-Allow-Origin']).toBeUndefined();
  });
});

describe('rate limit helpers and signed voter cookie', () => {
  it('hashes IPs deterministically with salt and builds headers', () => {
    const h1 = hashIp('203.0.113.10', 'salt-a');
    const h2 = hashIp('203.0.113.10', 'salt-a');
    const h3 = hashIp('203.0.113.10', 'salt-b');
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);

    const headers = buildRateLimitHeaders({
      limit: 60,
      remaining: 57,
      resetAt: '2026-12-23T21:00:00.000Z',
    });
    expect(headers['X-RateLimit-Limit']).toBe('60');
    expect(headers['X-RateLimit-Remaining']).toBe('57');
    expect(headers['X-RateLimit-Reset']).toMatch(/^\d+$/);
  });

  it('signs voter cookies and rejects tampered or wrongly-signed cookies', () => {
    const secret = 'super-secret-voter-key';
    const { cookieValue, voterHash } = createSignedVoterToken(secret);

    expect(verifySignedVoterToken(cookieValue, secret)).toBe(voterHash);
    expect(verifySignedVoterToken(cookieValue + 'x', secret)).toBeNull();
    expect(verifySignedVoterToken(cookieValue, 'other-secret')).toBeNull();
    expect(verifySignedVoterToken(undefined, secret)).toBeNull();
    expect(verifySignedVoterToken('no-dot-here', secret)).toBeNull();
  });
});
