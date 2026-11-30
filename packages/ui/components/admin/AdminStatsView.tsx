'use client';

import React from 'react';
import {
  Badge,
  Group,
  Paper,
  Progress,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconBuildingStore,
  IconCalendarEvent,
  IconChartBar,
  IconCompass,
  IconKey,
  IconLayoutGrid,
  IconSpeakerphone,
  IconSwords,
  IconTrendingUp,
  IconTrophy,
  IconUsers,
} from '@tabler/icons-react';

export interface AdminTierBreakdownItem {
  tier: string;
  label: string;
  count: number;
}

export interface AdminPlatformStats {
  users_total: number;
  admins_count: number;
  clubs_total: number;
  stores_count: number;
  clubs_only_count: number;
  tables_total: number;
  games_total: number;
  games_open: number;
  tournaments_total: number;
  tournaments_active: number;
  campaigns_total: number;
  campaigns_active: number;
  events_total: number;
  announcements_total: number;
  licenses_total: number;
  licenses_active: number;
  licenses_trial_active: number;
  recent_users_30d: number;
  recent_clubs_30d: number;
  recent_games_30d: number;
  recent_tournaments_30d: number;
  clubs_by_tier: AdminTierBreakdownItem[];
  licenses_by_tier: AdminTierBreakdownItem[];
}

export interface AdminStatsLabels {
  usersTitle: string;
  adminsSub: string;
  clubsTitle: string;
  storesClubsSub: string;
  licensesTitle: string;
  trialsSub: string;
  gamesTitle: string;
  openSub: string;
  tournamentsTitle: string;
  activeSub: string;
  campaignsTitle: string;
  tablesTitle: string;
  eventsAnnouncementsTitle: string;
  growthTitle: string;
  last30DaysBadge: string;
  newUsers: string;
  newClubs: string;
  newGames: string;
  newTournaments: string;
  clubsByTierTitle: string;
  licensesByTierTitle: string;
}

export interface AdminStatsViewProps {
  stats: AdminPlatformStats;
  labels: AdminStatsLabels;
}

