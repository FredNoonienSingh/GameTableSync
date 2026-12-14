'use client';

import React, { useMemo, useState } from 'react';
import { Alert, Stack, Tabs, Title } from '@mantine/core';
import { IconCheck, IconListNumbers, IconSitemap, IconTrophy } from '@tabler/icons-react';
import { useLocale } from 'next-intl';
import {
  CampaignArchetype,
  CampaignCard,
  CampaignStatus,
  DocsCallout,
  DocsInteractiveDemoBox,
  DocsPrevNextNav,
  DocsSectionHeader,
  DocsShell,
  DocsStepList,
  SwissTournamentGraphic,
  TournamentBracketGraphic,
  TournamentCard,
  TournamentStandingsTable,
  TournamentStatus,
  type BracketRound,
  type CampaignCardLabels,
  type SwissRound,
  type UICampaign,
  type UITournament,
  type UITournamentStanding,
} from '@gts/ui';
import { useDocsShellProps } from '../docsNav';

const SAMPLE_SWISS_ROUNDS: SwissRound[] = [
  {
    id: 'swiss-r1',
    title: 'ROUND 1',
    status: 'completed',
    matches: [
      {
        id: 'sr1-m1',
        tableNumber: 1,
        status: 'finished',
        top: { id: 1, name: 'CommanderVex', score: '88', isWinner: true, record: '1-0' },
        bottom: { id: 2, name: 'NecronMira', score: '64', isWinner: false, record: '0-1' },
      },
      {
        id: 'sr1-m2',
        tableNumber: 2,
        status: 'finished',
        top: { id: 3, name: 'StormcastLena', score: '79', isWinner: true, record: '1-0' },
        bottom: { id: 4, name: 'IronWarTimo', score: '71', isWinner: false, record: '0-1' },
      },
    ],
  },
  {
    id: 'swiss-r2',
    title: 'ROUND 2',
    status: 'active',
    matches: [
      {
        id: 'sr2-m1',
        tableNumber: 1,
        status: 'open',
        top: { id: 1, name: 'CommanderVex', score: null, isWinner: false, record: '1-0' },
        bottom: { id: 3, name: 'StormcastLena', score: null, isWinner: false, record: '1-0' },
      },
      {
        id: 'sr2-m2',
        tableNumber: 2,
        status: 'open',
        top: { id: 2, name: 'NecronMira', score: null, isWinner: false, record: '0-1' },
        bottom: { id: 4, name: 'IronWarTimo', score: null, isWinner: false, record: '0-1' },
      },
    ],
  },
];

const SAMPLE_KO_ROUNDS: BracketRound[] = [
  {
    id: 'ko-semi',
    title: 'SEMIFINALS',
    matches: [
      {
        id: 'ko-m1',
        status: 'finished',
        top: { id: 1, name: 'AtraxaMina', score: '2', isWinner: true },
        bottom: { id: 2, name: 'JaceKilian', score: '1', isWinner: false },
      },
      {
        id: 'ko-m2',
        status: 'finished',
        top: { id: 3, name: 'NissaNora', score: '2', isWinner: true },
        bottom: { id: 4, name: 'RakdosJan', score: '0', isWinner: false },
      },
    ],
  },
  {
    id: 'ko-final',
    title: 'FINALS',
    matches: [
      {
        id: 'ko-m3',
        status: 'open',
        top: { id: 1, name: 'AtraxaMina', score: null, isWinner: false },
        bottom: { id: 3, name: 'NissaNora', score: null, isWinner: false },
      },
    ],
  },
];

const SAMPLE_STANDINGS: UITournamentStanding[] = [
  { userId: 1, name: 'CommanderVex', wins: 3, draws: 0, losses: 0, totalScore: 268 },
  { userId: 3, name: 'StormcastLena', wins: 2, draws: 1, losses: 0, totalScore: 241 },
  { userId: 2, name: 'NecronMira', wins: 2, draws: 0, losses: 1, totalScore: 219 },
  { userId: 4, name: 'IronWarTimo', wins: 1, draws: 0, losses: 2, totalScore: 184 },
];

