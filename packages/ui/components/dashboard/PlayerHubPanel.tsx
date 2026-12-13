'use client';

import React from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Group,
  Loader,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import {
  IconClock,
  IconCompass,
  IconExternalLink,
  IconSwords,
  IconTrophy,
} from '@tabler/icons-react';
import { DashboardHubData, DashboardHubLabels, fmtDate } from './types';

export interface PlayerHubPanelProps {
  locale: string;
  hub: DashboardHubData | null;
  loadingHub?: boolean;
  labels: DashboardHubLabels;
}

export function PlayerHubPanel({
  locale,
  hub,
  loadingHub = false,
  labels,
}: PlayerHubPanelProps) {
  if (loadingHub && !hub) {
    return (
      <Group justify="center" py="xl">
        <Loader size="md" />
      </Group>
    );
  }

  return (
    <Stack gap="lg">
      {/* ELO Per Game System */}
      <Paper p="lg" radius="md" className="gts-panel-card">
        <Group gap="xs" mb="md">
          <IconTrophy size={18} className="gts-section-icon" />
          <Text className="gts-section-heading">{labels.eloTitle}</Text>
        </Group>
        {(hub?.player.elos || []).length === 0 ? (
          <div className="gts-empty-state">{labels.eloEmpty}</div>
        ) : (
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
            {hub!.player.elos.map((e) => (
              <Paper key={e.system} p="md" radius="md" className="gts-subcard gts-hub-elo-card">
                <Group justify="space-between" align="flex-start" mb={6}>
                  <Text fw={700} size="sm" className="gts-text-heading">
                    {e.system}
                  </Text>
                  <Badge size="xs" variant="outline" className="gts-tier-badge">
                    {labels.rankLabel} #{e.rank} / {e.total_players}
                  </Badge>
                </Group>
                <Group justify="space-between" align="baseline">
                  <Title order={2} className="brand-logo gts-hub-elo-value">
                    {e.elo}
                  </Title>
                  <Text size="xs" className="gts-text-muted">
                    {e.matches_played} {labels.matchesUnit}
                  </Text>
                </Group>
              </Paper>
            ))}
          </SimpleGrid>
        )}
      </Paper>

      {/* Upcoming Pickup Games */}
      <Paper p="lg" radius="md" className="gts-panel-card">
        <Group justify="space-between" mb="md" wrap="wrap">
          <Group gap="xs">
            <IconSwords size={18} className="gts-section-icon" />
            <Text className="gts-section-heading">{labels.myGamesTitle}</Text>
          </Group>
          <Button
            component={Link}
            href={`/${locale}/games`}
            size="xs"
            variant="default"
            className="gts-btn-ghost"
            rightSection={<IconExternalLink size={13} />}
          >
            {labels.browseGamesCta}
          </Button>
        </Group>
        {(hub?.player.upcoming_games || []).length === 0 ? (
          <div className="gts-empty-state">{labels.myGamesEmpty}</div>
        ) : (
          <Stack gap="xs">
            {hub!.player.upcoming_games.map((g) => (
              <Paper key={g.id} p="sm" radius="md" className="gts-subcard">
                <Group justify="space-between" wrap="wrap" gap="xs">
                  <Group gap="xs" wrap="wrap">
                    <Text fw={700} size="sm" className="gts-text-heading">
                      {g.system}
                    </Text>
                    <Badge size="xs" variant="outline" className="gts-game-meta-tag">
                      {g.format_type}
                    </Badge>
                    <Badge
                      size="xs"
                      variant="outline"
                      className="gts-status-badge"
                      data-tone={g.status === 'Matched' ? 'success' : 'accent'}
                    >
                      {g.status}
                    </Badge>
                    <Text size="xs" className="gts-text-muted">
                      {g.is_virtual ? labels.onlineLabel : g.club_name || '—'}
                    </Text>
                  </Group>
                  <Group gap={5} wrap="nowrap" className="gts-text-secondary">
                    <IconClock size={13} />
                    <Text size="xs">{fmtDate(g.start_time, locale)}</Text>
                  </Group>
                </Group>
                {g.players.length > 0 && (
                  <Text size="xs" className="gts-text-muted" mt={4}>
                    {g.players.map((p) => p.display_name).join(' vs. ')}
                  </Text>
                )}
              </Paper>
            ))}
          </Stack>
        )}
      </Paper>

      {/* Tournaments & Campaigns 2-col */}
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
        <Paper p="lg" radius="md" className="gts-panel-card">
          <Group gap="xs" mb="md">
            <IconTrophy size={18} className="gts-section-icon" />
            <Text className="gts-section-heading">{labels.myTournamentsTitle}</Text>
          </Group>
          {(hub?.player.upcoming_tournaments || []).length === 0 ? (
            <div className="gts-empty-state">{labels.myTournamentsEmpty}</div>
          ) : (
            <Stack gap="xs">
              {hub!.player.upcoming_tournaments.map((tr) => (
                <Paper
                  key={tr.id}
                  component={Link}
                  href={`/${locale}/tournaments/${tr.id}`}
                  p="sm"
                  radius="md"
                  className="gts-subcard gts-hub-link-card"
                >
                  <Group justify="space-between" wrap="nowrap">
                    <Stack gap={2} className="gts-grow">
                      <Text fw={700} size="sm" className="gts-text-heading" truncate="end">
                        {tr.name}
                      </Text>
                      <Text size="xs" className="gts-text-muted">
                        {tr.system} {tr.club_name ? `· ${tr.club_name}` : ''}
                      </Text>
                    </Stack>
                    <Badge size="xs" variant="outline" className="gts-status-badge">
                      {tr.status}
                    </Badge>
                  </Group>
                </Paper>
              ))}
            </Stack>
          )}
        </Paper>

        <Paper p="lg" radius="md" className="gts-panel-card">
          <Group gap="xs" mb="md">
            <IconCompass size={18} className="gts-section-icon" />
            <Text className="gts-section-heading">{labels.myCampaignsTitle}</Text>
          </Group>
          {(hub?.player.campaigns || []).length === 0 ? (
            <div className="gts-empty-state">{labels.myCampaignsEmpty}</div>
          ) : (
            <Stack gap="xs">
              {hub!.player.campaigns.map((c) => (
                <Paper
                  key={c.id}
                  component={Link}
                  href={`/${locale}/campaigns/${c.id}`}
                  p="sm"
                  radius="md"
                  className="gts-subcard gts-hub-link-card"
                >
                  <Group justify="space-between" wrap="nowrap">
                    <Stack gap={2} className="gts-grow">
                      <Text fw={700} size="sm" className="gts-text-heading" truncate="end">
                        {c.title}
                      </Text>
                      <Text size="xs" className="gts-text-muted">
                        {c.system} · {labels.chapterLabel} {c.current_chapter}
                        {c.total_chapters ? `/${c.total_chapters}` : ''}
                      </Text>
                    </Stack>
                    {c.next_session_at && (
                      <Text size="xs" className="gts-text-accent">
                        {fmtDate(c.next_session_at, locale)}
                      </Text>
                    )}
                  </Group>
                </Paper>
              ))}
            </Stack>
          )}
        </Paper>
      </SimpleGrid>
    </Stack>
  );
}
