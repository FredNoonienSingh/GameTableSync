'use client';

import React from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Group,
  Paper,
  Progress,
  SimpleGrid,
  Stack,
  Text,
} from '@mantine/core';
import {
  IconCalendarTime,
  IconCompass,
  IconExternalLink,
  IconGavel,
} from '@tabler/icons-react';
import {
  DashboardDmCampaign,
  DashboardHubLabels,
  DashboardJudgeData,
  DashboardShiftData,
  fmtDate,
} from './types';

export interface EmployeeShiftsHubPanelProps {
  locale: string;
  shifts: DashboardShiftData;
  labels: DashboardHubLabels;
}

export function EmployeeShiftsHubPanel({
  locale,
  shifts,
  labels,
}: EmployeeShiftsHubPanelProps) {
  return (
    <Stack gap="lg">
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        {shifts.employments.map((emp) => {
          const pct = Math.min(100, Math.round((shifts.hours_this_week / (emp.weekly_hours || 1)) * 100));
          return (
            <Paper key={emp.club_id} p="md" radius="md" className="gts-panel-card">
              <Group justify="space-between" mb={6}>
                <Text fw={700} size="sm" className="gts-text-heading">{emp.club_name}</Text>
                <Badge size="xs" variant="outline" className="gts-tier-badge">{emp.role_title}</Badge>
              </Group>
              <Text size="xs" className="gts-text-muted" mb={6}>
                {labels.weeklyHoursLabel}: {shifts.hours_this_week}h / {emp.weekly_hours}h
              </Text>
              <Progress value={pct} size="sm" radius="xl" />
            </Paper>
          );
        })}
      </SimpleGrid>

      <Paper p="lg" radius="md" className="gts-panel-card">
        <Group justify="space-between" align="center" mb="md" wrap="wrap" gap="sm">
          <Group gap="xs">
            <IconCalendarTime size={18} className="gts-section-icon" />
            <Text className="gts-section-heading">{labels.shiftsTitle}</Text>
          </Group>
          <Button
            component={Link}
            href={`/${locale}/staff`}
            size="xs"
            variant="light"
            rightSection={<IconExternalLink size={14} />}
          >
            {labels.openStaffPortalCta || labels.tabShifts}
          </Button>
        </Group>
        {shifts.upcoming_shifts.length === 0 ? (
          <div className="gts-empty-state">{labels.shiftsEmpty}</div>
        ) : (
          <Stack gap="xs">
            {shifts.upcoming_shifts.map((s) => (
              <Group key={s.id} justify="space-between" p="sm" className="gts-subcard" wrap="wrap">
                <Stack gap={2}>
                  <Text fw={700} size="sm" className="gts-text-heading">{s.club_name}</Text>
                  <Text size="xs" className="gts-text-muted">
                    {fmtDate(s.start_time, locale)} – {fmtDate(s.end_time, locale)}
                    {s.note ? ` · ${s.note}` : ''}
                  </Text>
                </Stack>
                <Badge size="sm" variant="outline" className="gts-status-badge" data-tone="accent">
                  {s.duration_hours}h
                </Badge>
              </Group>
            ))}
          </Stack>
        )}
      </Paper>
    </Stack>
  );
}

export interface JudgeDutiesHubPanelProps {
  locale: string;
  judge: DashboardJudgeData;
  labels: DashboardHubLabels;
}

