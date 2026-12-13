'use client';

import React, { useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  Box,
  Burger,
  Button,
  Container,
  Divider,
  Drawer,
  Group,
  NavLink,
  Stack,
  Text,
} from '@mantine/core';
import { IconBook } from '@tabler/icons-react';
import { AnimatedBackground } from '../animations/AnimatedBackground';
import { Footer, type FooterLabels } from '../shared/Footer';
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
  const [mobileOpened, setMobileOpened] = useState(false);

  const renderNavList = () => (
    <Stack gap={4}>
      <Text size="xs" className="gts-eyebrow gts-docs-sidebar-heading">
        {navTitle}
      </Text>
      <NavLink
        component={Link}
        href={hubHref}
        label={overviewLabel}
        leftSection={<IconBook size={16} />}
        active={activeKey === 'overview'}
        onClick={() => setMobileOpened(false)}
        variant="light"
        className="gts-shell-navlink"
      />
      <Divider my={6} className="gts-divider" />
      {navItems.map((item) => (
        <NavLink
          key={item.key}
          component={Link}
          href={item.href}
          label={item.label}
          leftSection={item.icon}
          active={activeKey === item.key}
          onClick={() => setMobileOpened(false)}
          variant="light"
          className="gts-shell-navlink"
        />
      ))}
    </Stack>
  );

  return (
    <main className="gts-landing-main gts-docs-page-root">
      <LandingNavbar />
      <AnimatedBackground />

      <Box className="gts-docs-shell-wrap">
        {/* Mobile Docs Drawer Trigger Bar */}
        <Box hiddenFrom="md" className="gts-docs-mobile-bar">
          <Container size="xl">
            <Group justify="space-between" py="xs">
              <Group gap="xs">
                <IconBook size={16} className="gts-docs-cmd-icon" />
                <Text fw={700} size="sm" className="brand-logo gts-text-heading">
                  {navTitle}
                </Text>
              </Group>
              <Button
                variant="default"
                size="xs"
                className="gts-btn-ghost"
                leftSection={<Burger component="span" opened={mobileOpened} size="xs" />}
                onClick={() => setMobileOpened((o) => !o)}
              >
                {mobileMenuLabel}
              </Button>
            </Group>
          </Container>
        </Box>

        <Container size="xl" py={{ base: 'lg', md: 'xl' }} className="gts-landing-content-z">
          <Box className="gts-docs-split">
            <Box component="aside" visibleFrom="md" className="gts-docs-sidebar">
              <Box className="gts-panel-card gts-docs-sidebar-card">{renderNavList()}</Box>
            </Box>

            <Box component="article" className="gts-docs-article">
              <Stack gap="xl">{children}</Stack>
            </Box>
          </Box>
        </Container>
      </Box>

      <Drawer
        opened={mobileOpened}
        onClose={() => setMobileOpened(false)}
        title={
          <Text className="brand-logo" fw={700} size="sm">
            {navTitle}
          </Text>
        }
        position="left"
        size="280px"
        padding="md"
        hiddenFrom="md"
        zIndex={1150}
        classNames={{
          content: 'gts-modal-content',
          header: 'gts-modal-header',
          title: 'gts-modal-title',
          close: 'gts-modal-close',
        }}
      >
        {renderNavList()}
      </Drawer>

      <Footer
        imprintHref={`/${locale}/imprint`}
        privacyHref={`/${locale}/privacy`}
        termsHref={`/${locale}/terms`}
        labels={footerLabels}
      />
    </main>
  );
}
