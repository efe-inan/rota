export function normalizeOrigin(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

export function isOriginAllowed(
  origin: string | null,
  allowedOrigins: readonly string[],
  appOrigin: string,
): boolean {
  if (!origin) return true; // non-browser / same-origin requests without Origin header
  const normalized = normalizeOrigin(origin);
  if (!normalized) return false;

  const normalizedApp = normalizeOrigin(appOrigin);
  if (normalizedApp && normalized === normalizedApp) {
    return true;
  }

  return allowedOrigins.some((entry) => {
    const trimmed = entry.trim();
    if (!trimmed || trimmed === '*') return false;
    return normalizeOrigin(trimmed) === normalized;
  });
}

export function buildWidgetCorsHeaders(
  origin: string | null,
  allowed: boolean,
): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
  if (allowed && origin) {
    const normalized = normalizeOrigin(origin);
    if (normalized) {
      headers['Access-Control-Allow-Origin'] = normalized;
    }
  }
  return headers;
}
