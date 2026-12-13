'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import {
  DocsCallout,
  DocsPrevNextNav,
  DocsSectionHeader,
  DocsShell,
  DocsStepList,
} from '@gts/ui';
import { useDocsShellProps } from '../docsNav';

export default function GettingStartedDocsPage() {
  const locale = useLocale();
  const { t, base, shellProps } = useDocsShellProps(locale);

  const steps = [
    {
      stepNumber: '01',
      title: t('gettingStarted.steps.s1Title'),
      body: t('gettingStarted.steps.s1Body'),
      tip: t('gettingStarted.steps.s1Tip'),
    },
    {
      stepNumber: '02',
      title: t('gettingStarted.steps.s2Title'),
      body: t('gettingStarted.steps.s2Body'),
    },
    {
      stepNumber: '03',
      title: t('gettingStarted.steps.s3Title'),
      body: t('gettingStarted.steps.s3Body'),
    },
    {
      stepNumber: '04',
      title: t('gettingStarted.steps.s4Title'),
      body: t('gettingStarted.steps.s4Body'),
    },
    {
      stepNumber: '05',
      title: t('gettingStarted.steps.s5Title'),
      body: t('gettingStarted.steps.s5Body'),
    },
  ];

  return (
    <DocsShell {...shellProps} activeKey="getting-started">
      <DocsSectionHeader
        badge={t('gettingStarted.badge')}
        title={t('gettingStarted.title')}
        subtitle={t('gettingStarted.subtitle')}
      />

      <DocsStepList steps={steps} />

      <DocsCallout
        tone="info"
        title={t('gettingStarted.calloutTitle')}
        body={t('gettingStarted.calloutBody')}
      />

      <DocsPrevNextNav
        prev={{
          href: base,
          eyebrow: t('shell.prevLabel'),
          label: t('shell.overview'),
        }}
        next={{
          href: `${base}/club-setup`,
          eyebrow: t('shell.nextLabel'),
          label: t('nav.clubSetup.label'),
        }}
      />
    </DocsShell>
  );
}
