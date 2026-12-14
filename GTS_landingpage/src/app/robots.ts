import type { MetadataRoute } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://gametablesync.com').replace(/\/+$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/dev',
          '/de/dev',
          '/en/dev',
          '/fr/dev',
          '/pl/dev',
          '/demo',
          '/de/demo',
          '/en/demo',
          '/fr/demo',
          '/pl/demo',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
