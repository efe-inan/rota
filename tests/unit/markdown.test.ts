import { describe, it, expect } from 'vitest';
import { renderSanitizedMarkdown } from '@/lib/security/markdown';

describe('markdown sanitizer', () => {
  it('renders headings, lists, code, and safe links', () => {
    const html = renderSanitizedMarkdown(
      '## Release v1.2\n- Added `webhooks`\n- [Docs](https://example.com/docs)',
    );
    expect(html).toContain('<h2>Release v1.2</h2>');
    expect(html).toContain('<code>webhooks</code>');
    expect(html).toContain('href="https://example.com/docs"');
  });

  it('strips script tags, event handlers, iframes, and javascript URLs', () => {
    const dirty = [
      '<script>alert(1)</script>',
      '<img src="x" onerror="alert(2)">',
      '<iframe src="https://evil.test"></iframe>',
      '[Click](javascript:alert(3))',
      '<a href="javascript:alert(4)">bad</a>',
    ].join('\n');

    const clean = renderSanitizedMarkdown(dirty);
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('<iframe');
    expect(clean).not.toMatch(/href\s*=\s*["']?javascript:/i);
    expect(clean).not.toContain('Click</a>');
  });
});
