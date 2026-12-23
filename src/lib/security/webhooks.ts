import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { LookupAddress } from 'node:dns';
import { lookup } from 'node:dns/promises';
import https from 'node:https';
import { isIP, type LookupFunction } from 'node:net';

export type WebhookEvent =
  | 'feedback.created'
  | 'feedback.status_changed'
  | 'changelog.published'
  | 'webhook.test';

export const ALL_WEBHOOK_EVENTS: readonly WebhookEvent[] = [
  'feedback.created',
  'feedback.status_changed',
  'changelog.published',
  'webhook.test',
] as const;

export const DEMO_WEBHOOK_SINK_PATH = '/api/demo/webhook-sink';
const MAX_RESPONSE_BYTES = 1024;

export interface PinnedAddress {
  address: string;
  family: 4 | 6;
}

export function generateWebhookSecret(): string {
  return `whsec_${randomBytes(32).toString('hex')}`;
}

export function signWebhookPayload(
  secret: string,
  rawBody: string,
  timestampSec: number = Math.floor(Date.now() / 1000),
): { header: string; timestamp: number; signature: string } {
  const signature = createHmac('sha256', secret)
    .update(`${timestampSec}.${rawBody}`, 'utf8')
    .digest('hex');
  return {
    header: `t=${timestampSec},v1=${signature}`,
    timestamp: timestampSec,
    signature,
  };
}

export function verifyWebhookSignature(
  secret: string,
  rawBody: string,
  header: string | null,
  nowSec: number = Math.floor(Date.now() / 1000),
  toleranceSec = 300,
): boolean {
  if (!header) return false;
  const parts = new Map<string, string>();
  for (const segment of header.split(',')) {
    const idx = segment.indexOf('=');
    if (idx === -1) continue;
    parts.set(segment.slice(0, idx).trim(), segment.slice(idx + 1).trim());
  }

  const tsStr = parts.get('t');
  const providedSig = parts.get('v1');
  if (!tsStr || !providedSig || !/^\d+$/.test(tsStr) || !/^[0-9a-f]{64}$/i.test(providedSig)) {
    return false;
  }

  const ts = Number(tsStr);
  if (!Number.isFinite(ts) || Math.abs(nowSec - ts) > toleranceSec) {
    return false;
  }

  const expected = signWebhookPayload(secret, rawBody, ts).signature;
  const expectedBuf = Buffer.from(expected, 'hex');
  const providedBuf = Buffer.from(providedSig.toLowerCase(), 'hex');
  if (expectedBuf.length !== providedBuf.length) return false;
  return timingSafeEqual(expectedBuf, providedBuf);
}

function isPrivateIpv4(ip: string): boolean {
  const octets = ip.split('.').map(Number);
  if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = octets;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local & cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && octets[2] === 2) return true; // 192.0.2.0/24 (TEST-NET-1)
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 (benchmarking)
  if (a === 198 && b === 51 && octets[2] === 100) return true; // 198.51.100.0/24 (TEST-NET-2)
  if (a === 203 && b === 0 && octets[2] === 113) return true; // 203.0.113.0/24 (TEST-NET-3)
  if (a >= 224) return true; // multicast & reserved (224.0.0.0/4, 240.0.0.0/4)
  return false;
}

function expandIpv6(raw: string): number[] | null {
  const ip = raw.toLowerCase();
  const [headPart, tailPart] = ip.split('::');
  if (ip.split('::').length > 2) return null;

  const parseSide = (side: string): number[] | null => {
    if (!side) return [];
    const tokens = side.split(':');
    const out: number[] = [];
    for (const token of tokens) {
      if (token.includes('.')) {
        const octets = token.split('.').map(Number);
        if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
          return null;
        }
        out.push((octets[0] << 8) | octets[1]);
        out.push((octets[2] << 8) | octets[3]);
      } else {
        if (!/^[0-9a-f]{1,4}$/.test(token)) return null;
        out.push(parseInt(token, 16));
      }
    }
    return out;
  };

  const head = parseSide(headPart);
  const tail = tailPart !== undefined ? parseSide(tailPart) : [];
  if (!head || !tail) return null;

  if (tailPart === undefined) {
    return head.length === 8 ? head : null;
  }

  const missing = 8 - head.length - tail.length;
  if (missing < 0) return null;
  return [...head, ...Array<number>(missing).fill(0), ...tail];
}

