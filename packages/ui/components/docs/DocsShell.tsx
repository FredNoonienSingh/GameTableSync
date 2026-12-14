'use client';

import React, { type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Box, Paper, Stack, Text } from '@mantine/core';
import { IconBook } from '@tabler/icons-react';
import { AnimatedBackground } from '../animations/AnimatedBackground';
import { Footer, type FooterLabels } from '../shared/Footer';
import { SidebarShell, type SidebarShellGroup } from '../shared/SidebarShell';
import { LandingNavbar } from '../marketing/LandingNavbar';
import type { DocsNavItem } from './types';

export interface DocsShellProps {
  locale: string;
  activeKey: string;
  hubHref: string;
  navTitle: string;
  mobileMenuLabel: string;
  overviewLabel: string;
  navItems: DocsNavItem[];
  footerLabels: FooterLabels;
  children: ReactNode;
}

export function DocsShell({
  locale,
  activeKey,
  hubHref,
  navTitle,
  mobileMenuLabel,
  overviewLabel,
  navItems,
  footerLabels,
  children,
}: DocsShellProps) {
  const pathname = usePathname();
  const activeItem = navItems.find((item) => item.key === activeKey);
  const activePath = pathname || activeItem?.href || hubHref;

  const categoryGroups: SidebarShellGroup[] = [];
  const groupIndexByKey = new Map<string, number>();

  for (const item of navItems) {
    const catKey = item.categoryKey || 'docs-chapters';
    const existingIdx = groupIndexByKey.get(catKey);
    const shellItem = {
      key: item.key,
      label: item.label,
      href: item.href,
      icon: item.icon,
    };
    if (existingIdx !== undefined) {
      categoryGroups[existingIdx].items.push(shellItem);
    } else {
      groupIndexByKey.set(catKey, categoryGroups.length);
      categoryGroups.push({
        key: catKey,
        label: item.categoryLabel,
        items: [shellItem],
      });
    }
  }

  const groups: SidebarShellGroup[] = [
    {
      key: 'docs-overview',
      items: [
        {
          key: 'overview',
          label: overviewLabel,
          href: hubHref,
          icon: <IconBook size={16} />,
          exact: true,
        },
      ],
    },
    ...categoryGroups,
  ];

  const summary = (
    <Paper p="sm" radius="md" className="gts-panel-summary">
      <Stack gap={2}>
        <Text size="xs" className="gts-eyebrow">
          {navTitle}
        </Text>
        <Text size="sm" fw={700} className="brand-logo gts-text-heading">
          {activeItem ? activeItem.label : overviewLabel}
        </Text>
      </Stack>
    </Paper>
  );

  return (
    <Box className="gts-shell-root gts-docs-page-root">
      <LandingNavbar />
      <AnimatedBackground />

      <Box className="gts-docs-shell-wrap">
        <SidebarShell
          title={navTitle}
          mobileMenuLabel={mobileMenuLabel}
          activePath={activePath}
          groups={groups}
          summary={summary}
        >
          <Box component="article" className="gts-docs-article">
            <Stack gap="xl">{children}</Stack>
          </Box>

          <Box className="gts-docs-footer-wrap">
            <Footer
              imprintHref={`/${locale}/imprint`}
              privacyHref={`/${locale}/privacy`}
              termsHref={`/${locale}/terms`}
              labels={footerLabels}
            />
          </Box>
        </SidebarShell>
      </Box>
    </Box>
  );
}
