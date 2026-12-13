'use client';

import React from 'react';
import Link from 'next/link';
import { Badge, Button, Group, Paper, Progress, SimpleGrid, Stack, Text } from '@mantine/core';
import {
  IconCompass,
  IconExternalLink,
  IconGavel,
  IconSwords,
} from '@tabler/icons-react';
import {
  formatOverviewDate,
  type AccountDutyDmCampaign,
  type AccountDutyJudgeMatch,
  type AccountDutyJudgeTournament,
  type AccountOverviewLabels,
} from './types';

export interface AccountDutiesCardProps {
  locale: string;
  judgeTournaments: AccountDutyJudgeTournament[];
  judgeMatches: AccountDutyJudgeMatch[];
  dmCampaigns: AccountDutyDmCampaign[];
  labels: AccountOverviewLabels;
}

export function AccountDutiesCard({
  locale,
  judgeTournaments,
  judgeMatches,
  dmCampaigns,
  labels,
}: AccountDutiesCardProps) {
  const hasJudge = judgeTournaments.length > 0 || judgeMatches.length > 0;
  const hasDm = dmCampaigns.length > 0;

  if (!hasJudge && !hasDm) return null;

  return (
    <Paper p="lg" radius="md" className="gts-panel-card">
      <Stack gap="md">
        <Group gap="xs">
          <IconGavel size={18} className="gts-section-icon" />
          <Text className="gts-section-heading">{labels.dutiesSectionTitle}</Text>
        </Group>

        <SimpleGrid cols={{ base: 1, lg: hasJudge && hasDm ? 2 : 1 }} spacing="md">
          {hasJudge && (
            <Paper p="md" radius="md" className="gts-subcard">
              <Stack gap="sm">
                <Group gap="xs">
                  <IconGavel size={16} className="gts-section-icon" />
                  <Text size="sm" fw={700} className="gts-text-heading">
                    {labels.dutiesJudgeHeading}
                  </Text>
                </Group>

                {judgeTournaments.map((jt) => (
                  <Paper key={jt.id} p="sm" radius="md" className="gts-panel-card">
                    <Group justify="space-between" wrap="wrap" gap="xs">
                      <Stack gap={2}>
                        <Text size="sm" fw={700} className="gts-text-heading">
                          {jt.name}
                        </Text>
                        <Text size="xs" className="gts-text-muted">
                          {jt.system}
                          {jt.club_name ? ` • ${jt.club_name}` : ''}
                        </Text>
                      </Stack>
                      <Group gap={6}>
                        <Badge size="xs" variant="outline">
                          {jt.open_matches_count} {labels.dutiesOpenMatchesBadge}
                        </Badge>
                        {jt.disputed_matches_count > 0 && (
                          <Badge size="xs" color="red" variant="light">
                            {jt.disputed_matches_count} {labels.dutiesDisputedBadge}
                          </Badge>
                        )}
                        <Button
                          component={Link}
                          href={`/${locale}/tournaments/${jt.id}`}
                          size="compact-xs"
                          variant="light"
                          rightSection={<IconExternalLink size={12} />}
                        >
                          {labels.dutiesOpenTournamentCta}
                        </Button>
                      </Group>
                    </Group>
                  </Paper>
                ))}

                {judgeMatches.length > 0 && (
                  <Stack gap={6}>
                    <Group gap={6}>
                      <IconSwords size={14} className="gts-text-muted" />
                      <Text size="xs" fw={700} className="gts-text-secondary">
                        {labels.dutiesJudgeMatchesHeading}
                      </Text>
                    </Group>
                    {judgeMatches.map((m) => (
                      <Group
                        key={m.id}
                        justify="space-between"
                        p="xs"
                        className="gts-panel-card"
                        wrap="wrap"
                      >
                        <Text size="xs" fw={600} className="gts-text-heading">
                          {m.tournament_name} (R{m.round_number}): {m.player1_name} vs.{' '}
                          {m.player2_name}
                        </Text>
                        <Badge
                          size="xs"
                          color={m.status === 'Disputed' ? 'red' : 'yellow'}
                          variant="light"
                        >
                          {m.status}
                        </Badge>
                      </Group>
                    ))}
                  </Stack>
                )}
              </Stack>
            </Paper>
          )}

          {hasDm && (
            <Paper p="md" radius="md" className="gts-subcard">
              <Stack gap="sm">
                <Group gap="xs">
                  <IconCompass size={16} className="gts-section-icon" />
                  <Text size="sm" fw={700} className="gts-text-heading">
                    {labels.dutiesDmHeading}
                  </Text>
                </Group>

                {dmCampaigns.map((camp) => {
                  const totalChap = camp.total_chapters || Math.max(1, camp.current_chapter);
                  const pct = Math.min(100, Math.round((camp.current_chapter / totalChap) * 100));
                  return (
                    <Paper key={camp.id} p="sm" radius="md" className="gts-panel-card">
                      <Stack gap="xs">
                        <Group justify="space-between" wrap="wrap" gap="xs">
                          <Stack gap={2}>
                            <Text size="sm" fw={700} className="gts-text-heading">
                              {camp.title}
                            </Text>
                            <Text size="xs" className="gts-text-muted">
                              {camp.system}
                              {camp.club_name ? ` • ${camp.club_name}` : ''} •{' '}
                              {camp.participants_count}/{camp.max_players}
                            </Text>
                          </Stack>
                          <Button
                            component={Link}
                            href={`/${locale}/campaigns/${camp.id}`}
                            size="compact-xs"
                            variant="light"
                            rightSection={<IconExternalLink size={12} />}
                          >
                            {labels.dutiesOpenCampaignCta}
                          </Button>
                        </Group>

                        <Group justify="space-between">
                          <Text size="xs" className="gts-text-secondary">
                            {labels.dutiesChapterLabel} {camp.current_chapter} / {totalChap}
                          </Text>
                          {camp.next_session_at && (
                            <Text size="xs" className="gts-text-muted">
                              {labels.dutiesNextSessionLabel}:{' '}
                              {formatOverviewDate(camp.next_session_at, locale)}
                            </Text>
                          )}
                        </Group>
                        <Progress value={pct} size="xs" radius="xl" />
                      </Stack>
                    </Paper>
                  );
                })}
              </Stack>
            </Paper>
          )}
        </SimpleGrid>
      </Stack>
    </Paper>
  );
}
