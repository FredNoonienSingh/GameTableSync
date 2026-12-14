'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import {
  AnimatedBackground,
  BlogIndexView,
  Footer,
  LandingNavbar,
  type BlogPostItem,
} from '@gts/ui';

export interface BlogIndexClientProps {
  locale: string;
  posts: BlogPostItem[];
}

export function BlogIndexClient({ locale, posts }: BlogIndexClientProps) {
  const t = useTranslations('BlogPage.index');
  const tFooter = useTranslations('Common.footer');

  return (
    <main className="gts-landing-main">
      <LandingNavbar />
      <AnimatedBackground />

      <BlogIndexView
        posts={posts}
        locale={locale}
        labels={{
          eyebrow: t('eyebrow'),
          title: t('title'),
          subtitle: t('subtitle'),
          filterAll: t('filterAll'),
          filterB2b: t('filterB2b'),
          filterB2c: t('filterB2c'),
          featuredBadge: t('featuredBadge'),
          readArticleCta: t('readArticleCta'),
          readTimeSuffix: t('readTimeSuffix'),
          emptyState: t('emptyState'),
          resetFilterBtn: t('resetFilterBtn'),
        }}
      />

      <Footer
        imprintHref={`/${locale}/imprint`}
        privacyHref={`/${locale}/privacy`}
        termsHref={`/${locale}/terms`}
        labels={{
          rights: tFooter('copyright'),
          imprint: tFooter('imprint'),
          privacy: tFooter('privacy'),
          terms: tFooter('terms'),
        }}
      />
    </main>
  );
}
