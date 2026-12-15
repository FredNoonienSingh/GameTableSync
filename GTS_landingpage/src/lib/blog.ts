import { BlogAssets, type BlogArticleSection, type BlogPostItem } from '@gts/ui';
import deBlog from '../../messages/de/blog.json';
import enBlog from '../../messages/en/blog.json';
import frBlog from '../../messages/fr/blog.json';
import plBlog from '../../messages/pl/blog.json';

export const BLOG_LOCALES = ['de', 'en', 'fr', 'pl'] as const;
export type BlogLocale = (typeof BLOG_LOCALES)[number];

type BlogCatalog = typeof deBlog;
export type BlogPostKey = keyof BlogCatalog['posts'];

const CATALOGS: Record<BlogLocale, BlogCatalog> = {
  de: deBlog,
  en: enBlog,
  fr: frBlog,
  pl: plBlog,
};

interface PostMetaConfig {
  key: BlogPostKey;
  publishedAt: string;
  readTimeMinutes: number;
  audienceTone: 'b2b' | 'b2c';
  ctaPath: string;
  buildSections: (p: BlogCatalog['posts'][BlogPostKey]) => BlogArticleSection[];
}

const POST_CONFIGS: PostMetaConfig[] = [
  {
    key: 'lgsEconomics',
    publishedAt: '2026-12-14',
    readTimeMinutes: 5,
    audienceTone: 'b2b',
    ctaPath: '/organizers',
    buildSections: (raw) => {
      const p = raw as BlogCatalog['posts']['lgsEconomics'];
      return [
        {
          heading: p.s1Heading,
          blocks: [
            { type: 'paragraph', text: p.s1P1 },
            { type: 'paragraph', text: p.s1P2 },
            { type: 'quote', text: p.s1P3 },
          ],
        },
        {
          heading: p.s2Heading,
          blocks: [
            { type: 'paragraph', text: p.s2P1 },
            { type: 'orderedList', items: [p.s2L1, p.s2L2, p.s2L3] },
          ],
        },
        {
          heading: p.s3Heading,
          blocks: [
            { type: 'paragraph', text: p.s3P1 },
            { type: 'paragraph', text: p.s3P2 },
            { type: 'paragraph', text: p.s3P3 },
            { type: 'unorderedList', items: [p.s3L1, p.s3L2, p.s3L3] },
          ],
        },
        {
          heading: p.s4Heading,
          blocks: [{ type: 'paragraph', text: p.s4P1 }],
        },
      ];
    },
  },
  {
    key: 'discordTownSquare',
    publishedAt: '2026-12-14',
    readTimeMinutes: 4,
    audienceTone: 'b2b',
    ctaPath: '/organizers',
    buildSections: (raw) => {
      const p = raw as BlogCatalog['posts']['discordTownSquare'];
      return [
        {
          heading: p.s1Heading,
          blocks: [
            { type: 'paragraph', text: p.s1P1 },
            { type: 'paragraph', text: p.s1P2 },
            { type: 'quote', text: p.s1P3 },
          ],
        },
        {
          heading: p.s2Heading,
          blocks: [
            { type: 'paragraph', text: p.s2P1 },
            { type: 'unorderedList', items: [p.s2L1, p.s2L2] },
            { type: 'paragraph', text: p.s2P2 },
          ],
        },
        {
          heading: p.s3Heading,
          blocks: [
            { type: 'paragraph', text: p.s3P1 },
            { type: 'paragraph', text: p.s3P2 },
            { type: 'orderedList', items: [p.s3L1, p.s3L2, p.s3L3] },
          ],
        },
        {
          heading: p.s4Heading,
          blocks: [{ type: 'paragraph', text: p.s4P1 }],
        },
      ];
    },
  },
  {
    key: 'analogGrowth',
    publishedAt: '2026-12-14',
    readTimeMinutes: 4,
    audienceTone: 'b2c',
    ctaPath: '',
    buildSections: (raw) => {
      const p = raw as BlogCatalog['posts']['analogGrowth'];
      return [
        {
          heading: p.s1Heading,
          blocks: [
            { type: 'paragraph', text: p.s1P1 },
            { type: 'paragraph', text: p.s1P2 },
          ],
        },
        {
          heading: p.s2Heading,
          blocks: [
            { type: 'paragraph', text: p.s2P1 },
            { type: 'paragraph', text: p.s2P2 },
            { type: 'orderedList', items: [p.s2L1, p.s2L2, p.s2L3] },
          ],
        },
        {
          heading: p.s3Heading,
          blocks: [
            { type: 'paragraph', text: p.s3P1 },
            { type: 'paragraph', text: p.s3P2 },
            { type: 'unorderedList', items: [p.s3L1, p.s3L2] },
          ],
        },
        {
          heading: p.s4Heading,
          blocks: [{ type: 'paragraph', text: p.s4P1 }],
        },
      ];
    },
  },
  {
    key: 'casualVsCompetitive',
    publishedAt: '2026-12-14',
    readTimeMinutes: 4,
    audienceTone: 'b2c',
    ctaPath: '/players',
    buildSections: (raw) => {
      const p = raw as BlogCatalog['posts']['casualVsCompetitive'];
      return [
        {
          heading: p.s1Heading,
          blocks: [
            { type: 'paragraph', text: p.s1P1 },
            { type: 'paragraph', text: p.s1P2 },
            { type: 'paragraph', text: p.s1P3 },
          ],
        },
        {
          heading: p.s2Heading,
          blocks: [
            { type: 'paragraph', text: p.s2P1 },
            { type: 'paragraph', text: p.s2P2 },
          ],
        },
        {
          heading: p.s3Heading,
          blocks: [
            { type: 'paragraph', text: p.s3P1 },
            { type: 'orderedList', items: [p.s3L1, p.s3L2, p.s3L3] },
          ],
        },
        {
          heading: p.s4Heading,
          blocks: [{ type: 'paragraph', text: p.s4P1 }],
        },
      ];
    },
  },
  {
    key: 'returningPlayer',
    publishedAt: '2026-12-14',
    readTimeMinutes: 4,
    audienceTone: 'b2c',
    ctaPath: '/players',
    buildSections: (raw) => {
      const p = raw as BlogCatalog['posts']['returningPlayer'];
      return [
        {
          heading: p.s1Heading,
          blocks: [
            { type: 'paragraph', text: p.s1P1 },
            { type: 'paragraph', text: p.s1P2 },
          ],
        },
        {
          heading: p.s2Heading,
          blocks: [
            { type: 'paragraph', text: p.s2P1 },
            { type: 'unorderedList', items: [p.s2L1, p.s2L2, p.s2L3] },
            { type: 'paragraph', text: p.s2P2 },
          ],
        },
        {
          heading: p.s3Heading,
          blocks: [
            { type: 'paragraph', text: p.s3P1 },
            { type: 'orderedList', items: [p.s3L1, p.s3L2, p.s3L3] },
          ],
        },
        {
          heading: p.s4Heading,
          blocks: [{ type: 'paragraph', text: p.s4P1 }],
        },
      ];
    },
  },
  {
    key: 'newCity',
    publishedAt: '2026-12-14',
    readTimeMinutes: 4,
    audienceTone: 'b2c',
    ctaPath: '/players',
    buildSections: (raw) => {
      const p = raw as BlogCatalog['posts']['newCity'];
      return [
        {
          heading: p.s1Heading,
          blocks: [
            { type: 'paragraph', text: p.s1P1 },
            { type: 'paragraph', text: p.s1P2 },
          ],
        },
        {
          heading: p.s2Heading,
          blocks: [
            { type: 'paragraph', text: p.s2P1 },
            { type: 'paragraph', text: p.s2P2 },
            { type: 'unorderedList', items: [p.s2L1, p.s2L2, p.s2L3] },
          ],
        },
        {
          heading: p.s3Heading,
          blocks: [
            { type: 'paragraph', text: p.s3P1 },
            { type: 'orderedList', items: [p.s3L1, p.s3L2, p.s3L3] },
          ],
        },
        {
          heading: p.s4Heading,
          blocks: [{ type: 'paragraph', text: p.s4P1 }],
        },
      ];
    },
  },
  {
    key: 'narrativeCampaign',
    publishedAt: '2026-12-14',
    readTimeMinutes: 4,
    audienceTone: 'b2c',
    ctaPath: '/players',
    buildSections: (raw) => {
      const p = raw as BlogCatalog['posts']['narrativeCampaign'];
      return [
        {
          heading: p.s1Heading,
          blocks: [
            { type: 'paragraph', text: p.s1P1 },
            { type: 'paragraph', text: p.s1P2 },
          ],
        },
        {
          heading: p.s2Heading,
          blocks: [
            { type: 'paragraph', text: p.s2P1 },
            { type: 'orderedList', items: [p.s2L1, p.s2L2, p.s2L3] },
          ],
        },
        {
          heading: p.s3Heading,
          blocks: [
            { type: 'paragraph', text: p.s3P1 },
            { type: 'unorderedList', items: [p.s3L1, p.s3L2, p.s3L3] },
          ],
        },
        {
          heading: p.s4Heading,
          blocks: [{ type: 'paragraph', text: p.s4P1 }],
        },
      ];
    },
  },
  {
    key: 'expensiveShelf',
    publishedAt: '2026-12-14',
    readTimeMinutes: 4,
    audienceTone: 'b2b',
    ctaPath: '/organizers',
    buildSections: (raw) => {
      const p = raw as BlogCatalog['posts']['expensiveShelf'];
      return [
        {
          heading: p.s1Heading,
          blocks: [
            { type: 'paragraph', text: p.s1P1 },
            { type: 'paragraph', text: p.s1P2 },
            { type: 'quote', text: p.s1P3 },
          ],
        },
        {
          heading: p.s2Heading,
          blocks: [
            { type: 'paragraph', text: p.s2P1 },
            { type: 'orderedList', items: [p.s2L1, p.s2L2, p.s2L3] },
          ],
        },
        {
          heading: p.s3Heading,
          blocks: [
            { type: 'paragraph', text: p.s3P1 },
            { type: 'unorderedList', items: [p.s3L1, p.s3L2, p.s3L3] },
          ],
        },
        {
          heading: p.s4Heading,
          blocks: [{ type: 'paragraph', text: p.s4P1 }],
        },
      ];
    },
  },
  {
    key: 'thatGuy',
    publishedAt: '2026-12-14',
    readTimeMinutes: 3,
    audienceTone: 'b2b',
    ctaPath: '/organizers',
    buildSections: (raw) => {
      const p = raw as BlogCatalog['posts']['thatGuy'];
      return [
        {
          heading: p.s1Heading,
          blocks: [
            { type: 'paragraph', text: p.s1P1 },
            { type: 'paragraph', text: p.s1P2 },
          ],
        },
        {
          heading: p.s2Heading,
          blocks: [
            { type: 'paragraph', text: p.s2P1 },
            { type: 'orderedList', items: [p.s2L1, p.s2L2] },
          ],
        },
        {
          heading: p.s3Heading,
          blocks: [
            { type: 'paragraph', text: p.s3P1 },
            { type: 'unorderedList', items: [p.s3L1, p.s3L2] },
          ],
        },
        {
          heading: p.s4Heading,
          blocks: [{ type: 'paragraph', text: p.s4P1 }],
        },
      ];
    },
  },
  {
    key: 'quietChurn',
    publishedAt: '2026-12-14',
    readTimeMinutes: 4,
    audienceTone: 'b2b',
    ctaPath: '/organizers',
    buildSections: (raw) => {
      const p = raw as BlogCatalog['posts']['quietChurn'];
      return [
        {
          heading: p.s1Heading,
          blocks: [
            { type: 'paragraph', text: p.s1P1 },
            { type: 'paragraph', text: p.s1P2 },
            { type: 'quote', text: p.s1P3 },
          ],
        },
        {
          heading: p.s2Heading,
          blocks: [
            { type: 'paragraph', text: p.s2P1 },
            { type: 'unorderedList', items: [p.s2L1, p.s2L2, p.s2L3] },
            { type: 'paragraph', text: p.s2P2 },
          ],
        },
        {
          heading: p.s3Heading,
          blocks: [
            { type: 'paragraph', text: p.s3P1 },
            { type: 'orderedList', items: [p.s3O1, p.s3O2, p.s3O3] },
            { type: 'paragraph', text: p.s3P2 },
            { type: 'unorderedList', items: [p.s3U1, p.s3U2, p.s3U3] },
          ],
        },
        {
          heading: p.s4Heading,
          blocks: [{ type: 'paragraph', text: p.s4P1 }],
        },
      ];
    },
  },
  {
    key: 'armyDust',
    publishedAt: '2026-12-14',
    readTimeMinutes: 4,
    audienceTone: 'b2c',
    ctaPath: '/players',
    buildSections: (raw) => {
      const p = raw as BlogCatalog['posts']['armyDust'];
      return [
        {
          heading: p.s1Heading,
          blocks: [
            { type: 'paragraph', text: p.s1P1 },
            { type: 'paragraph', text: p.s1P2 },
          ],
        },
        {
          heading: p.s2Heading,
          blocks: [
            { type: 'paragraph', text: p.s2P1 },
            { type: 'orderedList', items: [p.s2L1, p.s2L2, p.s2L3] },
            { type: 'quote', text: p.s2Q1 },
          ],
        },
        {
          heading: p.s3Heading,
          blocks: [
            { type: 'paragraph', text: p.s3P1 },
            { type: 'unorderedList', items: [p.s3L1, p.s3L2, p.s3L3] },
          ],
        },
        {
          heading: p.s4Heading,
          blocks: [{ type: 'paragraph', text: p.s4P1 }],
        },
      ];
    },
  },
  {
    key: 'orderAtTheTable',
    publishedAt: '2026-12-14',
    readTimeMinutes: 4,
    audienceTone: 'b2b',
    ctaPath: '/organizers',
    buildSections: (raw) => {
      const p = raw as BlogCatalog['posts']['orderAtTheTable'];
      return [
        {
          heading: p.s1Heading,
          blocks: [
            { type: 'paragraph', text: p.s1P1 },
            { type: 'paragraph', text: p.s1P2 },
            { type: 'quote', text: p.s1P3 },
          ],
        },
        {
          heading: p.s2Heading,
          blocks: [
            { type: 'paragraph', text: p.s2P1 },
            { type: 'orderedList', items: [p.s2L1, p.s2L2, p.s2L3] },
            { type: 'paragraph', text: p.s2P2 },
          ],
        },
        {
          heading: p.s3Heading,
          blocks: [
            { type: 'paragraph', text: p.s3P1 },
            { type: 'paragraph', text: p.s3P2 },
            { type: 'unorderedList', items: [p.s3L1, p.s3L2] },
          ],
        },
        {
          heading: p.s4Heading,
          blocks: [{ type: 'paragraph', text: p.s4P1 }],
        },
      ];
    },
  },
  {
    key: 'asyncLeagues',
    publishedAt: '2026-12-14',
    readTimeMinutes: 4,
    audienceTone: 'b2b',
    ctaPath: '/organizers',
    buildSections: (raw) => {
      const p = raw as BlogCatalog['posts']['asyncLeagues'];
      return [
        {
          heading: p.s1Heading,
          blocks: [
            { type: 'paragraph', text: p.s1P1 },
            { type: 'paragraph', text: p.s1P2 },
          ],
        },
        {
          heading: p.s2Heading,
          blocks: [
            { type: 'paragraph', text: p.s2P1 },
            { type: 'paragraph', text: p.s2P2 },
            { type: 'orderedList', items: [p.s2L1, p.s2L2, p.s2L3] },
          ],
        },
        {
          heading: p.s3Heading,
          blocks: [
            { type: 'paragraph', text: p.s3P1 },
            { type: 'paragraph', text: p.s3P2 },
            { type: 'paragraph', text: p.s3P3 },
          ],
        },
        {
          heading: p.s4Heading,
          blocks: [{ type: 'paragraph', text: p.s4P1 }],
        },
      ];
    },
  },
  {
    key: 'serverBrowser',
    publishedAt: '2026-12-14',
    readTimeMinutes: 4,
    audienceTone: 'b2c',
    ctaPath: '/players',
    buildSections: (raw) => {
      const p = raw as BlogCatalog['posts']['serverBrowser'];
      return [
        {
          heading: p.s1Heading,
          blocks: [
            { type: 'paragraph', text: p.s1P1 },
            { type: 'paragraph', text: p.s1P2 },
          ],
        },
        {
          heading: p.s2Heading,
          blocks: [
            { type: 'paragraph', text: p.s2P1 },
            { type: 'paragraph', text: p.s2P2 },
            { type: 'unorderedList', items: [p.s2L1, p.s2L2, p.s2L3] },
          ],
        },
        {
          heading: p.s3Heading,
          blocks: [
            { type: 'paragraph', text: p.s3P1 },
            { type: 'orderedList', items: [p.s3L1, p.s3L2, p.s3L3] },
          ],
        },
        {
          heading: p.s4Heading,
          blocks: [{ type: 'paragraph', text: p.s4P1 }],
        },
      ];
    },
  },
];

