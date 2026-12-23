import type { MetadataRoute } from 'next';
import { getServerAppOrigin } from '@/lib/http/origin';

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getServerAppOrigin();
  return [
    { url: `${origin}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${origin}/playground`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${origin}/p/acme-cloud`, changeFrequency: 'daily', priority: 0.8 },
  ];
}
