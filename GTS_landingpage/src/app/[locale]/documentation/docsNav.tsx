'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import {
  IconBrandDiscord,
  IconBuildingStore,
  IconCards,
  IconCompass,
  IconDice5,
  IconLayoutGrid,
  IconMedal,
  IconPalette,
  IconRocket,
  IconSwords,
  IconTrophy,
  IconUsers,
} from '@tabler/icons-react';
import type { DocsNavItem } from '@gts/ui';

export function useDocsShellProps(locale: string) {
  const t = useTranslations('DocsPage');
  const tFooter = useTranslations('Common.footer');
  const base = `/${locale}/documentation`;

  const navItems: DocsNavItem[] = [
    {
      key: 'getting-started',
      href: `${base}/getting-started`,
      label: t('nav.gettingStarted.label'),
      badge: t('nav.gettingStarted.badge'),
      description: t('nav.gettingStarted.description'),
      icon: <IconRocket size={18} />,
      categoryKey: 'players',
      categoryLabel: t('shell.categories.players'),
    },
    {
      key: 'pickup-games',
      href: `${base}/pickup-games`,
      label: t('nav.pickupGames.label'),
      badge: t('nav.pickupGames.badge'),
      description: t('nav.pickupGames.description'),
      icon: <IconSwords size={18} />,
      categoryKey: 'players',
      categoryLabel: t('shell.categories.players'),
    },
    {
      key: 'organized-play',
      href: `${base}/organized-play`,
      label: t('nav.organizedPlay.label'),
      badge: t('nav.organizedPlay.badge'),
      description: t('nav.organizedPlay.description'),
      icon: <IconTrophy size={18} />,
      categoryKey: 'players',
      categoryLabel: t('shell.categories.players'),
    },
    {
      key: 'deckbuilders',
      href: `${base}/deckbuilders`,
      label: t('nav.deckbuilders.label'),
      badge: t('nav.deckbuilders.badge'),
      description: t('nav.deckbuilders.description'),
      icon: <IconCards size={18} />,
      categoryKey: 'players',
      categoryLabel: t('shell.categories.players'),
    },
    {
      key: 'companions',
      href: `${base}/companions`,
      label: t('nav.companions.label'),
      badge: t('nav.companions.badge'),
      description: t('nav.companions.description'),
      icon: <IconDice5 size={18} />,
      categoryKey: 'players',
      categoryLabel: t('shell.categories.players'),
    },
    {
      key: 'club-setup',
      href: `${base}/club-setup`,
      label: t('nav.clubSetup.label'),
      badge: t('nav.clubSetup.badge'),
      description: t('nav.clubSetup.description'),
      icon: <IconBuildingStore size={18} />,
      categoryKey: 'organizers',
      categoryLabel: t('shell.categories.organizers'),
    },
    {
      key: 'club-tables',
      href: `${base}/club-tables`,
      label: t('nav.clubTables.label'),
      badge: t('nav.clubTables.badge'),
      description: t('nav.clubTables.description'),
      icon: <IconLayoutGrid size={18} />,
      categoryKey: 'organizers',
      categoryLabel: t('shell.categories.organizers'),
    },
    {
      key: 'club-storefront',
      href: `${base}/club-storefront`,
      label: t('nav.clubStorefront.label'),
      badge: t('nav.clubStorefront.badge'),
      description: t('nav.clubStorefront.description'),
      icon: <IconPalette size={18} />,
      categoryKey: 'organizers',
      categoryLabel: t('shell.categories.organizers'),
    },
    {
      key: 'club-operations',
      href: `${base}/club-operations`,
      label: t('nav.clubOperations.label'),
      badge: t('nav.clubOperations.badge'),
      description: t('nav.clubOperations.description'),
      icon: <IconUsers size={18} />,
      categoryKey: 'organizers',
      categoryLabel: t('shell.categories.organizers'),
    },
    {
      key: 'discord-bot',
      href: `${base}/discord-bot`,
      label: t('nav.discordBot.label'),
      badge: t('nav.discordBot.badge'),
      description: t('nav.discordBot.description'),
      icon: <IconBrandDiscord size={18} />,
      categoryKey: 'organizers',
      categoryLabel: t('shell.categories.organizers'),
    },
    {
      key: 'leagues-and-sharing',
      href: `${base}/leagues-and-sharing`,
      label: t('nav.leaguesAndSharing.label'),
      badge: t('nav.leaguesAndSharing.badge'),
      description: t('nav.leaguesAndSharing.description'),
      icon: <IconMedal size={18} />,
      categoryKey: 'reference',
      categoryLabel: t('shell.categories.reference'),
    },
    {
      key: 'features',
      href: `${base}/features`,
      label: t('nav.features.label'),
      badge: t('nav.features.badge'),
      description: t('nav.features.description'),
      icon: <IconCompass size={18} />,
      categoryKey: 'reference',
      categoryLabel: t('shell.categories.reference'),
    },
  ];

  return {
    t,
    base,
    navItems,
    shellProps: {
      locale,
      hubHref: base,
      navTitle: t('shell.navTitle'),
      mobileMenuLabel: t('shell.mobileMenu'),
      overviewLabel: t('shell.overview'),
      navItems,
      footerLabels: {
        rights: tFooter('copyright'),
        imprint: tFooter('imprint'),
        privacy: tFooter('privacy'),
        terms: tFooter('terms'),
      },
    },
  };
}
