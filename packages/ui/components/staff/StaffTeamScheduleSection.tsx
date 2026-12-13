'use client';

import React from 'react';
import {
  Badge,
  Group,
  Paper,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import { IconUsers } from '@tabler/icons-react';
import {
  formatShiftDate,
  formatShiftRange,
  StaffColleagueShift,
  StaffPortalLabels,
} from './types';

export interface StaffTeamScheduleSectionProps {
  locale: string;
  colleagueShifts: StaffColleagueShift[];
  labels: StaffPortalLabels;
}

export function StaffTeamScheduleSection({
  locale,
  colleagueShifts,
  labels,
}: StaffTeamScheduleSectionProps) {
  return (
    <Paper p="lg" radius="md" className="gts-panel-card">
      <Group justify="space-between" mb="md" wrap="wrap">
        <Group gap="xs">
          <IconUsers size={18} className="gts-section-icon" />
          <Stack gap={2}>
            <Text className="gts-section-heading">{labels.teamScheduleTitle}</Text>
            <Text size="xs" className="gts-text-secondary">
              {labels.teamScheduleSubtitle}
            </Text>
          </Stack>
        </Group>
        <Badge variant="outline" className="gts-tier-badge">
          {colleagueShifts.length}
        </Badge>
      </Group>

      {colleagueShifts.length === 0 ? (
        <div className="gts-empty-state">{labels.teamScheduleEmpty}</div>
      ) : (
        <Table.ScrollContainer minWidth={560}>
          <Table highlightOnHover verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{labels.colDate}</Table.Th>
                <Table.Th>{labels.colTime}</Table.Th>
                <Table.Th>{labels.colEmployee}</Table.Th>
                <Table.Th>{labels.colClub}</Table.Th>
                <Table.Th>{labels.colNote}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {colleagueShifts.map((s) => (
                <Table.Tr key={s.id} className={s.is_me ? 'gts-hub-leaderboard-me' : undefined}>
                  <Table.Td>
                    <Text size="sm" fw={600} className="gts-text-heading">
                      {formatShiftDate(s.start_time, locale)}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">{formatShiftRange(s.start_time, s.end_time, locale)}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Group gap="xs" wrap="nowrap">
                      <Text size="sm" fw={s.is_me ? 700 : 500}>
                        {s.display_name}
                      </Text>
                      {s.is_me && (
                        <Badge size="xs" variant="light" color="cyan">
                          {labels.youBadge}
                        </Badge>
                      )}
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">{s.club_name}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="xs" className="gts-text-muted">
                      {s.note || s.role_title || '—'}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}
    </Paper>
  );
}
