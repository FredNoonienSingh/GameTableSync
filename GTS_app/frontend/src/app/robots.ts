import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';

export const dynamic = 'force-dynamic';

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://app.gametablesync.com').replace(/\/+$/, '');
const LOCALES = ['de', 'en', 'fr', 'pl'] as const;

function isDemoRequestHost(host: string): boolean {
  const clean = host.split(':')[0].trim().toLowerCase();
  return clean === 'demo.gametablesync.com' || clean === 'demo.localhost';
}

export default async function robots(): Promise<MetadataRoute.Robots> {
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host') || '';

  // Never allow search engines to index the public Demo sandbox
  if (isDemoRequestHost(host)) {
    return {
      rules: [
        {
          userAgent: '*',
          disallow: '/',
        },
      ],
    };
  }

  const privatePrefixes = [
    '/api/',
    ...LOCALES.flatMap((loc) => [
      `/${loc}/account`,
      `/${loc}/club`,
      `/${loc}/staff`,
      `/${loc}/sudo-admin`,
      `/${loc}/auth`,
      `/${loc}/reset-password`,
      `/${loc}/license-checkout`,
    ]),
  ];

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: privatePrefixes,
      },
    ],
    sitemap: `${APP_URL}/sitemap.xml`,
    host: APP_URL,
  };
}
