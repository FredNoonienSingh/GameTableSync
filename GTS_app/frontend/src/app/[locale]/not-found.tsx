'use client';

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  AnimatedBackground,
  AppHeader,
  NotFoundView,
} from '@gts/ui';

export default function PlatformNotFoundPage() {
  const locale = useLocale();
  const t = useTranslations('NotFound');

  return (
    <main className="gts-landing-main">
      <AppHeader locale={locale} />
      <AnimatedBackground />
      <NotFoundView
        homeHref={`/${locale}`}
        secondaryHref={`/${locale}/locations`}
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
    </main>
  );
}