export function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.trim().replace(/^\[|\]$/g, '');
  const version = isIP(ip);
  if (version === 4) {
    return isPrivateIpv4(ip);
  }
  if (version !== 6) {
    return true;
  }

  const groups = expandIpv6(ip);
  if (!groups || groups.length !== 8) return true;

  if (groups.every((g) => g === 0)) return true; // ::
  if (groups.slice(0, 7).every((g) => g === 0) && groups[7] === 1) return true; // ::1

  // IPv4-mapped (::ffff:0:0/96) and deprecated IPv4-compatible (::/96) IPv6
  const isV4MappedOrCompatible =
    groups.slice(0, 5).every((g) => g === 0) &&
    (groups[5] === 0xffff || groups[5] === 0);
  if (isV4MappedOrCompatible) {
    const a = (groups[6] >> 8) & 0xff;
    const b = groups[6] & 0xff;
    const c = (groups[7] >> 8) & 0xff;
    const d = groups[7] & 0xff;
    return isPrivateIpv4(`${a}.${b}.${c}.${d}`);
  }

  const first = groups[0];
  if (first === 0x0064 && groups[1] === 0xff9b) return true; // NAT64 64:ff9b::/96 & 64:ff9b:1::/48
  if (first === 0x0100 && groups[1] === 0 && groups[2] === 0 && groups[3] === 0) return true; // discard 100::/64
  if (first === 0x2001 && groups[1] === 0) return true; // Teredo 2001::/32
  if (first === 0x2002) return true; // 6to4 2002::/16
  if ((first & 0xfe00) === 0xfc00) return true; // fc00::/7 (unique local)
  if ((first & 0xffc0) === 0xfe80) return true; // fe80::/10 (link-local)
  if ((first & 0xff00) === 0xff00) return true; // ff00::/8 (multicast)
  return false;
}

async function defaultResolveDns(host: string): Promise<string[]> {
  const records = await lookup(host, { all: true });
  return records.map((r) => r.address);
}

export async function validateWebhookUrl(
  rawUrl: string,
  opts?: {
    allowDemoSinkOrigin?: string;
    isDemoWorkspace?: boolean;
    resolveDns?: (host: string) => Promise<string[]>;
  },
): Promise<
  | { ok: true; url: URL; isDemoSink: boolean; pinnedAddress: PinnedAddress | null }
  | { ok: false; reason: string }
> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: 'Invalid URL format.' };
  }

  let demoSinkOrigin: string | null = null;
  if (opts?.allowDemoSinkOrigin) {
    try {
      demoSinkOrigin = new URL(opts.allowDemoSinkOrigin).origin;
    } catch {
      demoSinkOrigin = null;
    }
  }

  const matchesDemoSink =
    Boolean(demoSinkOrigin) &&
    parsed.origin === demoSinkOrigin &&
    parsed.pathname === DEMO_WEBHOOK_SINK_PATH;

  if (opts?.isDemoWorkspace) {
    if (!matchesDemoSink) {
      return {
        ok: false,
        reason: `Demo workspace webhooks must target ${DEMO_WEBHOOK_SINK_PATH}.`,
      };
    }
    return { ok: true, url: parsed, isDemoSink: true, pinnedAddress: null };
  }

  // Non-demo workspaces must never register the internal demo sink URL
  if (matchesDemoSink || parsed.pathname === DEMO_WEBHOOK_SINK_PATH) {
    return {
      ok: false,
      reason: 'The internal demo webhook sink is reserved for the demo workspace.',
    };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Webhook URL must use HTTPS.' };
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '');
  if (!hostname) {
    return { ok: false, reason: 'Webhook hostname is missing.' };
  }

  if (hostname === 'localhost' || hostname.endsWith('.localhost')) {
    return { ok: false, reason: 'Localhost webhook targets are blocked.' };
  }

  const literalFamily = isIP(hostname);
  if (literalFamily !== 0) {
    if (isPrivateOrReservedIp(hostname)) {
      return { ok: false, reason: 'Private or reserved IP targets are blocked.' };
    }
    return {
      ok: true,
      url: parsed,
      isDemoSink: false,
      pinnedAddress: { address: hostname, family: literalFamily === 6 ? 6 : 4 },
    };
  }

  const resolver = opts?.resolveDns ?? defaultResolveDns;
  let addresses: string[];
  try {
    addresses = await resolver(hostname);
  } catch {
    return { ok: false, reason: 'Could not resolve webhook hostname.' };
  }

  if (addresses.length === 0) {
    return { ok: false, reason: 'Webhook hostname resolved to no addresses.' };
  }

  for (const addr of addresses) {
    if (isPrivateOrReservedIp(addr)) {
      return { ok: false, reason: 'Webhook hostname resolves to a private or reserved IP.' };
    }
  }

  const primary = addresses[0];
  const primaryFamily = isIP(primary) === 6 ? 6 : 4;
  return {
    ok: true,
    url: parsed,
    isDemoSink: false,
    pinnedAddress: { address: primary, family: primaryFamily },
  };
}

export function createPinnedLookup(pinned: PinnedAddress): LookupFunction {
  return (_hostname, options, callback) => {
    if (options && typeof options === 'object' && 'all' in options && options.all) {
      (
        callback as unknown as (
          err: NodeJS.ErrnoException | null,
          addresses: LookupAddress[],
        ) => void
      )(null, [{ address: pinned.address, family: pinned.family }]);
      return;
    }
    callback(null, pinned.address, pinned.family);
  };
}

function postPinnedHttps(params: {
  url: URL;
  pinned: PinnedAddress;
  rawBody: string;
  headers: Record<string, string>;
  timeoutMs: number;
}): Promise<{ statusCode: number; responseBody: string; ok: boolean }> {
  return new Promise((resolve, reject) => {
    const bareHost = params.url.hostname.replace(/^\[|\]$/g, '');
    let settled = false;

    const req = https.request(
      {
        protocol: 'https:',
        hostname: bareHost,
        port: params.url.port ? Number(params.url.port) : 443,
        path: `${params.url.pathname}${params.url.search}`,
        method: 'POST',
        headers: {
          ...params.headers,
          'Content-Length': String(Buffer.byteLength(params.rawBody, 'utf8')),
        },
        ...(isIP(bareHost) === 0 ? { servername: bareHost } : {}),
        timeout: params.timeoutMs,
        lookup: createPinnedLookup(params.pinned),
      },
      (res) => {
        const chunks: Buffer[] = [];
        let received = 0;

        const finish = () => {
          if (settled) return;
          settled = true;
          clearTimeout(hardTimer);
          const statusCode = res.statusCode ?? 0;
          const text = Buffer.concat(chunks)
            .toString('utf8')
            .replace(/\uFFFD+$/, '')
            .slice(0, MAX_RESPONSE_BYTES);
          resolve({
            statusCode,
            responseBody: text,
            ok: statusCode >= 200 && statusCode < 300,
          });
        };

        res.on('data', (chunk: Buffer) => {
          const remaining = MAX_RESPONSE_BYTES - received;
          if (remaining > 0) {
            chunks.push(chunk.subarray(0, remaining));
            received += Math.min(chunk.length, remaining);
          }
          if (received >= MAX_RESPONSE_BYTES) {
            res.destroy();
            finish();
          }
        });
        res.on('end', finish);
        res.on('close', finish);
        res.on('error', (err) => {
          if (!settled) {
            settled = true;
            clearTimeout(hardTimer);
            reject(err);
          }
        });
      },
    );

    const hardTimer = setTimeout(() => {
      req.destroy(new Error(`Webhook request timed out after ${params.timeoutMs}ms`));
    }, params.timeoutMs);

    req.on('timeout', () => {
      req.destroy(new Error(`Webhook request timed out after ${params.timeoutMs}ms`));
    });
    req.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(hardTimer);
        reject(err);
      }
    });
    req.write(params.rawBody);
    req.end();
  });
}

