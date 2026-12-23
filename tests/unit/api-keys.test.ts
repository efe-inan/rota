import { describe, it, expect } from 'vitest';
import {
  extractBearerToken,
  generateApiKey,
  hashApiKey,
  hasScope,
} from '@/lib/security/api-keys';

describe('API keys', () => {
  it('generates unique prefixed keys with deterministic SHA-256 hashes', () => {
    const first = generateApiKey();
    const second = generateApiKey();

    expect(first.plaintext.startsWith('rota_live_')).toBe(true);
    expect(first.prefix).toBe(first.plaintext.slice(0, 16));
    expect(first.hash).toBe(hashApiKey(first.plaintext));
    expect(first.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(first.plaintext).not.toBe(second.plaintext);
    expect(first.hash).not.toBe(second.hash);
  });

  it('extracts bearer tokens safely', () => {
    expect(extractBearerToken('Bearer rota_live_abc123')).toBe('rota_live_abc123');
    expect(extractBearerToken('bearer   rota_live_xyz ')).toBe('rota_live_xyz');
    expect(extractBearerToken('Basic abc')).toBeNull();
    expect(extractBearerToken(null)).toBeNull();
    expect(extractBearerToken('Bearer ')).toBeNull();
  });

  it('checks scopes strictly', () => {
    expect(hasScope(['feedback:read', 'changelog:read'], 'feedback:read')).toBe(true);
    expect(hasScope(['feedback:read'], 'feedback:write')).toBe(false);
    expect(hasScope([], 'changelog:read')).toBe(false);
  });
});
