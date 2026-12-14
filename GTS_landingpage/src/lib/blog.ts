import type { BlogArticleSection, BlogPostItem } from '@gts/ui';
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