export function resolveBlogLocale(rawLocale: string): BlogLocale {
  return (BLOG_LOCALES as readonly string[]).includes(rawLocale)
    ? (rawLocale as BlogLocale)
    : 'en';
}

export function getBlogCatalog(locale: string): BlogCatalog {
  return CATALOGS[resolveBlogLocale(locale)];
}

export function getBlogPosts(locale: string): BlogPostItem[] {
  const loc = resolveBlogLocale(locale);
  const catalog = CATALOGS[loc];

  return POST_CONFIGS.map((cfg) => {
    const raw = catalog.posts[cfg.key];
    return {
      id: cfg.key,
      slug: raw.slug,
      href: `/${loc}/blog/${raw.slug}`,
      title: raw.title,
      seoTitle: raw.seoTitle,
      metaDescription: raw.metaDescription,
      audience: raw.audience,
      audienceTone: cfg.audienceTone,
      coverImage: BlogAssets[cfg.key],
      publishedAt: cfg.publishedAt,
      readTimeMinutes: cfg.readTimeMinutes,
      tags: [raw.tag1, raw.tag2, raw.tag3],
      ctaLabel: raw.ctaLabel,
      ctaHref: `/${loc}${cfg.ctaPath}`,
      sections: cfg.buildSections(raw),
    };
  });
}

