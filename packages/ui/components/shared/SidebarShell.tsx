'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Box, Group, Stack, Text, NavLink, Divider, Burger, Drawer, Button } from '@mantine/core';

export interface SidebarShellItem {
  key: string;
  label: string;
  href?: string;
  icon?: React.ReactNode;
  /** Optional trailing element, e.g. a count badge */
  rightSection?: React.ReactNode;
  /** Exact match only (default for section roots); otherwise prefix matching is used */
  exact?: boolean;
  children?: SidebarShellItem[];
}

export interface SidebarShellGroup {
  key: string;
  /** Optional uppercase category heading rendered above this group's links */
  label?: string;
  items: SidebarShellItem[];
}

export interface SidebarShellProps {
  /** Title shown in the mobile bar and drawer header */
  title: string;
  mobileMenuLabel: string;
  activePath: string;
  /** Navigation groups, separated by dividers like the Account / Club shells */
  groups?: SidebarShellGroup[];
  /** Free-form sidebar content (e.g. filter panels) rendered below the navigation groups */
  sidebarContent?: React.ReactNode;
  /** Optional summary card rendered above the navigation */
  summary?: React.ReactNode;
  /** Optional content pinned to the bottom of the sidebar */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

const normalize = (path: string) => path.replace(/\/$/, '');

export function SidebarShell({
  title,
  mobileMenuLabel,
  activePath,
  groups = [],
  sidebarContent,
  summary,
  footer,
  children,
}: SidebarShellProps) {
  const [mobileOpened, setMobileOpened] = useState(false);
  const mainRef = useRef<HTMLDivElement | null>(null);
  const current = normalize(activePath);
  const closeMobile = () => setMobileOpened(false);

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [current]);

  const isItemActive = (item: SidebarShellItem): boolean => {
    if (!item.href) return false;
    const target = normalize(item.href);
    return item.exact ? current === target : current === target || current.startsWith(`${target}/`);
  };

  const hasActiveChild = (item: SidebarShellItem): boolean =>
    Boolean(item.children?.some((c) => isItemActive(c) || hasActiveChild(c)));

  const renderItem = (item: SidebarShellItem, nested = false): React.ReactNode => {
    if (item.children && item.children.length > 0) {
      return (
        <NavLink
          key={item.key}
          label={item.label}
          leftSection={item.icon}
          rightSection={item.rightSection}
          childrenOffset={nested ? 16 : 24}
          defaultOpened
          active={hasActiveChild(item) ? false : undefined}
          variant="light"
          className="gts-shell-navlink"
        >
          {item.children.map((child) => renderItem(child, true))}
        </NavLink>
      );
    }

    return (
      <NavLink
        key={item.key}
        component={Link}
        href={item.href || '#'}
        label={item.label}
        leftSection={item.icon}
        rightSection={item.rightSection}
        active={isItemActive(item)}
        onClick={closeMobile}
        variant="light"
        className="gts-shell-navlink"
      />
    );
  };

  const renderSidebarContent = () => (
    <Stack justify="space-between" mih="100%" gap="md" pb="xl">
      <Stack gap="xs">
        {summary}
        {groups.map((group, idx) => (
          <React.Fragment key={group.key}>
            {(idx > 0 || summary) && <Divider my={4} className="gts-divider" />}
            {group.label && (
              <Text size="xs" className="gts-eyebrow gts-shell-group-label">
                {group.label}
              </Text>
            )}
            {group.items.map((item) => renderItem(item))}
          </React.Fragment>
        ))}
        {sidebarContent && (
          <>
            {(groups.length > 0 || summary) && <Divider my={4} className="gts-divider" />}
            {sidebarContent}
          </>
        )}
      </Stack>
      {footer}
    </Stack>
  );

  return (
    <Box className="gts-account-shell">
      {/* Mobile sub-header bar */}
      <Box hiddenFrom="md" px="md" py="xs" className="gts-account-mobile-bar">
        <Group justify="space-between">
          <Text fw={700} size="sm" className="brand-logo gts-text-heading">
            {title}
          </Text>
          <Button
            variant="default"
            size="xs"
            className="gts-btn-ghost"
            leftSection={
              <Burger component="span" opened={mobileOpened} size="xs" className="gts-shell-burger" />
            }
            onClick={() => setMobileOpened((o) => !o)}
          >
            {mobileMenuLabel}
          </Button>
        </Group>
      </Box>

      <Box className="gts-account-split-layout">
        <Box component="aside" visibleFrom="md" p="md" className="gts-account-sidebar">
          {renderSidebarContent()}
        </Box>

        <Box
          ref={mainRef}
          component="main"
          p={{ base: 'md', md: 'xl' }}
          className="gts-account-main-content"
        >
          {children}
        </Box>
      </Box>

      <Drawer
        opened={mobileOpened}
        onClose={closeMobile}
        title={
          <Text className="brand-logo" fw={700} size="sm">
            {title}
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
        {renderSidebarContent()}
      </Drawer>
    </Box>
  );
}
