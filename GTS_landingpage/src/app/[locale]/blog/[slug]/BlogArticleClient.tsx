'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import {
  AnimatedBackground,
  BlogArticleView,
  Footer,
  LandingNavbar,
  type BlogPostItem,
} from '@gts/ui';

export interface BlogArticleClientProps {
  locale: string;
  post: BlogPostItem;
  prevPost?: { href: string; title: string } | null;
  nextPost?: { href: string; title: string } | null;
}

export function BlogArticleClient({
  locale,
  post,
  prevPost,
  nextPost,
}: BlogArticleClientProps) {
  const t = useTranslations('BlogPage.article');
  const tFooter = useTranslations('Common.footer');

  return (
    <main className="gts-landing-main">
      <LandingNavbar />
      <AnimatedBackground />

      <BlogArticleView
        post={post}
        locale={locale}
        blogIndexHref={`/${locale}/blog`}
        secondaryCtaHref={`/${locale}/pricing`}
        prevPost={prevPost}
        nextPost={nextPost}
        labels={{
          backToBlog: t('backToBlog'),
          readTimeSuffix: t('readTimeSuffix'),
          publishedLabel: t('publishedLabel'),
          ctaHeading: t('ctaHeading'),
          ctaSubtext: t('ctaSubtext'),
          secondaryCtaLabel: t('secondaryCtaLabel'),
          prevArticleLabel: t('prevArticleLabel'),
          nextArticleLabel: t('nextArticleLabel'),
          allArticlesBtn: t('allArticlesBtn'),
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
