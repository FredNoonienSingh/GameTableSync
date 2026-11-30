'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { IconRadar2, IconUser, IconSwords, IconCards, IconStack2 } from '@tabler/icons-react';
import { AppHeader, AnimatedBackground, SidebarShell } from '@gts/ui';

export default function GamesLayout({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const pathname = usePathname() || `/${locale}/games`;
  const t = useTranslations('Games');
  const base = `/${locale}/games`;

  return (
    <div className="gts-shell-root">
      <AppHeader locale={locale} />
      <AnimatedBackground />

      <SidebarShell
        title={t('title')}
        mobileMenuLabel={t('mobileMenu')}
        activePath={pathname}
        groups={[
          {
            key: 'browse',
            items: [
              { key: 'open', label: t('open'), href: base, exact: true, icon: <IconRadar2 size={18} /> },
              { key: 'mine', label: t('mine'), href: `${base}/mine`, icon: <IconUser size={18} /> },
            ],
          },
          {
            key: 'systems',
            items: [
              {
                key: 'systems',
                label: t('systems'),
                icon: <IconStack2 size={18} />,
                children: [
                  {
                    key: 'wargaming',
                    label: t('wargaming'),
                    href: `${base}/wargaming`,
                    icon: <IconSwords size={16} className="gts-shell-system-icon" data-system="wargaming" />,
                  },
                  {
                    key: 'tcg',
                    label: t('tcg'),
                    href: `${base}/tcg`,
                    icon: <IconCards size={16} className="gts-shell-system-icon" data-system="tcg" />,
                  },
                ],
              },
            ],
          },
        ]}
      >
        {children}
      </SidebarShell>
    </div>
  );
}
