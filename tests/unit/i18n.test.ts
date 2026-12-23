import { describe, it, expect } from 'vitest';
import { en } from '@/i18n/en';
import { tr } from '@/i18n/tr';
import { getDictionary, parseLocale } from '@/i18n/server';

describe('bilingual dictionaries', () => {
  it('keeps identical nested key structure between en and tr with non-empty strings', () => {
    const flatten = (obj: Record<string, unknown>, prefix = ''): string[] =>
      Object.entries(obj).flatMap(([k, v]) => {
        const key = prefix ? `${prefix}.${k}` : k;
        if (typeof v === 'object' && v !== null) {
          return flatten(v as Record<string, unknown>, key);
        }
        expect(typeof v).toBe('string');
        expect((v as string).trim().length).toBeGreaterThan(0);
        return [key];
      });

    expect(flatten(tr as unknown as Record<string, unknown>).sort()).toEqual(
      flatten(en as unknown as Record<string, unknown>).sort(),
    );
  });

  it('defaults unknown locales to en and resolves tr', () => {
    expect(parseLocale('tr')).toBe('tr');
    expect(parseLocale('en')).toBe('en');
    expect(parseLocale('fr')).toBe('en');
    expect(parseLocale(undefined)).toBe('en');
    expect(getDictionary('tr')).toBe(tr);
    expect(getDictionary('en')).toBe(en);
  });
});
