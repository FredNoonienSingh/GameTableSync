import type { MetadataRoute } from 'next';
import { BLOG_LOCALES, getLocalizedSlugMap, getPublishedBlogPostKeys } from '../lib/blog';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://gametablesync.com').replace(/\/+$/, '');

interface RouteDef {
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
  priority: number;
}

const ROUTES: RouteDef[] = [
  { path: '', changeFrequency: 'weekly', priority: 1.0 },
  { path: '/organizers', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/players', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/pricing', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/blog', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/demo-40k', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/demo-mtg', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/documentation', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/documentation/getting-started', changeFrequency: 'weekly', priority: 0.65 },
  { path: '/documentation/pickup-games', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/documentation/organized-play', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/documentation/deckbuilders', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/documentation/companions', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/documentation/club-setup', changeFrequency: 'weekly', priority: 0.65 },
  { path: '/documentation/club-tables', changeFrequency: 'weekly', priority: 0.65 },
  { path: '/documentation/club-storefront', changeFrequency: 'weekly', priority: 0.65 },
  { path: '/documentation/club-operations', changeFrequency: 'weekly', priority: 0.65 },
  { path: '/documentation/discord-bot', changeFrequency: 'weekly', priority: 0.65 },
  { path: '/documentation/leagues-and-sharing', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/documentation/features', changeFrequency: 'weekly', priority: 0.65 },
  { path: '/imprint', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/terms', changeFrequency: 'yearly', priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const route of ROUTES) {
    const languages: Record<string, string> = {};
    for (const loc of BLOG_LOCALES) {
      languages[loc] = `${SITE_URL}/${loc}${route.path}`;
    }
    languages['x-default'] = `${SITE_URL}/en${route.path}`;

    for (const loc of BLOG_LOCALES) {
      entries.push({
        url: `${SITE_URL}/${loc}${route.path}`,
        lastModified,
        changeFrequency: route.changeFrequency,
        priority: route.priority,
        alternates: { languages },
      });
    }
  }

  // Localized Blog Posts with per-locale SEO slugs & hreflang alternates (published only)
  const publishedKeys = await getPublishedBlogPostKeys();
  for (const postKey of publishedKeys) {
    const slugMap = getLocalizedSlugMap(postKey);
    const languages: Record<string, string> = {};
    for (const loc of BLOG_LOCALES) {
      languages[loc] = `${SITE_URL}/${loc}/blog/${slugMap[loc]}`;
    }
    languages['x-default'] = `${SITE_URL}/en/blog/${slugMap.en}`;

    for (const loc of BLOG_LOCALES) {
      entries.push({
        url: `${SITE_URL}/${loc}/blog/${slugMap[loc]}`,
        lastModified,
        changeFrequency: 'monthly',
        priority: 0.75,
        alternates: { languages },
      });
    }
  }

  return entries;
}
