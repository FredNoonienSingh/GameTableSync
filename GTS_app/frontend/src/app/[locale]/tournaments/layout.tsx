'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { IconUserPlus, IconSwords, IconArchive, IconUser } from '@tabler/icons-react';
import { AppHeader, AnimatedBackground, SidebarShell } from '@gts/ui';

export default function TournamentsLayout({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const pathname = usePathname() || `/${locale}/tournaments`;
  const t = useTranslations('Tournaments');
  const base = `/${locale}/tournaments`;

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
              { key: 'upcoming', label: t('upcoming'), href: base, exact: true, icon: <IconUserPlus size={18} /> },
              { key: 'live', label: t('live'), href: `${base}/live`, icon: <IconSwords size={18} /> },
              { key: 'archive', label: t('archive'), href: `${base}/archive`, icon: <IconArchive size={18} /> },
            ],
          },
          {
            key: 'personal',
            items: [{ key: 'mine', label: t('mine'), href: `${base}/mine`, icon: <IconUser size={18} /> }],
          },
        ]}
      >
        {children}
      </SidebarShell>
    </div>
  );
}
