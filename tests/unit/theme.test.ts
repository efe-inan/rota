import { describe, it, expect } from 'vitest';
import { parseTheme } from '@/lib/theme/server';

describe('theme parsing', () => {
  it('resolves dark explicitly and defaults everything else to light', () => {
    expect(parseTheme('dark')).toBe('dark');
    expect(parseTheme('light')).toBe('light');
    expect(parseTheme('system')).toBe('light');
    expect(parseTheme(undefined)).toBe('light');
    expect(parseTheme(null)).toBe('light');
  });
});
