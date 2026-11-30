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

  return (
    <div className="gts-shell-root">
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
      <Footer />
    </div>
  );
}
