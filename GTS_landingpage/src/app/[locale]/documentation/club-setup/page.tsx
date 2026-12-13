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

export default function ClubSetupDocsPage() {
  const locale = useLocale();
  const { t, base, shellProps } = useDocsShellProps(locale);

  const steps = [
    {
      stepNumber: '01',
      title: t('clubSetup.steps.s1Title'),
      body: t('clubSetup.steps.s1Body'),
      tip: t('clubSetup.steps.s1Tip'),
    },
    {
      stepNumber: '02',
      title: t('clubSetup.steps.s2Title'),
      body: t('clubSetup.steps.s2Body'),
    },
    {
      stepNumber: '03',
      title: t('clubSetup.steps.s3Title'),
      body: t('clubSetup.steps.s3Body'),
    },
    {
      stepNumber: '04',
      title: t('clubSetup.steps.s4Title'),
      body: t('clubSetup.steps.s4Body'),
    },
    {
      stepNumber: '05',
      title: t('clubSetup.steps.s5Title'),
      body: t('clubSetup.steps.s5Body'),
    },
  ];

  return (
    <DocsShell {...shellProps} activeKey="club-setup">
      <DocsSectionHeader
        badge={t('clubSetup.badge')}
        title={t('clubSetup.title')}
        subtitle={t('clubSetup.subtitle')}
      />

      <DocsStepList steps={steps} />

      <DocsCallout
        tone="tip"
        title={t('clubSetup.calloutTitle')}
        body={t('clubSetup.calloutBody')}
      />

      <DocsPrevNextNav
        prev={{
          href: `${base}/getting-started`,
          eyebrow: t('shell.prevLabel'),
          label: t('nav.gettingStarted.label'),
        }}
        next={{
          href: `${base}/discord-bot`,
          eyebrow: t('shell.nextLabel'),
          label: t('nav.discordBot.label'),
        }}
      />
    </DocsShell>
  );
}
