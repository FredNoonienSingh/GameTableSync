'use client';

import React from 'react';
import Link from 'next/link';
import { Badge, Button, Group, Paper, SimpleGrid, Stack, Text } from '@mantine/core';
import {
  IconBuildingStore,
  IconCalendarTime,
  IconClock,
  IconExternalLink,
} from '@tabler/icons-react';
import {
  formatOverviewDate,
  type AccountOverviewLabels,
  type AccountTableReservationItem,
} from './types';

export interface AccountReservationsCardProps {
  locale: string;
  reservations: AccountTableReservationItem[];
  labels: AccountOverviewLabels;
}

function formatTimeRange(
  startIso: string | null | undefined,
  endIso: string | null | undefined,
  locale: string
): string {
  if (!startIso) return '';
  const s = new Date(startIso);
  if (Number.isNaN(s.getTime())) return '';
  const opts: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };
  const sTime = s.toLocaleTimeString(locale, opts);
  if (!endIso) return sTime;
  const e = new Date(endIso);
  if (Number.isNaN(e.getTime())) return sTime;
  return `${sTime} – ${e.toLocaleTimeString(locale, opts)}`;
}

export function AccountReservationsCard({
  locale,
  reservations,
  labels,
}: AccountReservationsCardProps) {
  if (!labels.reservationsSectionTitle) return null;

  const statusMeta = (status: string): { label: string; color: string } => {
    const norm = (status || '').toLowerCase();
    if (norm === 'approved') {
      return {
        label: labels.reservationStatusApproved || status,
        color: 'teal',
      };
    }
    if (norm === 'rejected' || norm === 'cancelled') {
      return {
        label: labels.reservationStatusRejected || status,
        color: 'red',
      };
    }
    return {
      label: labels.reservationStatusPending || status,
      color: 'yellow',
    };
  };

  return (
    <Paper p="lg" radius="md" className="gts-panel-card">
      <Stack gap="md">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
          <Group gap="xs">
            <IconCalendarTime size={18} className="gts-section-icon" />
            <Stack gap={2}>
              <Text className="gts-section-heading">
                {labels.reservationsSectionTitle}
              </Text>
              {labels.reservationsSectionSubtitle && (
                <Text size="xs" className="gts-text-secondary">
                  {labels.reservationsSectionSubtitle}
                </Text>
              )}
            </Stack>
          </Group>

          <Group gap="xs">
            <Badge variant="outline" className="gts-tier-badge">
              {reservations.length}
            </Badge>
            {labels.reservationsExploreLocationsCta && (
              <Button
                component={Link}
                href={`/${locale}/locations`}
                size="xs"
                variant="light"
                leftSection={<IconBuildingStore size={14} />}
              >
                {labels.reservationsExploreLocationsCta}
              </Button>
            )}
          </Group>
        </Group>

        {reservations.length === 0 ? (
          <div className="gts-empty-state">{labels.reservationsEmpty}</div>
        ) : (
          <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="sm">
            {reservations.map((r) => {
              const meta = statusMeta(r.status);
              return (
                <Paper key={r.id} p="md" radius="md" className="gts-subcard">
                  <Stack gap="xs">
                    <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
                      <Stack gap={2}>
                        <Text size="sm" fw={700} className="gts-text-heading">
                          {r.table_name}
                        </Text>
                        <Text size="xs" className="gts-text-secondary">
                          {r.club_name}
                        </Text>
                      </Stack>
                      <Badge size="xs" variant="light" color={meta.color}>
                        {meta.label}
                      </Badge>
                    </Group>

                    <Group gap="xs" wrap="wrap">
                      <Badge size="xs" variant="outline" className="gts-game-meta-tag">
                        {r.system}
                      </Badge>
                      <Group gap={4} wrap="nowrap">
                        <IconClock size={12} className="gts-text-muted" />
                        <Text size="xs" className="gts-text-muted">
                          {formatOverviewDate(r.start_time, locale)} •{' '}
                          {formatTimeRange(r.start_time, r.end_time, locale)}
                        </Text>
                      </Group>
                    </Group>

                    {r.note && (
                      <Text size="xs" className="gts-text-muted">
                        {r.note}
                      </Text>
                    )}

                    {r.club_slug && labels.reservationOpenStoreCta && (
                      <Group justify="flex-end">
                        <Button
                          component={Link}
                          href={`/${locale}/s/${r.club_slug}`}
                          size="compact-xs"
                          variant="subtle"
                          rightSection={<IconExternalLink size={12} />}
                        >
                          {labels.reservationOpenStoreCta}
                        </Button>
                      </Group>
                    )}
                  </Stack>
                </Paper>
              );
            })}
          </SimpleGrid>
        )}
      </Stack>
    </Paper>
  );
}
