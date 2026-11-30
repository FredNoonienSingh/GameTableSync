'use client';

import React from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import {
  IconCalendarEvent,
  IconExternalLink,
  IconSwords,
  IconTrophy,
  IconUsers,
} from '@tabler/icons-react';
import { DashboardClubSummary, DashboardHubLabels, fmtDate } from './types';

export interface ClubManagerHubPanelProps {
  locale: string;
  clubs: DashboardClubSummary[];
  selectedClubId: string | null;
  onSelectClubId: (id: string) => void;
  activeClub: DashboardClubSummary;
  labels: DashboardHubLabels;
}

export function ClubManagerHubPanel({
  locale,
  clubs,
  onSelectClubId,
  activeClub,
  labels,
}: ClubManagerHubPanelProps) {
  return (
    <Stack gap="lg">
      <Paper p="lg" radius="md" className="gts-panel-header gts-form">
        <Group justify="space-between" align="center" wrap="wrap" gap="md">
          <Group gap="sm" wrap="wrap">
            <Title order={3} className="brand-logo gts-army-title">
              {activeClub.name.toUpperCase()}
            </Title>
            <Badge variant="outline" className="gts-tier-badge">
              {activeClub.role_label}
            </Badge>
            {clubs.length > 1 && (
              <Select
                size="xs"
                w={220}
                aria-label={labels.clubSelectLabel}
                value={activeClub.id}
                onChange={(v) => v && onSelectClubId(v)}
                data={clubs.map((c) => ({ value: c.id, label: c.name }))}
              />
            )}
          </Group>
          <Button
            component={Link}
            href={`/${locale}/club`}
            size="xs"
            variant="default"
            className="gts-btn-primary"
            rightSection={<IconExternalLink size={14} />}
          >
            {labels.openClubPanelCta}
          </Button>
        </Group>
      </Paper>

      <SimpleGrid cols={{ base: 2, md: 4 }} spacing="md">
        <Paper p="md" radius="md" className="gts-panel-card">
          <Text size="xs" className="gts-eyebrow">{labels.kpiScheduledGames}</Text>
          <Title order={2} className="brand-logo gts-text-heading">{activeClub.scheduled_games.length}</Title>
        </Paper>
        <Paper p="md" radius="md" className="gts-panel-card">
          <Text size="xs" className="gts-eyebrow">{labels.kpiPendingReservations}</Text>
          <Title order={2} className="brand-logo gts-text-heading">{activeClub.pending_reservations_count}</Title>
        </Paper>
        <Paper p="md" radius="md" className="gts-panel-card">
          <Text size="xs" className="gts-eyebrow">{labels.kpiJoinRequests}</Text>
          <Title order={2} className="brand-logo gts-text-heading">{activeClub.pending_members_count}</Title>
        </Paper>
        <Paper p="md" radius="md" className="gts-panel-card">
          <Text size="xs" className="gts-eyebrow">{labels.kpiMembers}</Text>
          <Title order={2} className="brand-logo gts-text-heading">{activeClub.members_count}</Title>
        </Paper>
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="lg">
        {/* Scheduled Games at Store */}
        <Paper p="lg" radius="md" className="gts-panel-card">
          <Group gap="xs" mb="md">
            <IconSwords size={18} className="gts-section-icon" />
            <Text className="gts-section-heading">{labels.clubScheduledGamesTitle}</Text>
          </Group>
          {activeClub.scheduled_games.length === 0 ? (
            <div className="gts-empty-state">{labels.clubScheduledGamesEmpty}</div>
          ) : (
            <Stack gap="xs">
              {activeClub.scheduled_games.map((g) => (
                <Paper key={g.id} p="sm" radius="md" className="gts-subcard">
                  <Group justify="space-between" wrap="wrap" gap="xs">
                    <Group gap="xs">
                      <Text fw={700} size="sm" className="gts-text-heading">{g.system}</Text>
                      <Badge size="xs" variant="outline" className="gts-game-meta-tag">{g.format_type}</Badge>
                      <Badge size="xs" variant="outline" className="gts-status-badge">{g.status}</Badge>
                    </Group>
                    <Text size="xs" className="gts-text-muted">{fmtDate(g.start_time, locale)}</Text>
                  </Group>
                  <Text size="xs" className="gts-text-secondary" mt={4}>
                    {g.players.join(' vs. ')}
                  </Text>
                </Paper>
              ))}
            </Stack>
          )}
        </Paper>

        {/* Recent Members / Joins */}
        <Paper p="lg" radius="md" className="gts-panel-card">
          <Group gap="xs" mb="md">
            <IconUsers size={18} className="gts-section-icon" />
            <Text className="gts-section-heading">{labels.clubRecentMembersTitle}</Text>
          </Group>
          {activeClub.recent_members.length === 0 ? (
            <div className="gts-empty-state">{labels.clubRecentMembersEmpty}</div>
          ) : (
            <Stack gap="xs">
              {activeClub.recent_members.map((m) => (
                <Group key={m.id} justify="space-between" p="xs" className="gts-subcard">
                  <Text fw={600} size="sm" className="gts-text-heading">{m.display_name}</Text>
                  <Badge
                    size="xs"
                    variant="outline"
                    className="gts-status-badge"
                    data-tone={m.status === 'Approved' ? 'success' : 'warning'}
                  >
                    {m.status}
                  </Badge>
                </Group>
              ))}
            </Stack>
          )}
        </Paper>

        {/* Upcoming Events */}
        <Paper p="lg" radius="md" className="gts-panel-card">
          <Group gap="xs" mb="md">
            <IconCalendarEvent size={18} className="gts-section-icon" />
            <Text className="gts-section-heading">{labels.clubEventsTitle}</Text>
          </Group>
          {activeClub.upcoming_events.length === 0 ? (
            <div className="gts-empty-state">{labels.clubEventsEmpty}</div>
          ) : (
            <Stack gap="xs">
              {activeClub.upcoming_events.map((ev) => (
                <Group key={ev.id} justify="space-between" p="sm" className="gts-subcard">
                  <Stack gap={2}>
                    <Text fw={700} size="sm" className="gts-text-heading">{ev.title}</Text>
                    <Text size="xs" className="gts-text-muted">{fmtDate(ev.start_time, locale)}</Text>
                  </Stack>
                  <Badge size="xs" variant="outline" className="gts-status-badge" data-tone="accent">
                    {ev.attendees_count} {labels.attendeesUnit}
                  </Badge>
                </Group>
              ))}
            </Stack>
          )}
        </Paper>

        {/* Upcoming Tournaments */}
        <Paper p="lg" radius="md" className="gts-panel-card">
          <Group gap="xs" mb="md">
            <IconTrophy size={18} className="gts-section-icon" />
            <Text className="gts-section-heading">{labels.clubTournamentsTitle}</Text>
          </Group>
          {activeClub.upcoming_tournaments.length === 0 ? (
            <div className="gts-empty-state">{labels.clubTournamentsEmpty}</div>
          ) : (
            <Stack gap="xs">
              {activeClub.upcoming_tournaments.map((tr) => (
                <Group key={tr.id} justify="space-between" p="sm" className="gts-subcard">
                  <Stack gap={2}>
                    <Text fw={700} size="sm" className="gts-text-heading">{tr.name}</Text>
                    <Text size="xs" className="gts-text-muted">
                      {tr.system} · {fmtDate(tr.start_date, locale)}
                    </Text>
                  </Stack>
                  <Badge size="xs" variant="outline" className="gts-game-meta-tag">
                    {tr.participants_count} / {tr.max_players}
                  </Badge>
                </Group>
              ))}
            </Stack>
          )}
        </Paper>
      </SimpleGrid>
    </Stack>
  );
}
