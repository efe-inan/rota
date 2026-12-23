import { createHash, randomBytes } from 'node:crypto';

export type ApiScope =
  | 'feedback:read'
  | 'feedback:write'
  | 'changelog:read'
  | 'changelog:write';

export const ALL_API_SCOPES: readonly ApiScope[] = [
  'feedback:read',
  'feedback:write',
  'changelog:read',
  'changelog:write',
] as const;

export function hashApiKey(plaintext: string): string {
  return createHash('sha256').update(plaintext, 'utf8').digest('hex');
}

export function generateApiKey(): {
  plaintext: string;
  prefix: string;
  hash: string;
} {
  const random = randomBytes(32).toString('base64url');
  const plaintext = `rota_live_${random}`;
  return {
    plaintext,
    prefix: plaintext.slice(0, 16),
    hash: hashApiKey(plaintext),
  };
}

export function hasScope(scopes: readonly string[], required: ApiScope): boolean {
  return scopes.includes(required);
}

export function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader) return null;
  const match = authHeader.trim().match(/^Bearer\s+(\S+)$/i);
  return match ? match[1] : null;
}
