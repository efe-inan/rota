function normalizeConfiguredOrigin(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    return new URL(raw.startsWith('http') ? raw : `https://${raw}`).origin;
  } catch {
    return null;
  }
}

export function getServerAppOrigin(): string {
  if (process.env.VERCEL_ENV === 'preview') {
    const preview = normalizeConfiguredOrigin(process.env.VERCEL_URL);
    if (preview) return preview;
  }
  const configured =
    normalizeConfiguredOrigin(process.env.NEXT_PUBLIC_APP_URL) ||
    normalizeConfiguredOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
    normalizeConfiguredOrigin(process.env.VERCEL_URL);
  return configured ?? 'http://localhost:3000';
}

export function getAppOrigin(request: Request): string {
  const configured = getServerAppOrigin();
  if (configured !== 'http://localhost:3000') return configured;

  // Fallback strictly to loopback host header in local development only
  const host = request.headers.get('host')?.trim();
  if (host && /^(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$/.test(host)) {
    return `http://${host}`;
  }

  return 'http://localhost:3000';
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');
}
