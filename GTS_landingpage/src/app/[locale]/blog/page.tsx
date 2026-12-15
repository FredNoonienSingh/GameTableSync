import type { Metadata } from 'next';
import {
  BLOG_LOCALES,
  getBlogCatalog,
  getPublishedBlogPosts,
  resolveBlogLocale,
} from '../../../lib/blog';
import { BlogIndexClient } from './BlogIndexClient';

export const dynamic = 'force-dynamic';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://gametablesync.com').replace(/\/+$/, '');

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const loc = resolveBlogLocale(locale);
  const catalog = getBlogCatalog(loc);

  const languages: Record<string, string> = {};
  for (const l of BLOG_LOCALES) {
    languages[l] = `${SITE_URL}/${l}/blog`;
  }
  languages['x-default'] = `${SITE_URL}/en/blog`;

  return {
    title: catalog.meta.title,
    description: catalog.meta.description,
    alternates: {
      canonical: `${SITE_URL}/${loc}/blog`,
      languages,
    },
    openGraph: {
      title: catalog.meta.title,
      description: catalog.meta.description,
      url: `${SITE_URL}/${loc}/blog`,
      siteName: 'GameTableSync',
      type: 'website',
    },
  };
}

export default async function BlogIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const loc = resolveBlogLocale(locale);
  const posts = await getPublishedBlogPosts(loc);

  return <BlogIndexClient locale={loc} posts={posts} />;
}