export function JudgeDutiesHubPanel({
  locale,
  judge,
  labels,
}: JudgeDutiesHubPanelProps) {
  return (
    <Stack gap="lg">
      <Paper p="lg" radius="md" className="gts-panel-card">
        <Group justify="space-between" mb="md" wrap="wrap">
          <Group gap="xs">
            <IconGavel size={18} className="gts-section-icon" />
            <Text className="gts-section-heading">{labels.judgeTournamentsTitle}</Text>
          </Group>
          <Button
            component={Link}
            href={`/${locale}/club/tournaments`}
            size="xs"
            variant="default"
            className="gts-btn-primary"
            rightSection={<IconExternalLink size={14} />}
          >
            {labels.manageTournamentsCta}
          </Button>
        </Group>
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          {judge.tournaments.map((tr) => (
            <Paper key={tr.id} p="md" radius="md" className="gts-subcard">
              <Group justify="space-between" mb={4}>
                <Text fw={700} size="sm" className="gts-text-heading">{tr.name}</Text>
                <Badge size="xs" variant="outline" className="gts-tier-badge">{tr.role_label}</Badge>
              </Group>
              <Text size="xs" className="gts-text-muted" mb="xs">
                {tr.system} {tr.club_name ? `· ${tr.club_name}` : ''}
              </Text>
              <Group gap="xs">
                <Badge size="xs" variant="outline" className="gts-status-badge" data-tone="accent">
                  {tr.open_matches_count} {labels.openMatchesBadge}
                </Badge>
                {tr.disputed_matches_count > 0 && (
                  <Badge size="xs" variant="outline" className="gts-status-badge" data-tone="danger">
                    {tr.disputed_matches_count} {labels.disputedBadge}
                  </Badge>
                )}
              </Group>
            </Paper>
          ))}
        </SimpleGrid>
      </Paper>

      <Paper p="lg" radius="md" className="gts-panel-card">
        <Text className="gts-section-heading" mb="md">{labels.judgeMatchesTitle}</Text>
        {judge.action_matches.length === 0 ? (
          <div className="gts-empty-state">{labels.judgeMatchesEmpty}</div>
        ) : (
          <Stack gap="xs">
            {judge.action_matches.map((m) => (
              <Group key={m.id} justify="space-between" p="sm" className="gts-subcard" wrap="wrap">
                <Stack gap={2}>
                  <Text fw={700} size="sm" className="gts-text-heading">
                    {m.tournament_name} · R{m.round_number}
                  </Text>
                  <Text size="xs" className="gts-text-secondary">
                    {m.player1_name} vs. {m.player2_name}
                  </Text>
                </Stack>
                <Badge
                  size="xs"
                  variant="outline"
                  className="gts-status-badge"
                  data-tone={m.status === 'Disputed' ? 'danger' : 'warning'}
                >
                  {m.status}
                </Badge>
              </Group>
            ))}
          </Stack>
        )}
      </Paper>
    </Stack>
  );
}

export interface DmCampaignsHubPanelProps {
  locale: string;
  campaigns: DashboardDmCampaign[];
  labels: DashboardHubLabels;
}

export function DmCampaignsHubPanel({
  locale,
  campaigns,
  labels,
}: DmCampaignsHubPanelProps) {
  return (
    <Paper p="lg" radius="md" className="gts-panel-card">
      <Group gap="xs" mb="md">
        <IconCompass size={18} className="gts-section-icon" />
        <Text className="gts-section-heading">{labels.dmCampaignsTitle}</Text>
      </Group>
      {campaigns.length === 0 ? (
        <div className="gts-empty-state">{labels.dmCampaignsEmpty}</div>
      ) : (
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          {campaigns.map((c) => (
            <Paper key={c.id} p="md" radius="md" className="gts-subcard">
              <Stack gap="xs">
                <Group justify="space-between" align="flex-start">
                  <Stack gap={2}>
                    <Text fw={700} size="sm" className="gts-text-heading">{c.title}</Text>
                    <Text size="xs" className="gts-text-muted">
                      {c.system} {c.club_name ? `· ${c.club_name}` : ''}
                    </Text>
                  </Stack>
                  <Badge size="xs" variant="outline" className="gts-status-badge" data-tone="accent">
                    {c.participants_count} / {c.max_players}
                  </Badge>
                </Group>
                <Text size="xs" className="gts-text-secondary">
                  {labels.chapterLabel} {c.current_chapter}
                  {c.total_chapters ? ` / ${c.total_chapters}` : ''}
                  {c.next_session_title ? ` · ${labels.nextSessionLabel}: ${c.next_session_title}` : ''}
                </Text>
                {c.next_session_at && (
                  <Text size="xs" className="gts-text-muted">
                    {fmtDate(c.next_session_at, locale)}
                  </Text>
                )}
                <Group justify="flex-end">
                  <Button
                    component={Link}
                    href={`/${locale}/campaigns/${c.id}`}
                    size="xs"
                    variant="default"
                    className="gts-btn-primary"
                    rightSection={<IconExternalLink size={13} />}
                  >
                    {labels.openDmEditorCta}
                  </Button>
                </Group>
              </Stack>
            </Paper>
          ))}
        </SimpleGrid>
      )}
    </Paper>
  );
}
