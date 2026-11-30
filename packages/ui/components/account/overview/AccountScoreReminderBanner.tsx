'use client';

import React from 'react';
import Link from 'next/link';
import { Badge, Button, Group, Paper, Stack, Text } from '@mantine/core';
import {
  IconAlertTriangle,
  IconExternalLink,
  IconSwords,
  IconTrophy,
} from '@tabler/icons-react';
import {
  formatOverviewDate,
  type AccountOverviewLabels,
  type AccountPendingScoreItem,
} from './types';

export interface AccountScoreReminderBannerProps {
  locale: string;
  items: AccountPendingScoreItem[];
  labels: AccountOverviewLabels;
}

export function AccountScoreReminderBanner({
  locale,
  items,
  labels,
}: AccountScoreReminderBannerProps) {
  if (items.length === 0) return null;

  return (
    <Paper p="lg" radius="md" className="gts-panel-card gts-account-score-reminder">
      <Stack gap="sm">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
          <Group gap="xs">
            <IconAlertTriangle size={18} className="gts-section-icon" />
            <Stack gap={2}>
              <Text className="gts-section-heading">{labels.reminderTitle}</Text>
              <Text size="xs" className="gts-text-secondary">
                {labels.reminderSubtitle}
              </Text>
            </Stack>
          </Group>
          <Badge color="yellow" variant="light">
            {items.length}
          </Badge>
        </Group>

        <Stack gap="xs">
          {items.map((item) => {
            const isTour = item.kind === 'tournament';
            const targetHref =
              isTour && item.tournament_id
                ? `/${locale}/tournaments/${item.tournament_id}`
                : `/${locale}/account/games`;

            return (
              <Paper key={`${item.kind}-${item.id}`} p="sm" radius="md" className="gts-subcard">
                <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                  <Stack gap={2}>
                    <Group gap="xs" wrap="wrap">
                      <Badge
                        size="xs"
                        variant="light"
                        color={isTour ? 'cyan' : 'orange'}
                        leftSection={
                          isTour ? <IconTrophy size={11} /> : <IconSwords size={11} />
                        }
                      >
                        {isTour
                          ? labels.reminderTournamentBadge
                          : labels.reminderPickupBadge}
                      </Badge>
                      <Text size="sm" fw={700} className="gts-text-heading">
                        {item.title}
                      </Text>
                      <Text size="xs" className="gts-text-secondary">
                        {labels.reminderVsLabel} <strong>{item.opponent_name}</strong>
                      </Text>
                    </Group>
                    <Text size="xs" className="gts-text-muted">
                      {formatOverviewDate(item.date, locale)}
                      {item.club_name ? ` • ${item.club_name}` : ''}
                    </Text>
                  </Stack>

                  <Button
                    component={Link}
                    href={targetHref}
                    size="xs"
                    variant="light"
                    color="yellow"
                    rightSection={<IconExternalLink size={13} />}
                  >
                    {isTour
                      ? labels.reminderSubmitTournamentCta
                      : labels.reminderSubmitPickupCta}
                  </Button>
                </Group>
              </Paper>
            );
          })}
        </Stack>
      </Stack>
    </Paper>
  );
}
