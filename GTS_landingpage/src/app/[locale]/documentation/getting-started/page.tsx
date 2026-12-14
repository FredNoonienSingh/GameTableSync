'use client';

import React from 'react';
import { Badge, Paper, Stack, Table, Text, Title } from '@mantine/core';
import { useLocale } from 'next-intl';
import {
  DocsCallout,
  DocsInteractiveDemoBox,
  DocsPlayerOnboardingSandbox,
  DocsPrevNextNav,
  DocsSectionHeader,
  DocsShell,
  DocsStepList,
  LeaderboardTable,
  type UILeaderboardSystemBoard,
} from '@gts/ui';
import { useDocsShellProps } from '../docsNav';

const SAMPLE_LEADERBOARD_DATA: Record<string, UILeaderboardSystemBoard> = {
  'Warhammer 40k': {
    ranked: [
      {
        user_id: 1,
        rank: 1,
        display_name: 'CommanderVex',
        matches_played: 18,
        wins: 15,
        draws: 1,
        losses: 2,
        podiums: { first: 2, second: 1, third: 0 },
      },
      {
        user_id: 2,
        rank: 2,
        display_name: 'IronHandKira',
        matches_played: 16,
        wins: 12,
        draws: 1,
        losses: 3,
        podiums: { first: 1, second: 1, third: 1 },
      },
      {
        user_id: 3,
        rank: 3,
        display_name: 'NecronMira',
        matches_played: 14,
        wins: 10,
        draws: 0,
        losses: 4,
        podiums: { first: 0, second: 1, third: 2 },
      },
      {
        user_id: 4,
        rank: 4,
        display_name: 'TabletopHero',
        matches_played: 9,
        wins: 6,
        draws: 1,
        losses: 2,
        podiums: { first: 0, second: 0, third: 1 },
      },
    ],
    unranked: [
      { user_id: 5, display_name: 'ScoutLukas', podiums: { first: 0, second: 0, third: 0 } },
      { user_id: 6, display_name: 'WaaaghTobi', podiums: { first: 0, second: 0, third: 0 } },
    ],
  },
  'Magic: The Gathering': {
    ranked: [
      {
        user_id: 11,
        rank: 1,
        display_name: 'PlaneswalkerLea',
        matches_played: 22,
        wins: 18,
        draws: 2,
        losses: 2,
        podiums: { first: 3, second: 0, third: 1 },
      },
      {
        user_id: 12,
        rank: 2,
        display_name: 'AzoriusJan',
        matches_played: 19,
        wins: 14,
        draws: 1,
        losses: 4,
        podiums: { first: 1, second: 2, third: 0 },
      },
      {
        user_id: 13,
        rank: 3,
        display_name: 'CommanderSven',
        matches_played: 15,
        wins: 10,
        draws: 2,
        losses: 3,
        podiums: { first: 0, second: 1, third: 2 },
      },
    ],
  },
  'Age of Sigmar': {
    ranked: [
      {
        user_id: 21,
        rank: 1,
        display_name: 'StormcastLena',
        matches_played: 12,
        wins: 10,
        draws: 0,
        losses: 2,
        podiums: { first: 2, second: 0, third: 0 },
      },
      {
        user_id: 22,
        rank: 2,
        display_name: 'SoulblightMax',
        matches_played: 11,
        wins: 8,
        draws: 1,
        losses: 2,
        podiums: { first: 0, second: 2, third: 0 },
      },
    ],
  },
};

const MENU_ROWS = ['r1', 'r2', 'r3', 'r4', 'r5'] as const;

