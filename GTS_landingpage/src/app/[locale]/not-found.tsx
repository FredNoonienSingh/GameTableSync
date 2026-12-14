'use client';

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  AnimatedBackground,
  Footer,
  LandingNavbar,
  NotFoundView,
} from '@gts/ui';

export default function LandingNotFoundPage() {
  const locale = useLocale();
  const t = useTranslations('Common.NotFound');
  const tFooter = useTranslations('Common.footer');

  return (
    <main className="gts-landing-main">
      <LandingNavbar />
      <AnimatedBackground />
      <NotFoundView
        homeHref={`/${locale}`}
        secondaryHref={`/${locale}/players`}
        labels={{
          eyebrow: t('eyebrow'),
          title: t('title'),
          subtitle: t('subtitle'),
          homeBtn: t('homeBtn'),
          secondaryBtn: t('secondaryBtn'),
          rerollBtn: t('rerollBtn'),
          critFailMsg: t('critFailMsg'),
          critSuccessMsg: t('critSuccessMsg'),
          normalRollPrefix: t('normalRollPrefix'),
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
