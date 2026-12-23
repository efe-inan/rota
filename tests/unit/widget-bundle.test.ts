import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';

describe('standalone Shadow DOM widget bundle', () => {
  it('exists, contains Shadow DOM reset, contains zero React references, and is <= 15KB gzipped', () => {
    const file = path.resolve(process.cwd(), 'public/widget.js');
    const content = readFileSync(file);
    const gzipped = gzipSync(content);
    const text = content.toString('utf8');

    expect(gzipped.length).toBeLessThanOrEqual(15 * 1024);
    expect(text).toContain('attachShadow');
    expect(text).toContain('all:initial');
    expect(text).not.toMatch(/react-dom|__REACT_DEVTOOLS_GLOBAL_HOOK__/i);
  });
});