export default function GettingStartedDocsPage() {
  const locale = useLocale();
  const { t, base, shellProps } = useDocsShellProps(locale);

  const steps = [
    {
      stepNumber: '01',
      title: t('gettingStarted.steps.s1Title'),
      body: t('gettingStarted.steps.s1Body'),
      tip: t('gettingStarted.steps.s1Tip'),
    },
    {
      stepNumber: '02',
      title: t('gettingStarted.steps.s2Title'),
      body: t('gettingStarted.steps.s2Body'),
    },
    {
      stepNumber: '03',
      title: t('gettingStarted.steps.s3Title'),
      body: t('gettingStarted.steps.s3Body'),
    },
    {
      stepNumber: '04',
      title: t('gettingStarted.steps.s4Title'),
      body: t('gettingStarted.steps.s4Body'),
    },
    {
      stepNumber: '05',
      title: t('gettingStarted.steps.s5Title'),
      body: t('gettingStarted.steps.s5Body'),
    },
  ];

  return (
    <DocsShell {...shellProps} activeKey="getting-started">
      <DocsSectionHeader
        badge={t('gettingStarted.badge')}
        title={t('gettingStarted.title')}
        subtitle={t('gettingStarted.subtitle')}
      />

      <DocsCallout
        tone="tip"
        title={t('gettingStarted.quickStartTitle')}
        body={t('gettingStarted.quickStartBody')}
      />

      <DocsStepList steps={steps} />

      <DocsInteractiveDemoBox
        badge={t('gettingStarted.onboardingSandbox.badge')}
        title={t('gettingStarted.onboardingSandbox.title')}
        caption={t('gettingStarted.onboardingSandbox.caption')}
      >
        <DocsPlayerOnboardingSandbox
          labels={{
            accountSectionTitle: t('gettingStarted.onboardingSandbox.accountSectionTitle'),
            accountFreeBadge: t('gettingStarted.onboardingSandbox.accountFreeBadge'),
            accountHint: t('gettingStarted.onboardingSandbox.accountHint'),
            discordLinkedBadge: t('gettingStarted.onboardingSandbox.discordLinkedBadge'),
            discordUnlinkedBadge: t('gettingStarted.onboardingSandbox.discordUnlinkedBadge'),
            discordLinkBtn: t('gettingStarted.onboardingSandbox.discordLinkBtn'),
            discordUnlinkBtn: t('gettingStarted.onboardingSandbox.discordUnlinkBtn'),
            discordLinkedNotice: t('gettingStarted.onboardingSandbox.discordLinkedNotice'),
            discordUnlinkedNotice: t('gettingStarted.onboardingSandbox.discordUnlinkedNotice'),
            tourBadge: t('gettingStarted.onboardingSandbox.tourBadge'),
            locationsSectionTitle: t('gettingStarted.onboardingSandbox.locationsSectionTitle'),
            locationsPublicBadge: t('gettingStarted.onboardingSandbox.locationsPublicBadge'),
            locationsHint: t('gettingStarted.onboardingSandbox.locationsHint'),
            virtualBadge: t('gettingStarted.onboardingSandbox.virtualBadge'),
            joinStoreBtn: t('gettingStarted.onboardingSandbox.joinStoreBtn'),
            joinedStoreBtn: t('gettingStarted.onboardingSandbox.joinedStoreBtn'),
            feedSectionTitle: t('gettingStarted.onboardingSandbox.feedSectionTitle'),
            feedCountSuffix: t('gettingStarted.onboardingSandbox.feedCountSuffix'),
            feedFilterAll: t('gettingStarted.onboardingSandbox.feedFilterAll'),
            feedFilterAnnouncements: t('gettingStarted.onboardingSandbox.feedFilterAnnouncements'),
            feedFilterGames: t('gettingStarted.onboardingSandbox.feedFilterGames'),
            feedFilterTournaments: t('gettingStarted.onboardingSandbox.feedFilterTournaments'),
            feedFilterEvents: t('gettingStarted.onboardingSandbox.feedFilterEvents'),
            feedPinnedBadge: t('gettingStarted.onboardingSandbox.feedPinnedBadge'),
            feedEmptyTitle: t('gettingStarted.onboardingSandbox.feedEmptyTitle'),
            feedEmptyBody: t('gettingStarted.onboardingSandbox.feedEmptyBody'),
            kindAnnouncement: t('gettingStarted.onboardingSandbox.kindAnnouncement'),
            kindGame: t('gettingStarted.onboardingSandbox.kindGame'),
            kindTournament: t('gettingStarted.onboardingSandbox.kindTournament'),
            kindEvent: t('gettingStarted.onboardingSandbox.kindEvent'),
            sampleFeedItems: {
              bastionAnnTitle: t('gettingStarted.onboardingSandbox.sampleFeedItems.bastionAnnTitle'),
              bastionAnnBody: t('gettingStarted.onboardingSandbox.sampleFeedItems.bastionAnnBody'),
              bastionGameTitle: t('gettingStarted.onboardingSandbox.sampleFeedItems.bastionGameTitle'),
              bastionGameBody: t('gettingStarted.onboardingSandbox.sampleFeedItems.bastionGameBody'),
              mainhattanTourneyTitle: t(
                'gettingStarted.onboardingSandbox.sampleFeedItems.mainhattanTourneyTitle'
              ),
              mainhattanTourneyBody: t(
                'gettingStarted.onboardingSandbox.sampleFeedItems.mainhattanTourneyBody'
              ),
              mainhattanEventTitle: t(
                'gettingStarted.onboardingSandbox.sampleFeedItems.mainhattanEventTitle'
              ),
              mainhattanEventBody: t(
                'gettingStarted.onboardingSandbox.sampleFeedItems.mainhattanEventBody'
              ),
              ttsGameTitle: t('gettingStarted.onboardingSandbox.sampleFeedItems.ttsGameTitle'),
              ttsGameBody: t('gettingStarted.onboardingSandbox.sampleFeedItems.ttsGameBody'),
              ttsTourneyTitle: t('gettingStarted.onboardingSandbox.sampleFeedItems.ttsTourneyTitle'),
              ttsTourneyBody: t('gettingStarted.onboardingSandbox.sampleFeedItems.ttsTourneyBody'),
            },
          }}
        />
      </DocsInteractiveDemoBox>

      <DocsInteractiveDemoBox
        badge={t('gettingStarted.leaderboardDemo.badge')}
        title={t('gettingStarted.leaderboardDemo.title')}
        caption={t('gettingStarted.leaderboardDemo.caption')}
      >
        <LeaderboardTable data={SAMPLE_LEADERBOARD_DATA} />
      </DocsInteractiveDemoBox>

      {/* Player Navigation Cheat Sheet */}
      <Stack gap="sm">
        <Title order={2} size="h3" className="brand-logo gts-docs-subheading">
          {t('gettingStarted.menuMapHeading')}
        </Title>
        <Paper p="md" radius="md" className="gts-panel-card gts-docs-table-wrap">
          <Table.ScrollContainer minWidth={620}>
            <Table className="gts-docs-table" verticalSpacing="sm" horizontalSpacing="sm">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t('gettingStarted.menuMapHeaders.menu')}</Table.Th>
                  <Table.Th>{t('gettingStarted.menuMapHeaders.path')}</Table.Th>
                  <Table.Th>{t('gettingStarted.menuMapHeaders.purpose')}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {MENU_ROWS.map((row) => (
                  <Table.Tr key={row}>
                    <Table.Td>
                      <Badge variant="outline" size="sm" className="brand-logo gts-tier-badge">
                        {t(`gettingStarted.menuMapRows.${row}Menu`)}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" className="gts-docs-cmd-code">
                        {t(`gettingStarted.menuMapRows.${row}Path`)}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" className="gts-text-secondary">
                        {t(`gettingStarted.menuMapRows.${row}Purpose`)}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>
      </Stack>

      <DocsCallout
        tone="info"
        title={t('gettingStarted.calloutTitle')}
        body={t('gettingStarted.calloutBody')}
      />

      <DocsPrevNextNav
        prev={{
          href: base,
          eyebrow: t('shell.prevLabel'),
          label: t('shell.overview'),
        }}
        next={{
          href: `${base}/pickup-games`,
          eyebrow: t('shell.nextLabel'),
          label: t('nav.pickupGames.label'),
        }}
      />
    </DocsShell>
  );
}
