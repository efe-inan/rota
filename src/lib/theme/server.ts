export type Theme = 'light' | 'dark';

export const THEME_COOKIE = 'NEXT_THEME';

export function parseTheme(value: string | undefined | null): Theme {
  return value === 'dark' ? 'dark' : 'light';
}

export async function getTheme(): Promise<Theme> {
  const { cookies } = await import('next/headers');
  const store = await cookies();
  return parseTheme(store.get(THEME_COOKIE)?.value);
}