export function AdminStatsView({ stats, labels }: AdminStatsViewProps) {
  const kpis = [
    {
      key: 'users',
      label: labels.usersTitle,
      value: stats.users_total,
      sub: `${stats.admins_count} ${labels.adminsSub}`,
      icon: <IconUsers size={18} />,
    },
    {
      key: 'clubs',
      label: labels.clubsTitle,
      value: stats.clubs_total,
      sub: `${stats.stores_count} / ${stats.clubs_only_count} ${labels.storesClubsSub}`,
      icon: <IconBuildingStore size={18} />,
    },
    {
      key: 'licenses',
      label: labels.licensesTitle,
      value: stats.licenses_active,
      sub: `${stats.licenses_trial_active} ${labels.trialsSub}`,
      icon: <IconKey size={18} />,
    },
    {
      key: 'games',
      label: labels.gamesTitle,
      value: stats.games_total,
      sub: `${stats.games_open} ${labels.openSub}`,
      icon: <IconSwords size={18} />,
    },
    {
      key: 'tournaments',
      label: labels.tournamentsTitle,
      value: stats.tournaments_total,
      sub: `${stats.tournaments_active} ${labels.activeSub}`,
      icon: <IconTrophy size={18} />,
    },
    {
      key: 'campaigns',
      label: labels.campaignsTitle,
      value: stats.campaigns_total,
      sub: `${stats.campaigns_active} ${labels.activeSub}`,
      icon: <IconCompass size={18} />,
    },
    {
      key: 'tables',
      label: labels.tablesTitle,
      value: stats.tables_total,
      sub: `${stats.clubs_total} ${labels.clubsTitle}`,
      icon: <IconLayoutGrid size={18} />,
    },
    {
      key: 'community',
      label: labels.eventsAnnouncementsTitle,
      value: stats.events_total + stats.announcements_total,
      sub: `${stats.events_total} / ${stats.announcements_total}`,
      icon: <IconSpeakerphone size={18} />,
    },
  ];

  const renderTierBreakdown = (title: string, rows: AdminTierBreakdownItem[], total: number) => (
    <Paper p="lg" radius="md" className="gts-panel-card">
      <Stack gap="md">
        <Group gap="xs">
          <IconChartBar size={18} className="gts-section-icon" />
          <Text className="gts-section-heading">{title}</Text>
        </Group>
        <Stack gap="sm">
          {rows.map((row) => {
            const pct = total > 0 ? Math.round((row.count / total) * 100) : 0;
            return (
              <Stack key={row.tier} gap={4}>
                <Group justify="space-between">
                  <Text size="sm" fw={600} className="gts-text-heading">
                    {row.label}
                  </Text>
                  <Group gap="xs">
                    <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                      {row.count}
                    </Badge>
                    <Text size="xs" className="gts-text-muted">
                      {pct}%
                    </Text>
                  </Group>
                </Group>
                <Progress value={pct} size="sm" radius="xl" />
              </Stack>
            );
          })}
        </Stack>
      </Stack>
    </Paper>
  );

  return (
    <Stack gap="lg" className="gts-full-width">
      <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing="md">
        {kpis.map((kpi) => (
          <Paper key={kpi.key} p="md" radius="md" className="gts-panel-card">
            <Stack gap={6}>
              <Group justify="space-between" align="center">
                <Text size="xs" className="gts-eyebrow">
                  {kpi.label}
                </Text>
                <ThemeIcon variant="light" size="md" radius="md" className="gts-feed-kind-icon">
                  {kpi.icon}
                </ThemeIcon>
              </Group>
              <Title order={2} className="brand-logo gts-army-title">
                {kpi.value}
              </Title>
              <Text size="xs" className="gts-text-muted">
                {kpi.sub}
              </Text>
            </Stack>
          </Paper>
        ))}
      </SimpleGrid>

      <Paper p="lg" radius="md" className="gts-panel-card">
        <Stack gap="md">
          <Group justify="space-between" align="center" wrap="wrap">
            <Group gap="xs">
              <IconTrendingUp size={18} className="gts-section-icon" />
              <Text className="gts-section-heading">{labels.growthTitle}</Text>
            </Group>
            <Badge variant="outline" size="sm" className="gts-tier-badge">
              {labels.last30DaysBadge}
            </Badge>
          </Group>

          <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
            <Paper p="md" radius="md" className="gts-subcard-accent">
              <Text size="xs" className="gts-eyebrow">
                {labels.newUsers}
              </Text>
              <Title order={3} className="brand-logo gts-army-title">
                +{stats.recent_users_30d}
              </Title>
            </Paper>
            <Paper p="md" radius="md" className="gts-subcard-accent">
              <Text size="xs" className="gts-eyebrow">
                {labels.newClubs}
              </Text>
              <Title order={3} className="brand-logo gts-army-title">
                +{stats.recent_clubs_30d}
              </Title>
            </Paper>
            <Paper p="md" radius="md" className="gts-subcard-accent">
              <Text size="xs" className="gts-eyebrow">
                {labels.newGames}
              </Text>
              <Title order={3} className="brand-logo gts-army-title">
                +{stats.recent_games_30d}
              </Title>
            </Paper>
            <Paper p="md" radius="md" className="gts-subcard-accent">
              <Group gap={4}>
                <IconCalendarEvent size={13} className="gts-text-accent" />
                <Text size="xs" className="gts-eyebrow">
                  {labels.newTournaments}
                </Text>
              </Group>
              <Title order={3} className="brand-logo gts-army-title">
                +{stats.recent_tournaments_30d}
              </Title>
            </Paper>
          </SimpleGrid>
        </Stack>
      </Paper>

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
        {renderTierBreakdown(labels.clubsByTierTitle, stats.clubs_by_tier, stats.clubs_total)}
        {renderTierBreakdown(
          labels.licensesByTierTitle,
          stats.licenses_by_tier,
          stats.licenses_total
        )}
      </SimpleGrid>
    </Stack>
  );
}
