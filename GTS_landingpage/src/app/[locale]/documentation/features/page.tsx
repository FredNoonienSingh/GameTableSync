'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import {
  DocsFeatureGrid,
  DocsPrevNextNav,
  DocsSectionHeader,
  DocsShell,
  type DocsFeatureCardItem,
} from '@gts/ui';
import { useDocsShellProps } from '../docsNav';

export default function FeaturesDocsPage() {
  const locale = useLocale();
  const { t, base, shellProps } = useDocsShellProps(locale);

  const cards: DocsFeatureCardItem[] = [
    {
      badge: t('features.cards.pickup.badge'),
      title: t('features.cards.pickup.title'),
      description: t('features.cards.pickup.description'),
      accent: 'primary',
      bullets: [
        t('features.cards.pickup.b1'),
        t('features.cards.pickup.b2'),
        t('features.cards.pickup.b3'),
        t('features.cards.pickup.b4'),
      ],
    },
    {
      badge: t('features.cards.tournaments.badge'),
      title: t('features.cards.tournaments.title'),
      description: t('features.cards.tournaments.description'),
      accent: 'gold',
      bullets: [
        t('features.cards.tournaments.b1'),
        t('features.cards.tournaments.b2'),
        t('features.cards.tournaments.b3'),
        t('features.cards.tournaments.b4'),
      ],
    },
    {
      badge: t('features.cards.campaigns.badge'),
      title: t('features.cards.campaigns.title'),
      description: t('features.cards.campaigns.description'),
      accent: 'accent',
      bullets: [
        t('features.cards.campaigns.b1'),
        t('features.cards.campaigns.b2'),
        t('features.cards.campaigns.b3'),
        t('features.cards.campaigns.b4'),
      ],
    },
    {
      badge: t('features.cards.wargamingCompanions.badge'),
      title: t('features.cards.wargamingCompanions.title'),
      description: t('features.cards.wargamingCompanions.description'),
      accent: 'primary',
      bullets: [
        t('features.cards.wargamingCompanions.b1'),
        t('features.cards.wargamingCompanions.b2'),
        t('features.cards.wargamingCompanions.b3'),
        t('features.cards.wargamingCompanions.b4'),
      ],
    },
    {
      badge: t('features.cards.tcgCompanions.badge'),
      title: t('features.cards.tcgCompanions.title'),
      description: t('features.cards.tcgCompanions.description'),
      accent: 'accent',
      bullets: [
        t('features.cards.tcgCompanions.b1'),
        t('features.cards.tcgCompanions.b2'),
        t('features.cards.tcgCompanions.b3'),
        t('features.cards.tcgCompanions.b4'),
      ],
    },
    {
      badge: t('features.cards.rpgCompanions.badge'),
      title: t('features.cards.rpgCompanions.title'),
      description: t('features.cards.rpgCompanions.description'),
      accent: 'success',
      bullets: [
        t('features.cards.rpgCompanions.b1'),
        t('features.cards.rpgCompanions.b2'),
        t('features.cards.rpgCompanions.b3'),
        t('features.cards.rpgCompanions.b4'),
      ],
    },
    {
      badge: t('features.cards.leagues.badge'),
      title: t('features.cards.leagues.title'),
      description: t('features.cards.leagues.description'),
      accent: 'gold',
      bullets: [
        t('features.cards.leagues.b1'),
        t('features.cards.leagues.b2'),
        t('features.cards.leagues.b3'),
        t('features.cards.leagues.b4'),
      ],
    },
    {
      badge: t('features.cards.sharingQr.badge'),
      title: t('features.cards.sharingQr.title'),
      description: t('features.cards.sharingQr.description'),
      accent: 'primary',
      bullets: [
        t('features.cards.sharingQr.b1'),
        t('features.cards.sharingQr.b2'),
        t('features.cards.sharingQr.b3'),
        t('features.cards.sharingQr.b4'),
      ],
    },
    {
      badge: t('features.cards.securityFeedback.badge'),
      title: t('features.cards.securityFeedback.title'),
      description: t('features.cards.securityFeedback.description'),
      accent: 'accent',
      bullets: [
        t('features.cards.securityFeedback.b1'),
        t('features.cards.securityFeedback.b2'),
        t('features.cards.securityFeedback.b3'),
        t('features.cards.securityFeedback.b4'),
      ],
    },
  ];

  return (
    <DocsShell {...shellProps} activeKey="features">
      <DocsSectionHeader
        badge={t('features.badge')}
        title={t('features.title')}
        subtitle={t('features.subtitle')}
      />

      <DocsFeatureGrid features={cards} />

      <DocsPrevNextNav
        prev={{
          href: `${base}/leagues-and-sharing`,
          eyebrow: t('shell.prevLabel'),
          label: t('nav.leaguesAndSharing.label'),
        }}
        next={{
          href: base,
          eyebrow: t('shell.nextLabel'),
          label: t('shell.overview'),
        }}
      />
    </DocsShell>
  );
}
