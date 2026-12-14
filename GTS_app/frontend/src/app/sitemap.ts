import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';

export const dynamic = 'force-dynamic';

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://app.gametablesync.com').replace(/\/+$/, '');
const LOCALES = ['de', 'en', 'fr', 'pl'] as const;

interface PublicClubSummary {
  slug?: string;
  is_private?: boolean;
}

function isDemoRequestHost(host: string): boolean {
  const clean = host.split(':')[0].trim().toLowerCase();
  return clean === 'demo.gametablesync.com' || clean === 'demo.localhost';
}

async function fetchPublicClubSlugs(): Promise<string[]> {
  const backendUrl = (process.env.BACKEND_INTERNAL_URL || '').replace(/\/+$/, '');
  if (!backendUrl) return [];

  try {
    const res = await fetch(`${backendUrl}/api/clubs`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as PublicClubSummary[];
    if (!Array.isArray(data)) return [];
    return data
      .filter((c) => typeof c.slug === 'string' && c.slug.trim().length > 0 && !c.is_private)
      .map((c) => c.slug!.trim());
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host') || '';

  // Never emit Demo sandbox URLs to search engines
  if (isDemoRequestHost(host)) {
    return [];
  }

  const lastModified = new Date();
  const entries: MetadataRoute.Sitemap = [];

  const staticRoutes: {
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
  }[] = [
    { path: '', changeFrequency: 'weekly', priority: 1.0 },
    { path: '/locations', changeFrequency: 'daily', priority: 0.9 },
    { path: '/imprint', changeFrequency: 'yearly', priority: 0.3 },
    { path: '/privacy', changeFrequency: 'yearly', priority: 0.3 },
    { path: '/terms', changeFrequency: 'yearly', priority: 0.3 },
  ];

  const addLocalizedRoute = (
    path: string,
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'],
    priority: number
  ) => {
    const languages: Record<string, string> = {};
    for (const loc of LOCALES) {
      languages[loc] = `${APP_URL}/${loc}${path}`;
    }
    languages['x-default'] = `${APP_URL}/en${path}`;

    for (const loc of LOCALES) {
      entries.push({
        url: `${APP_URL}/${loc}${path}`,
        lastModified,
        changeFrequency,
        priority,
        alternates: { languages },
      });
    }
  };

  for (const route of staticRoutes) {
    addLocalizedRoute(route.path, route.changeFrequency, route.priority);
  }

  const slugs = await fetchPublicClubSlugs();
  for (const slug of slugs) {
    addLocalizedRoute(`/s/${encodeURIComponent(slug)}`, 'daily', 0.8);
  }

  return entries;
}