/**
 * Resolves a blog post by its localized slug OR any sibling locale's slug
 * (so switching languages via LanguageSwitcher while reading an article never 404s).
 */
export function findBlogPostBySlug(
  locale: string,
  slug: string
): { post: BlogPostItem; postKey: BlogPostKey; index: number } | null {
  const cleanSlug = decodeURIComponent(slug || '').trim().toLowerCase();
  if (!cleanSlug) return null;

  let matchedKey: BlogPostKey | null = null;
  for (const cfg of POST_CONFIGS) {
    if (cfg.key.toLowerCase() === cleanSlug) {
      matchedKey = cfg.key;
      break;
    }
    for (const loc of BLOG_LOCALES) {
      if (CATALOGS[loc].posts[cfg.key].slug.toLowerCase() === cleanSlug) {
        matchedKey = cfg.key;
        break;
      }
    }
    if (matchedKey) break;
  }

  if (!matchedKey) return null;

  const posts = getBlogPosts(locale);
  const index = posts.findIndex((p) => p.id === matchedKey);
  if (index < 0) return null;
  return { post: posts[index], postKey: matchedKey, index };
}

export function getLocalizedSlugMap(postKey: BlogPostKey): Record<BlogLocale, string> {
  return {
    de: CATALOGS.de.posts[postKey].slug,
    en: CATALOGS.en.posts[postKey].slug,
    fr: CATALOGS.fr.posts[postKey].slug,
    pl: CATALOGS.pl.posts[postKey].slug,
  };
}

