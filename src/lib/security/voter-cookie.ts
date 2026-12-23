import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const VOTER_COOKIE_NAME = 'rota_voter';

export function getVoterSecret(): string {
  const secret = process.env.VOTER_COOKIE_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Missing VOTER_COOKIE_SECRET environment variable in production.');
  }
  return 'dev-only-voter-secret';
}

function signId(id: string, secret: string): string {
  return createHmac('sha256', secret).update(id, 'utf8').digest('base64url');
}

export function hashVoterId(id: string): string {
  return createHash('sha256').update(id, 'utf8').digest('hex');
}

export function createSignedVoterToken(secret: string): {
  cookieValue: string;
  voterHash: string;
} {
  const id = randomBytes(18).toString('base64url');
  const sig = signId(id, secret);
  return {
    cookieValue: `${id}.${sig}`,
    voterHash: hashVoterId(id),
  };
}

export function verifySignedVoterToken(
  cookieValue: string | undefined,
  secret: string,
): string | null {
  if (!cookieValue) return null;
  const dot = cookieValue.indexOf('.');
  if (dot <= 0 || dot !== cookieValue.lastIndexOf('.')) return null;

  const id = cookieValue.slice(0, dot);
  const sig = cookieValue.slice(dot + 1);
  if (!id || !sig) return null;

  const expected = signId(id, secret);
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  return hashVoterId(id);
}
