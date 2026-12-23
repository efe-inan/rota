import { en } from './en';
import { tr } from './tr';
import type { Dictionary, Locale } from './types';

export const LOCALE_COOKIE = 'NEXT_LOCALE';

export function parseLocale(value: string | undefined | null): Locale {
  return value === 'tr' ? 'tr' : 'en';
}

export function getDictionary(locale: Locale): Dictionary {
  return locale === 'tr' ? tr : en;
}

export async function getLocale(): Promise<Locale> {
  const { cookies } = await import('next/headers');
  const store = await cookies();
  return parseLocale(store.get(LOCALE_COOKIE)?.value);
}
