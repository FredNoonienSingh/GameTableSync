'use client';

import React from 'react';
import {
  Avatar,
  Badge,
  Box,
  Group,
  Loader,
  Paper,
  Select,
  Table,
  Text,
} from '@mantine/core';
import { IconCrown } from '@tabler/icons-react';
import { DashboardHubLabels, LeaderboardData } from './types';

export interface LeaderboardsHubPanelProps {
  leaderboard: LeaderboardData | null;
  loadingLeaderboard?: boolean;
  onSelectLeaderboardSystem: (system: string) => void;
  labels: DashboardHubLabels;
}

export function LeaderboardsHubPanel({
  leaderboard,
  loadingLeaderboard = false,
  onSelectLeaderboardSystem,
  labels,
}: LeaderboardsHubPanelProps) {
  return (
    <Paper p="lg" radius="md" className="gts-panel-card gts-form">
      <Group justify="space-between" align="flex-end" mb="md" wrap="wrap" gap="md">
        <Group gap="xs">
          <IconCrown size={20} className="gts-section-icon" />
          <Text className="gts-section-heading">{labels.leaderboardTitle}</Text>
        </Group>

        <Group gap="sm" align="flex-end" wrap="wrap">
          {leaderboard?.my_entry && (
            <Badge size="md" variant="outline" className="gts-status-badge" data-tone="accent">
              {labels.yourRankPrefix} #{leaderboard.my_entry.rank} · {leaderboard.my_entry.elo} ELO
            </Badge>
          )}
          <Select
            size="xs"
            w={240}
            label={labels.leaderboardSystemLabel}
            value={leaderboard?.selected_system || null}
            onChange={(v) => v && onSelectLeaderboardSystem(v)}
            data={(leaderboard?.systems || []).map((s) => ({
              value: s.name,
              label: `${s.name} (${s.players_count})`,
            }))}
          />
        </Group>
      </Group>

      {loadingLeaderboard ? (
        <Group justify="center" py="xl">
          <Loader size="md" />
        </Group>
      ) : !leaderboard || leaderboard.entries.length === 0 ? (
        <div className="gts-empty-state">{labels.leaderboardEmpty}</div>
      ) : (
        <Box className="gts-table-scroll">
          <Table striped highlightOnHover className="gts-data-table">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{labels.colRank}</Table.Th>
                <Table.Th>{labels.colPlayer}</Table.Th>
                <Table.Th>{labels.colElo}</Table.Th>
                <Table.Th>{labels.colMatches}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {leaderboard.entries.map((entry) => (
                <Table.Tr
                  key={entry.user_id}
                  className={entry.is_me ? 'gts-hub-leaderboard-me' : undefined}
                >
                  <Table.Td>
                    <Badge
                      size="sm"
                      variant="outline"
                      className="gts-status-badge"
                      data-tone={
                        entry.rank === 1
                          ? 'gold'
                          : entry.rank === 2
                            ? 'accent'
                            : entry.rank === 3
                              ? 'warning'
                              : undefined
                      }
                    >
                      #{entry.rank}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    <Group gap="xs" wrap="nowrap">
                      <Avatar src={entry.avatar_url || null} size={26} radius="xl">
                        {entry.display_name.slice(0, 2).toUpperCase()}
                      </Avatar>
                      <Text fw={entry.is_me ? 800 : 600} size="sm" className="gts-text-heading">
                        {entry.display_name}
                      </Text>
                    </Group>
                  </Table.Td>
                  <Table.Td fw={800} className="brand-logo gts-text-heading">
                    {entry.elo}
                  </Table.Td>
                  <Table.Td className="gts-text-muted">{entry.matches_played}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Box>
      )}
    </Paper>
  );
}
