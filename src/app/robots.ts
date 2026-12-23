import type { MetadataRoute } from 'next';
import { getServerAppOrigin } from '@/lib/http/origin';

export default function robots(): MetadataRoute.Robots {
  const origin = getServerAppOrigin();
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/playground', '/p/'],
        disallow: ['/app/', '/api/', '/invite/', '/onboarding'],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  };
}
