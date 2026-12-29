'use client';

import React from 'react';
import { Badge, Group, Paper, SimpleGrid, Stack, Text } from '@mantine/core';
import {
  IconAward,
  IconCompass,
  IconCrown,
  IconFlame,
  IconGavel,
  IconShield,
  IconSwords,
  IconTrophy,
} from '@tabler/icons-react';
import type { AccountEarnedBadge, AccountOverviewLabels } from './types';

export interface AccountBadgesCardProps {
  badges: AccountEarnedBadge[];
  labels: AccountOverviewLabels;
}

function renderBadgeIcon(iconName: string) {
  switch (iconName) {
    case 'crown':
      return <IconCrown size={18} className="gts-section-icon" />;
    case 'trophy':
      return <IconTrophy size={18} className="gts-section-icon" />;
    case 'shield':
      return <IconShield size={18} className="gts-section-icon" />;
    case 'compass':
      return <IconCompass size={18} className="gts-section-icon" />;
    case 'gavel':
      return <IconGavel size={18} className="gts-section-icon" />;
    case 'flame':
      return <IconFlame size={18} className="gts-section-icon" />;
    case 'swords':
    default:
      return <IconSwords size={18} className="gts-section-icon" />;
  }
}

export function AccountBadgesCard({ badges, labels }: AccountBadgesCardProps) {
  const earnedCount = badges.filter((b) => b.earned).length;

  return (
    <Paper p="lg" radius="md" className="gts-panel-card">
      <Stack gap="md">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
          <Group gap="xs">
            <IconAward size={18} className="gts-section-icon" />
            <Stack gap={2}>
              <Text className="gts-section-heading">{labels.badgesSectionTitle}</Text>
              <Text size="xs" className="gts-text-secondary">
                {labels.badgesSectionSubtitle}
              </Text>
            </Stack>
          </Group>

          <Badge variant="outline" className="gts-tier-badge">
            {earnedCount} / {badges.length}
          </Badge>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="sm">
          {badges.map((b) => {
            const catalogCopy = labels.badgeCatalog[b.code];
            const copy = {
              title: b.custom_title || catalogCopy?.title || b.code,
              description: b.custom_description ?? catalogCopy?.description ?? '',
            };
            return (
              <Paper
                key={b.id}
                p="md"
                radius="md"
                className="gts-subcard gts-account-badge-card"
                data-tier={b.tier}
                data-earned={b.earned ? 'true' : 'false'}
              >
                <Stack gap={6}>
                  <Group justify="space-between" align="center" wrap="wrap" gap={6}>
                    <Group gap="xs" wrap="nowrap">
                      {renderBadgeIcon(b.icon)}
                      <Text size="sm" fw={700} className="gts-text-heading">
                        {copy.title}
                      </Text>
                    </Group>
                  </Group>

                  {copy.description && (
                    <Text size="xs" className="gts-text-secondary">
                      {copy.description}
                    </Text>
                  )}

                  <Group justify="space-between" align="center" wrap="wrap" gap={6} mt={2}>
                    {b.progress_label ? (
                      <Text size="11px" fw={600} className="gts-text-muted">
                        {b.progress_label}
                      </Text>
                    ) : (
                      <span />
                    )}
                    <Badge
                      size="xs"
                      variant={b.earned ? 'light' : 'outline'}
                      color={b.earned ? 'teal' : 'gray'}
                    >
                      {b.earned ? labels.badgeUnlockedLabel : labels.badgeLockedLabel}
                    </Badge>
                  </Group>
                </Stack>
              </Paper>
            );
          })}
        </SimpleGrid>
      </Stack>
    </Paper>
  );
}
