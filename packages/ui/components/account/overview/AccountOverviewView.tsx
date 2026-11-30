'use client';

import React from 'react';
import { Badge, Group, Loader, Paper, Stack, Text, Title } from '@mantine/core';
import { AccountBadgesCard } from './AccountBadgesCard';
import { AccountDutiesCard } from './AccountDutiesCard';
import { AccountEloChartCard } from './AccountEloChartCard';
import { AccountReservationsCard } from './AccountReservationsCard';
import { AccountScoreReminderBanner } from './AccountScoreReminderBanner';
import type { AccountOverviewViewProps } from './types';

export * from './types';
export * from './AccountScoreReminderBanner';
export * from './AccountEloChartCard';
export * from './AccountReservationsCard';
export * from './AccountDutiesCard';
export * from './AccountBadgesCard';

export function AccountOverviewView({
  locale,
  data,
  loading = false,
  labels,
  extraBottomSlot,
}: AccountOverviewViewProps) {
  return (
    <Stack gap="lg" className="gts-full-width">
      <Paper p={{ base: 'lg', md: 'xl' }} radius="md" className="gts-panel-header">
        <Stack gap="xs">
          <Group gap="xs">
            <Badge variant="outline" size="sm" className="brand-logo gts-tier-badge">
              {labels.eyebrow}
            </Badge>
          </Group>
          <Title order={2} className="brand-logo gts-army-title">
            {labels.title}
          </Title>
          <Text size="sm" className="gts-text-secondary">
            {labels.subtitle}
          </Text>
        </Stack>
      </Paper>

      {loading && !data ? (
        <Group justify="center" py="xl">
          <Loader size="md" />
        </Group>
      ) : (
        <>
          <AccountScoreReminderBanner
            locale={locale}
            items={data?.pending_score_submissions || []}
            labels={labels}
          />

          <AccountEloChartCard
            locale={locale}
            series={data?.elo_series || []}
            labels={labels}
          />

          <AccountReservationsCard
            locale={locale}
            reservations={data?.table_reservations || []}
            labels={labels}
          />

          <AccountDutiesCard
            locale={locale}
            judgeTournaments={data?.duties.judge_tournaments || []}
            judgeMatches={data?.duties.judge_action_matches || []}
            dmCampaigns={data?.duties.dm_campaigns || []}
            labels={labels}
          />

          <AccountBadgesCard
            badges={data?.badges || []}
            labels={labels}
          />

          {extraBottomSlot}
        </>
      )}
    </Stack>
  );
}