export default function OrganizedPlayDocsPage() {
  const locale = useLocale();
  const { t, base, shellProps } = useDocsShellProps(locale);

  const [registeredIds, setRegisteredIds] = useState<string[]>([]);
  const [tournamentFeedback, setTournamentFeedback] = useState<string | null>(null);
  const [joinedCampaignIds, setJoinedCampaignIds] = useState<string[]>([]);
  const [campaignFeedback, setCampaignFeedback] = useState<string | null>(null);

  const sampleTournaments: UITournament[] = useMemo(() => {
    const nextWeek = '2026-12-21T17:00:00Z';
    const nextFriday = '2026-12-18T18:00:00Z';

    return [
      {
        id: 'docs-tourn-swiss',
        name: 'Iron Bastion Autumn 40K League',
        system: 'Warhammer 40k',
        category: 'tabletop',
        format_type: '2000 pts • Pariah Nexus',
        pairing_system: 'swiss',
        schedule_mode: 'async',
        is_virtual: false,
        status: TournamentStatus.REGISTRATION,
        start_date: nextWeek,
        max_players: 16,
        participants_count: 11,
        round_duration_days: 14,
        club: {
          id: 'club-iron-bastion',
          name: 'Iron Bastion Tabletop',
          slug: 'iron-bastion',
          city: 'München',
        },
        participants: [
          { user_id: 1, display_name: 'CommanderVex' },
          { user_id: 2, display_name: 'NecronMira' },
          { user_id: 3, display_name: 'StormcastLena' },
          { user_id: 4, display_name: 'IronWarTimo' },
        ],
      },
      {
        id: 'docs-tourn-ko',
        name: 'Friday Night Modern Showdown',
        system: 'Magic: The Gathering',
        category: 'tcg',
        format_type: 'Modern • Best of 3',
        pairing_system: 'ko',
        schedule_mode: 'sync',
        is_virtual: false,
        status: TournamentStatus.REGISTRATION,
        start_date: nextFriday,
        max_players: 8,
        participants_count: 6,
        round_duration_hours: 1,
        club: {
          id: 'club-mainhattan',
          name: 'Mainhattan Dice & Decks',
          slug: 'mainhattan-dice',
          city: 'Frankfurt',
        },
        participants: [
          { user_id: 11, display_name: 'AtraxaMina' },
          { user_id: 12, display_name: 'JaceKilian' },
          { user_id: 13, display_name: 'NissaNora' },
          { user_id: 14, display_name: 'RakdosJan' },
        ],
      },
    ];
  }, []);

  const sampleCampaigns: UICampaign[] = useMemo(() => {
    const startIso = '2026-12-04T18:00:00Z';
    return [
      {
        id: 'docs-camp-necro',
        name: 'Ash Wastes Dominion: Sector 7',
        system: 'Necromunda',
        category: 'wargaming',
        campaign_type: 'Dominion Campaign',
        archetype: CampaignArchetype.SKIRMISH_LEAGUE,
        setting: 'Hive Primus — Underhive Sector 7',
        description: t('organizedPlay.sampleCampaign1Desc'),
        is_virtual: false,
        max_players: 8,
        current_chapter: 3,
        total_chapters: 8,
        session_cadence: 'Weekly',
        status: CampaignStatus.IN_PROGRESS,
        start_date: startIso,
        participants_count: 6,
        dm_name: 'ArbitratorVoss',
        club: null,
      },
      {
        id: 'docs-camp-rpg',
        name: 'Shadows over Drakenfels',
        system: 'Dungeons & Dragons 5e',
        category: 'rpg',
        campaign_type: 'Narrative Milestone',
        archetype: CampaignArchetype.RPG_HEROIC_LEVEL,
        setting: 'Drakenfels Barony',
        description: t('organizedPlay.sampleCampaign2Desc'),
        is_virtual: true,
        max_players: 5,
        current_chapter: 2,
        total_chapters: 10,
        session_cadence: 'Bi-Weekly',
        status: CampaignStatus.REGISTRATION,
        start_date: startIso,
        participants_count: 4,
        dm_name: 'GameMasterElena',
        club: null,
      },
    ];
  }, [t]);

  const campaignLabels: CampaignCardLabels = {
    statusRegistration: t('organizedPlay.campaignLabels.statusRegistration'),
    statusInProgress: t('organizedPlay.campaignLabels.statusInProgress'),
    statusCompleted: t('organizedPlay.campaignLabels.statusCompleted'),
    categoryWargaming: t('organizedPlay.campaignLabels.categoryWargaming'),
    categoryRpg: t('organizedPlay.campaignLabels.categoryRpg'),
    venueOnline: t('organizedPlay.campaignLabels.venueOnline'),
    venueInPerson: t('organizedPlay.campaignLabels.venueInPerson'),
    chapterProgress: t('organizedPlay.campaignLabels.chapterProgress', {
      current: '{current}',
      total: '{total}',
    }),
    viewDetails: t('organizedPlay.campaignLabels.viewDetails'),
    joinCta: t('organizedPlay.campaignLabels.joinCta'),
    leaveCta: t('organizedPlay.campaignLabels.leaveCta'),
    fullCta: t('organizedPlay.campaignLabels.fullCta'),
  };

  const handleToggleTournament = (tournamentId: string | number) => {
    const idStr = String(tournamentId);
    const target = sampleTournaments.find((item) => String(item.id) === idStr);
    const nextRegistered = !registeredIds.includes(idStr);
    setRegisteredIds((prev) =>
      nextRegistered ? [...prev, idStr] : prev.filter((id) => id !== idStr)
    );
    setTournamentFeedback(
      t('organizedPlay.demoTournamentFeedback', {
        name: target?.name || idStr,
        state: nextRegistered ? t('organizedPlay.demoRegistered') : t('organizedPlay.demoUnregistered'),
      })
    );
  };

  const handleToggleCampaign = (campaignId: string) => {
    const target = sampleCampaigns.find((item) => item.id === campaignId);
    const nextJoined = !joinedCampaignIds.includes(campaignId);
    setJoinedCampaignIds((prev) =>
      nextJoined ? [...prev, campaignId] : prev.filter((id) => id !== campaignId)
    );
    setCampaignFeedback(
      t('organizedPlay.demoCampaignFeedback', {
        name: target?.name || campaignId,
        state: nextJoined ? t('organizedPlay.campaignJoined') : t('organizedPlay.campaignLeft'),
      })
    );
  };

  const tournamentSteps = [
    {
      stepNumber: '01',
      title: t('organizedPlay.tournamentSteps.s1Title'),
      body: t('organizedPlay.tournamentSteps.s1Body'),
    },
    {
      stepNumber: '02',
      title: t('organizedPlay.tournamentSteps.s2Title'),
      body: t('organizedPlay.tournamentSteps.s2Body'),
    },
    {
      stepNumber: '03',
      title: t('organizedPlay.tournamentSteps.s3Title'),
      body: t('organizedPlay.tournamentSteps.s3Body'),
    },
  ];

  return (
    <DocsShell {...shellProps} activeKey="organized-play">
      <DocsSectionHeader
        badge={t('organizedPlay.badge')}
        title={t('organizedPlay.title')}
        subtitle={t('organizedPlay.subtitle')}
      />

      <Stack gap="sm">
        <Title order={2} size="h3" className="brand-logo gts-docs-subheading">
          {t('organizedPlay.tournamentsHeading')}
        </Title>
        <DocsInteractiveDemoBox
          badge={t('organizedPlay.demoTournamentBadge')}
          title={t('organizedPlay.demoTournamentTitle')}
          caption={t('organizedPlay.demoTournamentCaption')}
        >
          <Stack gap="md">
            {tournamentFeedback && (
              <Alert
                className="gts-alert"
                data-tone="success"
                icon={<IconCheck size={16} />}
                withCloseButton
                onClose={() => setTournamentFeedback(null)}
              >
                {tournamentFeedback}
              </Alert>
            )}
            {sampleTournaments.map((tourn, idx) => {
              const isReg = registeredIds.includes(String(tourn.id));
              return (
                <TournamentCard
                  key={tourn.id}
                  tournament={{
                    ...tourn,
                    participants_count: tourn.participants_count + (isReg ? 1 : 0),
                  }}
                  isAuthenticated
                  isRegistered={isReg}
                  distanceKm={idx === 0 ? 4.2 : 8.7}
                  expandable
                  defaultExpanded={idx === 0}
                  onRegisterClick={handleToggleTournament}
                  onUnregisterClick={handleToggleTournament}
                />
              );
            })}
          </Stack>
        </DocsInteractiveDemoBox>
      </Stack>

      <DocsInteractiveDemoBox
        badge={t('organizedPlay.demoBracketBadge')}
        title={t('organizedPlay.demoBracketTitle')}
        caption={t('organizedPlay.demoBracketCaption')}
      >
        <Tabs defaultValue="swiss" classNames={{ list: 'gts-tabs-list', tab: 'gts-tab' }}>
          <Tabs.List mb="md">
            <Tabs.Tab value="swiss" leftSection={<IconTrophy size={15} />}>
              {t('organizedPlay.tabSwiss')}
            </Tabs.Tab>
            <Tabs.Tab value="ko" leftSection={<IconSitemap size={15} />}>
              {t('organizedPlay.tabKo')}
            </Tabs.Tab>
            <Tabs.Tab value="standings" leftSection={<IconListNumbers size={15} />}>
              {t('organizedPlay.tabStandings')}
            </Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel value="swiss">
            <SwissTournamentGraphic rounds={SAMPLE_SWISS_ROUNDS} />
          </Tabs.Panel>

          <Tabs.Panel value="ko">
            <TournamentBracketGraphic rounds={SAMPLE_KO_ROUNDS} />
          </Tabs.Panel>

          <Tabs.Panel value="standings">
            <TournamentStandingsTable standings={SAMPLE_STANDINGS} />
          </Tabs.Panel>
        </Tabs>
      </DocsInteractiveDemoBox>

      <DocsStepList steps={tournamentSteps} />

      <Stack gap="sm">
        <Title order={2} size="h3" className="brand-logo gts-docs-subheading">
          {t('organizedPlay.campaignsHeading')}
        </Title>
        <DocsInteractiveDemoBox
          badge={t('organizedPlay.demoCampaignBadge')}
          title={t('organizedPlay.demoCampaignTitle')}
          caption={t('organizedPlay.demoCampaignCaption')}
        >
          <Stack gap="md">
            {campaignFeedback && (
              <Alert
                className="gts-alert"
                data-tone="success"
                icon={<IconCheck size={16} />}
                withCloseButton
                onClose={() => setCampaignFeedback(null)}
              >
                {campaignFeedback}
              </Alert>
            )}
            <Stack gap="md">
              {sampleCampaigns.map((camp) => {
                const isJoined = joinedCampaignIds.includes(camp.id);
                return (
                  <CampaignCard
                    key={camp.id}
                    campaign={{
                      ...camp,
                      participants_count: camp.participants_count + (isJoined ? 1 : 0),
                    }}
                    locale={locale}
                    isAuthenticated
                    isParticipant={isJoined}
                    distanceKm={camp.is_virtual ? null : 4.2}
                    expandable
                    defaultExpanded
                    onJoinClick={handleToggleCampaign}
                    onLeaveClick={handleToggleCampaign}
                    labels={campaignLabels}
                  />
                );
              })}
            </Stack>
          </Stack>
        </DocsInteractiveDemoBox>
      </Stack>

      <DocsCallout
        tone="info"
        title={t('organizedPlay.campaignCalloutTitle')}
        body={t('organizedPlay.campaignCalloutBody')}
      />

      <DocsPrevNextNav
        prev={{
          href: `${base}/pickup-games`,
          eyebrow: t('shell.prevLabel'),
          label: t('nav.pickupGames.label'),
        }}
        next={{
          href: `${base}/deckbuilders`,
          eyebrow: t('shell.nextLabel'),
          label: t('nav.deckbuilders.label'),
        }}
      />
    </DocsShell>
  );
}
