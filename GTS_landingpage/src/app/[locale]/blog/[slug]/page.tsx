import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import {
  BLOG_LOCALES,
  findBlogPostBySlug,
  getAllBlogPostKeys,
  getBlogPosts,
  getLocalizedSlugMap,
  resolveBlogLocale,
} from '../../../../lib/blog';
import { BlogArticleClient } from './BlogArticleClient';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://gametablesync.com').replace(/\/+$/, '');

export function generateStaticParams() {
  const params: { locale: string; slug: string }[] = [];
  for (const key of getAllBlogPostKeys()) {
    const slugMap = getLocalizedSlugMap(key);
    for (const loc of BLOG_LOCALES) {
      params.push({ locale: loc, slug: slugMap[loc] });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const loc = resolveBlogLocale(locale);
  const found = findBlogPostBySlug(loc, slug);
  if (!found) {
    return {};
  }

  const { post, postKey } = found;
  const slugMap = getLocalizedSlugMap(postKey);
  const languages: Record<string, string> = {};
  for (const l of BLOG_LOCALES) {
    languages[l] = `${SITE_URL}/${l}/blog/${slugMap[l]}`;
  }
  languages['x-default'] = `${SITE_URL}/en/blog/${slugMap.en}`;

  const canonicalUrl = `${SITE_URL}/${loc}/blog/${post.slug}`;

  return {
    title: post.seoTitle,
    description: post.metaDescription,
    keywords: post.tags,
    alternates: {
      canonical: canonicalUrl,
      languages,
    },
    openGraph: {
      title: post.seoTitle,
      description: post.metaDescription,
      url: canonicalUrl,
      type: 'article',
      publishedTime: `${post.publishedAt}T00:00:00Z`,
      tags: post.tags,
    },
  };
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const loc = resolveBlogLocale(locale);
  const found = findBlogPostBySlug(loc, slug);

  if (!found) {
    notFound();
  }

  // If visitor switched language on a foreign slug, cleanly redirect to the canonical localized slug
  if (decodeURIComponent(slug) !== found.post.slug) {
    permanentRedirect(`/${loc}/blog/${found.post.slug}`);
  }

  const allPosts = getBlogPosts(loc);
  const prev = found.index > 0 ? allPosts[found.index - 1] : null;
  const next = found.index < allPosts.length - 1 ? allPosts[found.index + 1] : null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: found.post.title,
    description: found.post.metaDescription,
    datePublished: `${found.post.publishedAt}T00:00:00Z`,
    inLanguage: loc,
    keywords: found.post.tags.join(', '),
    author: {
      '@type': 'Organization',
      name: 'GameTableSync',
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: 'GameTableSync',
      url: SITE_URL,
    },
    mainEntityOfPage: `${SITE_URL}/${loc}/blog/${found.post.slug}`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BlogArticleClient
        locale={loc}
        post={found.post}
        prevPost={prev ? { href: prev.href, title: prev.title } : null}
        nextPost={next ? { href: next.href, title: next.title } : null}
      />
    </>
  );
}
