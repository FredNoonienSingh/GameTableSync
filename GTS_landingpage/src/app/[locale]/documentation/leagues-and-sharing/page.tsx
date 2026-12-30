'use client';

import React, { useState } from 'react';
import { Badge, Group, Stack, Text, Title } from '@mantine/core';
import { useLocale } from 'next-intl';
import {
  BugReportCard,
  BugReportCategory,
  BugReportSeverity,
  BugReportSource,
  BugReportType,
  DocsCallout,
  DocsInteractiveDemoBox,
  DocsPrevNextNav,
  DocsSectionHeader,
  DocsShell,
  DocsStepList,
  LeagueStandingsCard,
  LeagueStatus,
  ShareButton,
  type BugReportItem,
  type LeagueDto,
  type SubmitBugReportPayload,
} from '@gts/ui';
import { useDocsShellProps } from '../docsNav';

export default function LeaguesAndSharingDocsPage() {
  const locale = useLocale();
  const { t, base, shellProps } = useDocsShellProps(locale);

  const [enrolled, setEnrolled] = useState(false);
  const [sampleReports, setSampleReports] = useState<BugReportItem[]>([
    {
      id: 'docs-fb-1',
      report_type: BugReportType.FEATURE,
      title: 'CSV export for seasonal league standings',
      category: BugReportCategory.LEAGUES,
      severity: BugReportSeverity.LOW,
      source: BugReportSource.STORE_SETTINGS,
      ticket_number: 42,
      status: 'submitted',
      created_at: '2026-12-28T16:00:00Z',
    },
  ]);

  const sampleLeague: LeagueDto = {
    id: 'docs-league-40k',
    club_id: 'docs-club',
    club_name: 'Iron Bastion Tabletop',
    club_slug: 'iron-bastion',
    name: t('leaguesAndSharing.leagueDemoTitle'),
    system: 'Warhammer 40k',
    description: t('leaguesAndSharing.leagueSampleDesc'),
    status: LeagueStatus.ACTIVE,
    season_months: 3,
    starts_at: '2026-11-01T00:00:00Z',
    ends_at: '2027-02-01T00:00:00Z',
    min_games_for_full_weight: 5,
    auto_enroll_club_games: true,
    progress_percent: 62,
    days_remaining: 34,
    participants_count: enrolled ? 15 : 14,
    games_count: 38,
    is_enrolled: enrolled,
    standings: [
      {
        rank: 1,
        user_id: 'u1',
        display_name: 'CommanderVex',
        games_played: 9,
        wins: 8,
        draws: 0,
        losses: 1,
        win_rate: 88.9,
        points_scored: 742,
        points_conceded: 498,
        score_diff: 244,
        league_score: 85.64,
        elo: 1628,
      },
      {
        rank: 2,
        user_id: 'u2',
        display_name: 'IronHandKira',
        games_played: 8,
        wins: 6,
        draws: 1,
        losses: 1,
        win_rate: 75.0,
        points_scored: 635,
        points_conceded: 512,
        score_diff: 123,
        league_score: 73.0,
        elo: 1584,
      },
      {
        rank: 3,
        user_id: 'u3',
        display_name: 'NecronMira',
        games_played: 6,
        wins: 4,
        draws: 0,
        losses: 2,
        win_rate: 66.7,
        points_scored: 470,
        points_conceded: 410,
        score_diff: 60,
        league_score: 51.36,
        elo: 1536,
      },
      {
        rank: 4,
        user_id: 'u4',
        display_name: 'OneAndDoneDan',
        games_played: 1,
        wins: 1,
        draws: 0,
        losses: 0,
        win_rate: 100.0,
        points_scored: 88,
        points_conceded: 64,
        score_diff: 24,
        league_score: 20.17,
        elo: 1516,
      },
    ],
  };

  const handleSandboxSubmit = async (payload: SubmitBugReportPayload) => {
    const nextNum = 43 + sampleReports.length;
    const created: BugReportItem = {
      id: `docs-fb-${Date.now()}`,
      report_type: payload.report_type,
      title: payload.title,
      category: payload.category,
      severity: payload.severity,
      source: payload.source,
      ticket_number: nextNum,
      status: 'submitted',
      created_at: new Date().toISOString(),
    };
    setSampleReports((prev) => [created, ...prev].slice(0, 5));
    return { ok: true, report: created };
  };

  const steps = [
    {
      stepNumber: '01',
      title: t('leaguesAndSharing.steps.s1Title'),
      body: t('leaguesAndSharing.steps.s1Body'),
      tip: t('leaguesAndSharing.steps.s1Tip'),
    },
    {
      stepNumber: '02',
      title: t('leaguesAndSharing.steps.s2Title'),
      body: t('leaguesAndSharing.steps.s2Body'),
    },
    {
      stepNumber: '03',
      title: t('leaguesAndSharing.steps.s3Title'),
      body: t('leaguesAndSharing.steps.s3Body'),
      tip: t('leaguesAndSharing.steps.s3Tip'),
    },
    {
      stepNumber: '04',
      title: t('leaguesAndSharing.steps.s4Title'),
      body: t('leaguesAndSharing.steps.s4Body'),
    },
  ];

  return (
    <DocsShell {...shellProps} activeKey="leagues-and-sharing">
      <DocsSectionHeader
        badge={t('leaguesAndSharing.badge')}
        title={t('leaguesAndSharing.title')}
        subtitle={t('leaguesAndSharing.subtitle')}
      />

      {/* Section 1: Seasonal Leagues */}
      <Stack gap="md">
        <Stack gap={4}>
          <Text size="xs" className="gts-eyebrow">
            {t('leaguesAndSharing.secLeaguesEyebrow')}
          </Text>
          <Title order={2} className="brand-logo gts-section-heading-lg">
            {t('leaguesAndSharing.secLeaguesTitle')}
          </Title>
          <Text size="sm" className="gts-text-secondary">
            {t('leaguesAndSharing.secLeaguesBody')}
          </Text>
        </Stack>

        <DocsInteractiveDemoBox
          badge={t('leaguesAndSharing.leagueDemoBadge')}
          title={t('leaguesAndSharing.leagueDemoTitle')}
          caption={t('leaguesAndSharing.leagueDemoDesc')}
        >
          <LeagueStandingsCard
            league={sampleLeague}
            locale={locale}
            isAuthenticated={true}
            onJoin={() => setEnrolled(true)}
            onLeave={() => setEnrolled(false)}
            labels={{
              statusActive: t('leaguesAndSharing.demoWidgets.league.statusActive'),
              statusUpcoming: t('leaguesAndSharing.demoWidgets.league.statusUpcoming'),
              statusCompleted: t('leaguesAndSharing.demoWidgets.league.statusCompleted'),
              allSystemsLabel: t('leaguesAndSharing.demoWidgets.league.allSystemsLabel'),
              daysLeftLabel: String(t.raw('leaguesAndSharing.demoWidgets.league.daysLeftLabel')),
              seasonEndedLabel: t('leaguesAndSharing.demoWidgets.league.seasonEndedLabel'),
              playersUnit: t('leaguesAndSharing.demoWidgets.league.playersUnit'),
              gamesUnit: t('leaguesAndSharing.demoWidgets.league.gamesUnit'),
              winnerBannerPrefix: t('leaguesAndSharing.demoWidgets.league.winnerBannerPrefix'),
              scoringHint: String(t.raw('leaguesAndSharing.demoWidgets.league.scoringHint')),
              joinBtn: t('leaguesAndSharing.demoWidgets.league.joinBtn'),
              leaveBtn: t('leaguesAndSharing.demoWidgets.league.leaveBtn'),
              loginToJoinBtn: t('leaguesAndSharing.demoWidgets.league.loginToJoinBtn'),
              emptyStandings: t('leaguesAndSharing.demoWidgets.league.emptyStandings'),
              colRank: t('leaguesAndSharing.demoWidgets.league.colRank'),
              colPlayer: t('leaguesAndSharing.demoWidgets.league.colPlayer'),
              colGames: t('leaguesAndSharing.demoWidgets.league.colGames'),
              colRecord: t('leaguesAndSharing.demoWidgets.league.colRecord'),
              colWinRate: t('leaguesAndSharing.demoWidgets.league.colWinRate'),
              colScore: t('leaguesAndSharing.demoWidgets.league.colScore'),
              colElo: t('leaguesAndSharing.demoWidgets.league.colElo'),
            }}
          />
        </DocsInteractiveDemoBox>
      </Stack>

      {/* Section 2: Branded QR Codes & Native Share */}
      <Stack gap="md">
        <Stack gap={4}>
          <Text size="xs" className="gts-eyebrow">
            {t('leaguesAndSharing.secQrShareEyebrow')}
          </Text>
          <Title order={2} className="brand-logo gts-section-heading-lg">
            {t('leaguesAndSharing.secQrShareTitle')}
          </Title>
          <Text size="sm" className="gts-text-secondary">
            {t('leaguesAndSharing.secQrShareBody')}
          </Text>
        </Stack>

        <DocsInteractiveDemoBox
          badge={t('leaguesAndSharing.shareDemoBadge')}
          title={t('leaguesAndSharing.shareDemoTitle')}
          caption={t('leaguesAndSharing.shareDemoDesc')}
        >
          <Stack gap="md">
            <Group gap="sm" wrap="wrap">
              <ShareButton
                url="https://app.gametablesync.com/de/s/iron-bastion"
                title="Iron Bastion Tabletop — GameTableSync"
                text="Book gaming tables, join pickup games, tournaments, and seasonal leagues."
                label={t('leaguesAndSharing.shareSampleStore')}
                copiedLabel={t('leaguesAndSharing.shareCopiedLabel')}
                size="sm"
              />
              <ShareButton
                url="https://app.gametablesync.com/de/tournaments"
                title="Winter GT · Warhammer 40k"
                text="32-Player Swiss Tournament on GameTableSync"
                label={t('leaguesAndSharing.shareSampleTourney')}
                copiedLabel={t('leaguesAndSharing.shareCopiedLabel')}
                size="sm"
              />
              <ShareButton
                url="https://app.gametablesync.com/de/campaigns"
                title="Ash Wastes Dominion · Necromunda"
                text="8-Chapter Narrative Campaign on GameTableSync"
                label={t('leaguesAndSharing.shareSampleCampaign')}
                copiedLabel={t('leaguesAndSharing.shareCopiedLabel')}
                size="sm"
              />
              <ShareButton
                url="https://app.gametablesync.com/de/games"
                title="Warhammer 40k (1v1) · 2000 Pkt"
                text="Open Pickup Game Challenge on GameTableSync"
                label={t('leaguesAndSharing.shareSampleGame')}
                copiedLabel={t('leaguesAndSharing.shareCopiedLabel')}
                size="sm"
              />
            </Group>
            <Group gap="xs" wrap="wrap">
              <Badge variant="outline" size="xs" className="gts-status-badge" data-tone="accent">
                PNG 1024px (Print)
              </Badge>
              <Badge variant="outline" size="xs" className="gts-status-badge" data-tone="success">
                SVG Vector + GTS Logo
              </Badge>
              <Badge variant="outline" size="xs" className="gts-status-badge" data-tone="muted">
                OpenGraph 1200×630
              </Badge>
            </Group>
            <Text size="xs" className="gts-text-muted">
              {t('leaguesAndSharing.qrPrintTip')}
            </Text>
          </Stack>
        </DocsInteractiveDemoBox>
      </Stack>

      {/* Section 3: Step-by-Step Setup for On-Request, Mobile UX, 2FA, Feedback */}
      <Stack gap="md">
        <Stack gap={4}>
          <Text size="xs" className="gts-eyebrow">
            {t('leaguesAndSharing.secStepsEyebrow')}
          </Text>
          <Title order={2} className="brand-logo gts-section-heading-lg">
            {t('leaguesAndSharing.secStepsTitle')}
          </Title>
        </Stack>

        <DocsStepList steps={steps} />
      </Stack>

      {/* Section 4: Interactive In-App Bug Report & Feature Request Demo */}
      <Stack gap="md">
        <Stack gap={4}>
          <Text size="xs" className="gts-eyebrow">
            {t('leaguesAndSharing.secFeedbackEyebrow')}
          </Text>
          <Title order={2} className="brand-logo gts-section-heading-lg">
            {t('leaguesAndSharing.secFeedbackTitle')}
          </Title>
        </Stack>

        <DocsInteractiveDemoBox
          badge={t('leaguesAndSharing.feedbackDemoBadge')}
          title={t('leaguesAndSharing.secFeedbackTitle')}
          caption={t('leaguesAndSharing.secFeedbackDesc')}
        >
          <BugReportCard
            source={BugReportSource.STORE_SETTINGS}
            locale={locale}
            clubName="Iron Bastion Tabletop"
            recentReports={sampleReports}
            onSubmit={handleSandboxSubmit}
            labels={{
              badge: t('leaguesAndSharing.demoWidgets.feedback.badge'),
              title: t('leaguesAndSharing.demoWidgets.feedback.title'),
              description: t('leaguesAndSharing.demoWidgets.feedback.description'),
              typeBugTab: t('leaguesAndSharing.demoWidgets.feedback.typeBugTab'),
              typeFeatureTab: t('leaguesAndSharing.demoWidgets.feedback.typeFeatureTab'),
              typeBugBadge: t('leaguesAndSharing.demoWidgets.feedback.typeBugBadge'),
              typeFeatureBadge: t('leaguesAndSharing.demoWidgets.feedback.typeFeatureBadge'),
              titleLabel: t('leaguesAndSharing.demoWidgets.feedback.titleLabel'),
              titlePlaceholder: t('leaguesAndSharing.demoWidgets.feedback.titlePlaceholder'),
              featureTitleLabel: t('leaguesAndSharing.demoWidgets.feedback.featureTitleLabel'),
              featureTitlePlaceholder: t('leaguesAndSharing.demoWidgets.feedback.featureTitlePlaceholder'),
              categoryLabel: t('leaguesAndSharing.demoWidgets.feedback.categoryLabel'),
              severityLabel: t('leaguesAndSharing.demoWidgets.feedback.severityLabel'),
              descriptionLabel: t('leaguesAndSharing.demoWidgets.feedback.descriptionLabel'),
              descriptionPlaceholder: t('leaguesAndSharing.demoWidgets.feedback.descriptionPlaceholder'),
              featureDescriptionLabel: t('leaguesAndSharing.demoWidgets.feedback.featureDescriptionLabel'),
              featureDescriptionPlaceholder: t('leaguesAndSharing.demoWidgets.feedback.featureDescriptionPlaceholder'),
              stepsLabel: t('leaguesAndSharing.demoWidgets.feedback.stepsLabel'),
              stepsPlaceholder: t('leaguesAndSharing.demoWidgets.feedback.stepsPlaceholder'),
              featureBenefitLabel: t('leaguesAndSharing.demoWidgets.feedback.featureBenefitLabel'),
              featureBenefitPlaceholder: t('leaguesAndSharing.demoWidgets.feedback.featureBenefitPlaceholder'),
              diagnosticsHint: t('leaguesAndSharing.demoWidgets.feedback.diagnosticsHint'),
              submitBugBtn: t('leaguesAndSharing.demoWidgets.feedback.submitBugBtn'),
              submitFeatureBtn: t('leaguesAndSharing.demoWidgets.feedback.submitFeatureBtn'),
              successTicketCreated: String(
                t.raw('leaguesAndSharing.demoWidgets.feedback.successTicketCreated')
              ),
              successSavedOnly: t('leaguesAndSharing.demoWidgets.feedback.successSavedOnly'),
              errorFallback: t('leaguesAndSharing.demoWidgets.feedback.errorFallback'),
              validationShortTitle: t('leaguesAndSharing.demoWidgets.feedback.validationShortTitle'),
              validationShortDesc: t('leaguesAndSharing.demoWidgets.feedback.validationShortDesc'),
              recentReportsTitle: t('leaguesAndSharing.demoWidgets.feedback.recentReportsTitle'),
              submittedBadge: t('leaguesAndSharing.demoWidgets.feedback.submittedBadge'),
              categories: {
                [BugReportCategory.UI]: t('leaguesAndSharing.demoWidgets.feedback.categories.ui'),
                [BugReportCategory.BOOKING]: t('leaguesAndSharing.demoWidgets.feedback.categories.booking'),
                [BugReportCategory.TOURNAMENTS]: t('leaguesAndSharing.demoWidgets.feedback.categories.tournaments'),
                [BugReportCategory.CAMPAIGNS]: t('leaguesAndSharing.demoWidgets.feedback.categories.campaigns'),
                [BugReportCategory.LEAGUES]: t('leaguesAndSharing.demoWidgets.feedback.categories.leagues'),
                [BugReportCategory.DISCORD]: t('leaguesAndSharing.demoWidgets.feedback.categories.discord'),
                [BugReportCategory.MOBILE]: t('leaguesAndSharing.demoWidgets.feedback.categories.mobile'),
                [BugReportCategory.ACCOUNT]: t('leaguesAndSharing.demoWidgets.feedback.categories.account'),
                [BugReportCategory.STORE]: t('leaguesAndSharing.demoWidgets.feedback.categories.store'),
                [BugReportCategory.OTHER]: t('leaguesAndSharing.demoWidgets.feedback.categories.other'),
              },
              severities: {
                [BugReportSeverity.LOW]: t('leaguesAndSharing.demoWidgets.feedback.severities.low'),
                [BugReportSeverity.MEDIUM]: t('leaguesAndSharing.demoWidgets.feedback.severities.medium'),
                [BugReportSeverity.HIGH]: t('leaguesAndSharing.demoWidgets.feedback.severities.high'),
                [BugReportSeverity.CRITICAL]: t('leaguesAndSharing.demoWidgets.feedback.severities.critical'),
              },
            }}
          />
        </DocsInteractiveDemoBox>
      </Stack>

      <DocsCallout
        tone="tip"
        title={t('leaguesAndSharing.calloutTitle')}
        body={t('leaguesAndSharing.calloutBody')}
      />

      <DocsPrevNextNav
        prev={{
          href: `${base}/discord-bot`,
          eyebrow: t('shell.prevLabel'),
          label: t('nav.discordBot.label'),
        }}
        next={{
          href: `${base}/features`,
          eyebrow: t('shell.nextLabel'),
          label: t('nav.features.label'),
        }}
      />
    </DocsShell>
  );
}