export async function deliverWebhook(params: {
  url: string;
  secret: string;
  event: WebhookEvent;
  deliveryId: string;
  payload: unknown;
  allowDemoSinkOrigin?: string;
  isDemoWorkspace?: boolean;
  fetchImpl?: typeof fetch;
  resolveDns?: (host: string) => Promise<string[]>;
  timeoutMs?: number;
}): Promise<{
  ok: boolean;
  statusCode: number | null;
  responseBody: string;
  durationMs: number;
  signature: string;
}> {
  const rawBody = JSON.stringify(params.payload);
  const signed = signWebhookPayload(params.secret, rawBody);
  const timeoutMs = params.timeoutMs ?? 5000;

  const check = await validateWebhookUrl(params.url, {
    allowDemoSinkOrigin: params.allowDemoSinkOrigin,
    isDemoWorkspace: params.isDemoWorkspace,
    resolveDns: params.resolveDns,
  });

  if (!check.ok) {
    return {
      ok: false,
      statusCode: null,
      responseBody: `Blocked: ${check.reason}`.slice(0, MAX_RESPONSE_BYTES),
      durationMs: 0,
      signature: signed.header,
    };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'Rota-Webhooks/1.0',
    'X-Rota-Event': params.event,
    'X-Rota-Delivery-Id': params.deliveryId,
    'X-Rota-Signature': signed.header,
  };

  const started = Date.now();

  try {
    // Use IP-pinned node:https for production external webhook targets to stop DNS rebinding TOCTOU
    if (!params.fetchImpl && !check.isDemoSink && check.pinnedAddress) {
      const pinnedRes = await postPinnedHttps({
        url: check.url,
        pinned: check.pinnedAddress,
        rawBody,
        headers,
        timeoutMs,
      });
      return {
        ok: pinnedRes.ok,
        statusCode: pinnedRes.statusCode,
        responseBody: pinnedRes.responseBody,
        durationMs: Date.now() - started,
        signature: signed.header,
      };
    }

    const fetchFn = params.fetchImpl ?? fetch;
    const res = await fetchFn(check.url.toString(), {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
      headers,
      body: rawBody,
    });
    let text = '';
    if (res.body && typeof res.body.getReader === 'function') {
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;
      try {
        while (received < MAX_RESPONSE_BYTES) {
          const { done, value } = await reader.read();
          if (done || !value) break;
          const remaining = MAX_RESPONSE_BYTES - received;
          chunks.push(value.subarray(0, remaining));
          received += Math.min(value.byteLength, remaining);
        }
      } finally {
        await reader.cancel().catch(() => {});
      }
      text = Buffer.concat(chunks)
        .toString('utf8')
        .replace(/\uFFFD+$/, '')
        .slice(0, MAX_RESPONSE_BYTES);
    } else {
      text = (await res.text()).slice(0, MAX_RESPONSE_BYTES);
    }
    return {
      ok: res.ok,
      statusCode: res.status,
      responseBody: text,
      durationMs: Date.now() - started,
      signature: signed.header,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';
    return {
      ok: false,
      statusCode: null,
      responseBody: message.slice(0, MAX_RESPONSE_BYTES),
      durationMs: Date.now() - started,
      signature: signed.header,
    };
  }
}
