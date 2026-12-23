import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Dynamic multi-tenant SaaS: disable experimental cacheComponents so SSR cookies/RLS work predictably
  cacheComponents: false,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
