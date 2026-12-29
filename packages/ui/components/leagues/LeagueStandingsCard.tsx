'use client';

import React from 'react';
import {
  Badge,
  Button,
  Group,
  Paper,
  Progress,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import {
  IconCalendar,
  IconCrown,
  IconMedal,
  IconSwords,
  IconUserMinus,
  IconUserPlus,
  IconUsers,
} from '@tabler/icons-react';
import { LeagueStatus } from '../types';

export interface LeagueStandingRow {
  rank: number;
  user_id: string;
  display_name: string;
  games_played: number;
  wins: number;
  draws: number;
  losses: number;
  win_rate: number;
  points_scored: number;
  points_conceded: number;
  score_diff: number;
  league_score: number;
  elo: number;
  is_winner?: boolean;
}

export interface LeagueDto {
  id: string;
  club_id: string;
  club_name?: string | null;
  club_slug?: string | null;
  name: string;
  system: string;
  description?: string | null;
  status: LeagueStatus | string;
  season_months: number;
  starts_at: string | null;
  ends_at: string | null;
  min_games_for_full_weight: number;
  auto_enroll_club_games: boolean;
  progress_percent: number;
  days_remaining: number;
  participants_count: number;
  games_count: number;
  is_enrolled?: boolean;
  winner_user_id?: string | null;
  winner_name?: string | null;
  finalized_at?: string | null;
  standings: LeagueStandingRow[];
}

export interface LeagueStandingsLabels {
  statusActive: string;
  statusUpcoming: string;
  statusCompleted: string;
  allSystemsLabel: string;
  daysLeftLabel: string;
  seasonEndedLabel: string;
  playersUnit: string;
  gamesUnit: string;
  winnerBannerPrefix: string;
  scoringHint: string;
  joinBtn: string;
  leaveBtn: string;
  loginToJoinBtn: string;
  emptyStandings: string;
  colRank: string;
  colPlayer: string;
  colGames: string;
  colRecord: string;
  colWinRate: string;
  colScore: string;
  colElo: string;
}

export interface LeagueStandingsCardProps {
  league: LeagueDto;
  locale: string;
  isAuthenticated?: boolean;
  busy?: boolean;
  onJoin?: (leagueId: string) => void;
  onLeave?: (leagueId: string) => void;
  onRequireLogin?: () => void;
  actionsSlot?: React.ReactNode;
  labels: LeagueStandingsLabels;
}

function formatDateShort(iso: string | null, locale: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function LeagueStandingsCard({
  league,
  locale,
  isAuthenticated = false,
  busy = false,
  onJoin,
  onLeave,
  onRequireLogin,
  actionsSlot,
  labels,
}: LeagueStandingsCardProps) {
  const isCompleted = league.status === LeagueStatus.COMPLETED;
  const isUpcoming = league.status === LeagueStatus.UPCOMING;
  const statusTone = isCompleted ? 'gold' : isUpcoming ? 'accent' : 'success';
  const statusLabel = isCompleted
    ? labels.statusCompleted
    : isUpcoming
      ? labels.statusUpcoming
      : labels.statusActive;

  const displaySystem =
    !league.system || league.system.toLowerCase() === 'all'
      ? labels.allSystemsLabel
      : league.system;

  return (
    <Paper p="lg" radius="md" className="gts-panel-card">
      <Stack gap="md">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
          <Stack gap={4}>
            <Group gap="xs" wrap="wrap">
              <IconMedal size={20} className="gts-section-icon" />
              <Title order={4} className="brand-logo gts-text-heading">
                {league.name}
              </Title>
              <Badge variant="outline" size="xs" className="gts-status-badge" data-tone={statusTone}>
                {statusLabel}
              </Badge>
              <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                {displaySystem}
              </Badge>
            </Group>

            {league.description && (
              <Text size="sm" className="gts-text-secondary">
                {league.description}
              </Text>
            )}

            <Group gap="md" wrap="wrap" mt={2}>
              <Group gap={4}>
                <IconCalendar size={14} className="gts-text-muted" />
                <Text size="xs" className="gts-text-muted">
                  {formatDateShort(league.starts_at, locale)} – {formatDateShort(league.ends_at, locale)}
                </Text>
              </Group>
              <Group gap={4}>
                <IconUsers size={14} className="gts-text-muted" />
                <Text size="xs" className="gts-text-muted">
                  {league.participants_count} {labels.playersUnit}
                </Text>
              </Group>
              <Group gap={4}>
                <IconSwords size={14} className="gts-text-muted" />
                <Text size="xs" className="gts-text-muted">
                  {league.games_count} {labels.gamesUnit}
                </Text>
              </Group>
            </Group>
          </Stack>

          <Group gap="xs" wrap="wrap">
            {actionsSlot}
            {!isCompleted && (onJoin || onLeave || onRequireLogin) && (
              isAuthenticated ? (
                league.is_enrolled ? (
                  onLeave && (
                    <Button
                      size="xs"
                      variant="default"
                      className="gts-btn-ghost"
                      leftSection={<IconUserMinus size={14} />}
                      loading={busy}
                      onClick={() => onLeave(league.id)}
                    >
                      {labels.leaveBtn}
                    </Button>
                  )
                ) : (
                  onJoin && (
                    <Button
                      size="xs"
                      variant="default"
                      className="gts-btn-primary"
                      leftSection={<IconUserPlus size={14} />}
                      loading={busy}
                      onClick={() => onJoin(league.id)}
                    >
                      {labels.joinBtn}
                    </Button>
                  )
                )
              ) : (
                onRequireLogin && (
                  <Button
                    size="xs"
                    variant="default"
                    className="gts-btn-secondary"
                    leftSection={<IconUserPlus size={14} />}
                    onClick={onRequireLogin}
                  >
                    {labels.loginToJoinBtn}
                  </Button>
                )
              )
            )}
          </Group>
        </Group>

        {/* Season Progress */}
        <Stack gap={4}>
          <Group justify="space-between">
            <Text size="xs" className="gts-text-muted">
              {labels.scoringHint.replace('{minGames}', String(league.min_games_for_full_weight))}
            </Text>
            <Text size="xs" fw={600} className="gts-text-secondary">
              {isCompleted
                ? labels.seasonEndedLabel
                : labels.daysLeftLabel.replace('{days}', String(league.days_remaining))}
            </Text>
          </Group>
          <Progress value={league.progress_percent} size="sm" radius="xl" />
        </Stack>

        {/* Champion Banner */}
        {isCompleted && league.winner_name && (
          <Paper p="sm" radius="md" className="gts-subcard">
            <Group gap="xs" align="center" wrap="wrap">
              <IconCrown size={18} className="gts-section-icon" />
              <Text size="sm" fw={700} className="gts-text-heading">
                {labels.winnerBannerPrefix}: {league.winner_name}
              </Text>
            </Group>
          </Paper>
        )}

        {/* Standings Table */}
        {league.standings.length === 0 ? (
          <div className="gts-empty-state">{labels.emptyStandings}</div>
        ) : (
          <Table.ScrollContainer minWidth={560}>
            <Table
              withRowBorders
              classNames={{
                thead: 'gts-army-table-head',
                th: 'gts-army-table-th',
                td: 'gts-army-table-td',
              }}
            >
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{labels.colRank}</Table.Th>
                  <Table.Th>{labels.colPlayer}</Table.Th>
                  <Table.Th ta="right">{labels.colGames}</Table.Th>
                  <Table.Th ta="right">{labels.colRecord}</Table.Th>
                  <Table.Th ta="right">{labels.colWinRate}</Table.Th>
                  <Table.Th ta="right">{labels.colElo}</Table.Th>
                  <Table.Th ta="right">{labels.colScore}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {league.standings.map((row) => (
                  <Table.Tr key={row.user_id}>
                    <Table.Td>
                      <Group gap={4} wrap="nowrap">
                        {row.rank === 1 && row.games_played > 0 && (
                          <IconCrown size={14} className="gts-section-icon" />
                        )}
                        <Text size="sm" fw={row.rank <= 3 ? 700 : 500} className="gts-text-heading">
                          #{row.rank}
                        </Text>
                      </Group>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" fw={600} className="gts-text-heading">
                        {row.display_name}
                      </Text>
                    </Table.Td>
                    <Table.Td ta="right">
                      <Text size="sm" className="gts-text-secondary">
                        {row.games_played}
                      </Text>
                    </Table.Td>
                    <Table.Td ta="right">
                      <Text size="xs" className="gts-text-secondary">
                        {row.wins} / {row.draws} / {row.losses}
                      </Text>
                    </Table.Td>
                    <Table.Td ta="right">
                      <Text size="xs" className="gts-text-muted">
                        {row.win_rate.toFixed(1)}%
                      </Text>
                    </Table.Td>
                    <Table.Td ta="right">
                      <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                        {row.elo}
                      </Badge>
                    </Table.Td>
                    <Table.Td ta="right">
                      <Text size="sm" fw={700} className="gts-text-heading">
                        {row.league_score.toFixed(2)}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}
      </Stack>
    </Paper>
  );
}
