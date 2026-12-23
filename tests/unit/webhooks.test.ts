import { describe, it, expect, vi } from 'vitest';
import {
  createPinnedLookup,
  deliverWebhook,
  generateWebhookSecret,
  isPrivateOrReservedIp,
  signWebhookPayload,
  validateWebhookUrl,
  verifyWebhookSignature,
} from '@/lib/security/webhooks';

describe('webhook signing and verification', () => {
  it('round-trips HMAC-SHA256 signatures and rejects tampering or replay expiry', () => {
    const secret = generateWebhookSecret();
    expect(secret.startsWith('whsec_')).toBe(true);

    const body = JSON.stringify({ event: 'feedback.created', id: '123' });
    const now = 1_700_000_000;
    const signed = signWebhookPayload(secret, body, now);

    expect(signed.header).toMatch(/^t=1700000000,v1=[0-9a-f]{64}$/);
    expect(verifyWebhookSignature(secret, body, signed.header, now + 60)).toBe(true);
    expect(verifyWebhookSignature(secret, body + ' ', signed.header, now + 60)).toBe(false);
    expect(verifyWebhookSignature('whsec_wrong', body, signed.header, now + 60)).toBe(false);
    expect(verifyWebhookSignature(secret, body, signed.header, now + 301)).toBe(false);
    expect(verifyWebhookSignature(secret, body, null, now)).toBe(false);
  });
});

describe('SSRF protection', () => {
  it('blocks private, loopback, link-local, metadata, and IPv4-mapped IPv6 addresses', () => {
    const blocked = [
      '127.0.0.1',
      '127.0.0.42',
      '10.0.0.5',
      '172.16.0.1',
      '172.31.255.254',
      '192.168.1.10',
      '169.254.169.254',
      '0.0.0.0',
      '100.64.0.1',
      '224.0.0.1',
      '::1',
      '::',
      'fc00::1',
      'fd12:3456::1',
      'fe80::1',
      'ff02::1',
      '::ffff:127.0.0.1',
      '::ffff:169.254.169.254',
      '::ffff:10.0.0.1',
      '::ffff:7f00:0001',
      '::127.0.0.1',
      '64:ff9b::127.0.0.1',
      '2002:7f00:0001::',
      '198.18.0.1',
      '192.0.2.10',
    ];
    for (const ip of blocked) {
      expect(isPrivateOrReservedIp(ip), `expected ${ip} to be blocked`).toBe(true);
    }

    const allowed = ['8.8.8.8', '1.1.1.1', '93.184.216.34', '2606:2800:220:1:248:1893:25c8:1946'];
    for (const ip of allowed) {
      expect(isPrivateOrReservedIp(ip), `expected ${ip} to be allowed`).toBe(false);
    }
  });

  it('rejects HTTP URLs, private DNS resolutions, and non-sink URLs in demo workspaces', async () => {
    const httpRes = await validateWebhookUrl('http://example.com/hook', {
      resolveDns: async () => ['93.184.216.34'],
    });
    expect(httpRes.ok).toBe(false);

    const privateDnsRes = await validateWebhookUrl('https://evil.example.com/hook', {
      resolveDns: async () => ['93.184.216.34', '169.254.169.254'],
    });
    expect(privateDnsRes.ok).toBe(false);

    const demoBlocked = await validateWebhookUrl('https://example.com/hook', {
      allowDemoSinkOrigin: 'https://rota.app',
      isDemoWorkspace: true,
      resolveDns: async () => ['93.184.216.34'],
    });
    expect(demoBlocked.ok).toBe(false);

    const demoAllowed = await validateWebhookUrl('http://localhost:3000/api/demo/webhook-sink', {
      allowDemoSinkOrigin: 'http://localhost:3000',
      isDemoWorkspace: true,
    });
    expect(demoAllowed.ok).toBe(true);
    if (demoAllowed.ok) {
      expect(demoAllowed.isDemoSink).toBe(true);
    }

    const nonDemoSinkBlocked = await validateWebhookUrl(
      'https://rota.app/api/demo/webhook-sink',
      {
        allowDemoSinkOrigin: 'https://rota.app',
        isDemoWorkspace: false,
      },
    );
    expect(nonDemoSinkBlocked.ok).toBe(false);

    const pinned = await validateWebhookUrl('https://hooks.example.com/ok', {
      resolveDns: async () => ['93.184.216.34'],
    });
    expect(pinned.ok).toBe(true);
    if (pinned.ok) {
      expect(pinned.pinnedAddress).toEqual({ address: '93.184.216.34', family: 4 });
    }
  });

  it('enforces redirect: error and truncates response body to 1024 characters', async () => {
    const mockFetch = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      expect(init?.redirect).toBe('error');
      return new Response('x'.repeat(2500), { status: 200 });
    });

    const result = await deliverWebhook({
      url: 'https://hooks.example.com/rota',
      secret: 'whsec_testsecret',
      event: 'webhook.test',
      deliveryId: 'del_1',
      payload: { ok: true },
      resolveDns: async () => ['93.184.216.34'],
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(result.ok).toBe(true);
    expect(result.statusCode).toBe(200);
    expect(result.responseBody.length).toBe(1024);
    expect(result.signature).toMatch(/^t=\d+,v1=[0-9a-f]{64}$/);
  });

  it('fails cleanly when outbound fetch rejects due to redirect', async () => {
    const mockFetch = vi.fn(async () => {
      throw new TypeError('redirect mode is set to error');
    });

    const result = await deliverWebhook({
      url: 'https://hooks.example.com/redirect',
      secret: 'whsec_testsecret',
      event: 'feedback.created',
      deliveryId: 'del_2',
      payload: { id: 'f_1' },
      resolveDns: async () => ['93.184.216.34'],
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(result.ok).toBe(false);
    expect(result.statusCode).toBeNull();
  });

  it('supports both single-address and all:true (Node 20+ autoSelectFamily) pinned lookups', () => {
    const lookup = createPinnedLookup({ address: '93.184.216.34', family: 4 });

    let singleRes: unknown = null;
    lookup(
      'hooks.example.com',
      {},
      (err: NodeJS.ErrnoException | null, address: string | { address: string; family: number }[], family?: number) => {
        singleRes = { err, address, family };
      },
    );
    expect(singleRes).toEqual({ err: null, address: '93.184.216.34', family: 4 });

    let allRes: unknown = null;
    lookup(
      'hooks.example.com',
      { all: true },
      (err: NodeJS.ErrnoException | null, addresses: string | { address: string; family: number }[]) => {
        allRes = { err, addresses };
      },
    );
    expect(allRes).toEqual({
      err: null,
      addresses: [{ address: '93.184.216.34', family: 4 }],
    });
  });
});
