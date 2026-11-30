'use client';

import React from 'react';
import Link from 'next/link';
import {
  Avatar,
  Badge,
  Button,
  Group,
  Paper,
  Progress,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import {
  IconBuildingStore,
  IconCalendarTime,
  IconClock,
  IconExternalLink,
  IconKey,
  IconTrophy,
} from '@tabler/icons-react';
import {
  formatShiftDate,
  formatShiftRange,
  StaffEmployment,
  StaffPortalLabels,
  StaffShift,
} from './types';

export interface StaffOverviewSectionProps {
  locale: string;
  employments: StaffEmployment[];
  upcomingShifts: StaffShift[];
  pastShifts: StaffShift[];
  labels: StaffPortalLabels;
}

export function StaffOverviewSection({
  locale,
  employments,
  upcomingShifts,
  pastShifts,
  labels,
}: StaffOverviewSectionProps) {
  return (
    <Stack gap="lg">
      {/* Employment & Hours Cards */}
      <SimpleGrid cols={{ base: 1, lg: employments.length > 1 ? 2 : 1 }} spacing="md">
        {employments.map((emp) => {
          const pct =
            emp.weekly_hours > 0
              ? Math.min(100, Math.round((emp.hours_this_week / emp.weekly_hours) * 100))
              : 0;
          return (
            <Paper key={emp.id} p="lg" radius="md" className="gts-panel-card">
              <Stack gap="md">
                <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
                  <Group gap="sm" wrap="nowrap">
                    <Avatar src={emp.club_logo_url || undefined} size={42} radius="md">
                      <IconBuildingStore size={20} />
                    </Avatar>
                    <Stack gap={2}>
                      <Text fw={700} size="md" className="gts-text-heading">
                        {emp.club_name}
                      </Text>
                      <Text size="xs" className="gts-text-secondary">
                        {emp.role_title}
                      </Text>
                    </Stack>
                  </Group>
                  <Button
                    component={Link}
                    href={`/${locale}/s/${emp.club_slug}`}
                    size="xs"
                    variant="subtle"
                    rightSection={<IconExternalLink size={13} />}
                  >
                    {labels.openStorefront}
                  </Button>
                </Group>

                <Group gap="xs" wrap="wrap">
                  {emp.is_keymaster && (
                    <Badge size="xs" variant="light" color="blue" leftSection={<IconKey size={11} />}>
                      {labels.roleKeymaster}
                    </Badge>
                  )}
                  {emp.can_manage_tournaments && (
                    <Badge size="xs" variant="light" color="cyan" leftSection={<IconTrophy size={11} />}>
                      {labels.roleTournaments}
                    </Badge>
                  )}
                  {emp.can_manage_events && (
                    <Badge size="xs" variant="light" color="violet">
                      {labels.roleEvents}
                    </Badge>
                  )}
                </Group>

                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                  <Paper p="sm" radius="md" className="gts-subcard">
                    <Group justify="space-between" mb={6}>
                      <Text size="xs" className="gts-text-muted">
                        {labels.hoursThisWeek}
                      </Text>
                      <Text size="xs" fw={700} className="gts-text-heading">
                        {emp.hours_this_week} / {emp.weekly_hours} {labels.hoursUnit}
                      </Text>
                    </Group>
                    <Progress value={pct} size="sm" radius="xl" />
                  </Paper>
                  <Paper p="sm" radius="md" className="gts-subcard">
                    <Text size="xs" className="gts-text-muted">
                      {labels.hoursThisMonth}
                    </Text>
                    <Text size="lg" fw={700} className="gts-text-heading">
                      {emp.hours_this_month} {labels.hoursUnit}
                    </Text>
                  </Paper>
                </SimpleGrid>
              </Stack>
            </Paper>
          );
        })}
      </SimpleGrid>

      {/* Upcoming Shifts */}
      <Paper p="lg" radius="md" className="gts-panel-card">
        <Group justify="space-between" mb="md" wrap="wrap">
          <Group gap="xs">
            <IconCalendarTime size={18} className="gts-section-icon" />
            <Text className="gts-section-heading">{labels.upcomingShiftsTitle}</Text>
          </Group>
          <Badge variant="outline" className="gts-tier-badge">
            {upcomingShifts.length}
          </Badge>
        </Group>

        {upcomingShifts.length === 0 ? (
          <div className="gts-empty-state">{labels.upcomingShiftsEmpty}</div>
        ) : (
          <Table.ScrollContainer minWidth={560}>
            <Table highlightOnHover verticalSpacing="sm">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{labels.colDate}</Table.Th>
                  <Table.Th>{labels.colTime}</Table.Th>
                  <Table.Th>{labels.colClub}</Table.Th>
                  <Table.Th>{labels.colDuration}</Table.Th>
                  <Table.Th>{labels.colNote}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {upcomingShifts.map((s) => (
                  <Table.Tr key={s.id}>
                    <Table.Td>
                      <Text size="sm" fw={600} className="gts-text-heading">
                        {formatShiftDate(s.start_time, locale)}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Group gap={6} wrap="nowrap">
                        <IconClock size={14} className="gts-text-muted" />
                        <Text size="sm">{formatShiftRange(s.start_time, s.end_time, locale)}</Text>
                      </Group>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">{s.club_name}</Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge size="xs" variant="light">
                        {s.duration_hours} {labels.hoursUnit}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" className="gts-text-muted">
                        {s.note || '—'}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}
      </Paper>

      {/* Recent Past Shifts */}
      {pastShifts.length > 0 && (
        <Paper p="lg" radius="md" className="gts-panel-card">
          <Group gap="xs" mb="md">
            <IconClock size={18} className="gts-section-icon" />
            <Text className="gts-section-heading">{labels.pastShiftsTitle}</Text>
          </Group>
          <Stack gap="xs">
            {pastShifts.slice(0, 6).map((s) => (
              <Paper key={s.id} p="sm" radius="md" className="gts-subcard">
                <Group justify="space-between" wrap="wrap" gap="xs">
                  <Group gap="sm">
                    <Text size="sm" fw={600} className="gts-text-heading">
                      {formatShiftDate(s.start_time, locale)}
                    </Text>
                    <Text size="xs" className="gts-text-secondary">
                      {formatShiftRange(s.start_time, s.end_time, locale)}
                    </Text>
                    <Text size="xs" className="gts-text-muted">
                      • {s.club_name}
                    </Text>
                  </Group>
                  <Badge size="xs" variant="outline">
                    {s.duration_hours} {labels.hoursUnit}
                  </Badge>
                </Group>
              </Paper>
            ))}
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