export function getAllBlogPostKeys(): BlogPostKey[] {
  return POST_CONFIGS.map((cfg) => cfg.key);
}

export interface BlogScheduleEntry {
  post_key: string;
  sort_order: number;
  publish_at: string | null;
  is_enabled: boolean;
  is_live: boolean;
}

const DEFAULT_LIVE_COUNT = 3;
const DEFAULT_ANCHOR_UTC_MS = Date.UTC(2026, 11, 14, 9, 0, 0);
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function buildFallbackSchedule(nowMs: number = Date.now()): Map<string, BlogScheduleEntry> {
  const map = new Map<string, BlogScheduleEntry>();
  POST_CONFIGS.forEach((cfg, idx) => {
    const weekOffset = idx < DEFAULT_LIVE_COUNT ? 0 : idx - DEFAULT_LIVE_COUNT + 1;
    const pubMs = DEFAULT_ANCHOR_UTC_MS + weekOffset * WEEK_MS;
    map.set(cfg.key, {
      post_key: cfg.key,
      sort_order: idx + 1,
      publish_at: new Date(pubMs).toISOString(),
      is_enabled: true,
      is_live: pubMs <= nowMs,
    });
  });
  return map;
}

export async function fetchBlogScheduleMap(): Promise<Map<string, BlogScheduleEntry>> {
  const backendBase = (
    process.env.BACKEND_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');

  if (!backendBase) {
    return buildFallbackSchedule();
  }

  try {
    const res = await fetch(`${backendBase}/api/blog/schedule`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) {
      return buildFallbackSchedule();
    }
    const data = (await res.json()) as { items?: BlogScheduleEntry[] };
    if (!Array.isArray(data?.items) || data.items.length === 0) {
      return buildFallbackSchedule();
    }
    const map = new Map<string, BlogScheduleEntry>();
    for (const item of data.items) {
      if (item && typeof item.post_key === 'string') {
        map.set(item.post_key, item);
      }
    }
    return map;
  } catch {
    return buildFallbackSchedule();
  }
}

export async function getPublishedBlogPosts(locale: string): Promise<BlogPostItem[]> {
  const scheduleMap = await fetchBlogScheduleMap();
  const allPosts = getBlogPosts(locale);

  const liveWithSort = allPosts
    .map((post) => {
      const sched = scheduleMap.get(post.id);
      if (!sched || !sched.is_live) return null;
      const publishedAt =
        sched.publish_at && sched.publish_at.length >= 10
          ? sched.publish_at.slice(0, 10)
          : post.publishedAt;
      const pubMs = sched.publish_at ? Date.parse(sched.publish_at) || 0 : 0;
      return {
        post: { ...post, publishedAt },
        pubMs,
        sortOrder: sched.sort_order ?? 999,
      };
    })
    .filter((entry): entry is { post: BlogPostItem; pubMs: number; sortOrder: number } => entry !== null);

  liveWithSort.sort((a, b) => {
    if (b.pubMs !== a.pubMs) return b.pubMs - a.pubMs;
    return a.sortOrder - b.sortOrder;
  });

  return liveWithSort.map((entry) => entry.post);
}

export async function getPublishedBlogPostKeys(): Promise<BlogPostKey[]> {
  const scheduleMap = await fetchBlogScheduleMap();
  return POST_CONFIGS.filter((cfg) => Boolean(scheduleMap.get(cfg.key)?.is_live)).map(
    (cfg) => cfg.key
  );
}

export async function findPublishedBlogPostBySlug(
  locale: string,
  slug: string
): Promise<{ post: BlogPostItem; postKey: BlogPostKey; index: number; allPosts: BlogPostItem[] } | null> {
  const cleanSlug = decodeURIComponent(slug || '').trim().toLowerCase();
  if (!cleanSlug) return null;

  let matchedKey: BlogPostKey | null = null;
  for (const cfg of POST_CONFIGS) {
    if (cfg.key.toLowerCase() === cleanSlug) {
      matchedKey = cfg.key;
      break;
    }
    for (const loc of BLOG_LOCALES) {
      if (CATALOGS[loc].posts[cfg.key].slug.toLowerCase() === cleanSlug) {
        matchedKey = cfg.key;
        break;
      }
    }
    if (matchedKey) break;
  }

  if (!matchedKey) return null;

  const published = await getPublishedBlogPosts(locale);
  const index = published.findIndex((p) => p.id === matchedKey);
  if (index < 0) return null;
  return { post: published[index], postKey: matchedKey, index, allPosts: published };
}
