'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import {
  IconBrandDiscord,
  IconBuildingStore,
  IconCompass,
  IconRocket,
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
    },
    {
      key: 'club-setup',
      href: `${base}/club-setup`,
      label: t('nav.clubSetup.label'),
      badge: t('nav.clubSetup.badge'),
      description: t('nav.clubSetup.description'),
      icon: <IconBuildingStore size={18} />,
    },
    {
      key: 'discord-bot',
      href: `${base}/discord-bot`,
      label: t('nav.discordBot.label'),
      badge: t('nav.discordBot.badge'),
      description: t('nav.discordBot.description'),
      icon: <IconBrandDiscord size={18} />,
    },
    {
      key: 'features',
      href: `${base}/features`,
      label: t('nav.features.label'),
      badge: t('nav.features.badge'),
      description: t('nav.features.description'),
      icon: <IconCompass size={18} />,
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
