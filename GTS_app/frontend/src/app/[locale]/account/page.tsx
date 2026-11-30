'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  AccountOverviewView,
  type AccountOverviewData,
} from '@gts/ui';
import { useAuth } from '../../../context/AuthContext';

const BADGE_CODES = [
  'first_blood',
  'veteran_commander',
  'elo_climber',
  'multi_system',
  'tournament_contender',
  'arbiter_of_law',
  'loremaster_dm',
  'armory_architect',
] as const;

export default function AccountOverviewPage() {
  const locale = useLocale();
  const t = useTranslations('Account.overview');
  const { token, logout, openLogin } = useAuth();

  const [data, setData] = useState<AccountOverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    const activeToken =
      token ||
      (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
    if (!activeToken) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/account/overview', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.status === 401 || res.status === 422) {
        logout();
        openLogin();
        return;
      }
      if (res.ok) {
        const payload = await res.json();
        setData({
          elo_series: Array.isArray(payload.elo_series) ? payload.elo_series : [],
          pending_score_submissions: Array.isArray(payload.pending_score_submissions)
            ? payload.pending_score_submissions
            : [],
          table_reservations: Array.isArray(payload.table_reservations)
            ? payload.table_reservations
            : [],
          duties: {
            judge_tournaments: Array.isArray(payload.duties?.judge_tournaments)
              ? payload.duties.judge_tournaments
              : [],
            judge_action_matches: Array.isArray(payload.duties?.judge_action_matches)
              ? payload.duties.judge_action_matches
              : [],
            dm_campaigns: Array.isArray(payload.duties?.dm_campaigns)
              ? payload.duties.dm_campaigns
              : [],
          },
          badges: Array.isArray(payload.badges) ? payload.badges : [],
        });
      }
    } finally {
      setLoading(false);
    }
  }, [token, logout, openLogin]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const badgeCatalog = Object.fromEntries(
    BADGE_CODES.map((code) => [
      code,
      {
        title: t(`badges.${code}.title`),
        description: t(`badges.${code}.description`),
      },
    ])
  );

  return (
    <AccountOverviewView
      locale={locale}
      data={data}
      loading={loading}
      labels={{
        eyebrow: t('badge'),
        title: t('title'),
        subtitle: t('subtitle'),
        reminderTitle: t('reminderTitle'),
        reminderSubtitle: t('reminderSubtitle'),
        reminderPickupBadge: t('reminderPickupBadge'),
        reminderTournamentBadge: t('reminderTournamentBadge'),
        reminderVsLabel: t('reminderVsLabel'),
        reminderSubmitPickupCta: t('reminderSubmitPickupCta'),
        reminderSubmitTournamentCta: t('reminderSubmitTournamentCta'),
        eloSectionTitle: t('eloSectionTitle'),
        eloSectionSubtitle: t('eloSectionSubtitle'),
        eloEmpty: t('eloEmpty'),
        eloFindGamesCta: t('eloFindGamesCta'),
        eloCurrentLabel: t('eloCurrentLabel'),
        eloPeakLabel: t('eloPeakLabel'),
        eloRankLabel: t('eloRankLabel'),
        eloRecordLabel: t('eloRecordLabel'),
        eloWinsShort: t('eloWinsShort'),
        eloLossesShort: t('eloLossesShort'),
        eloDrawsShort: t('eloDrawsShort'),
        eloMatchesUnit: t('eloMatchesUnit'),
        eloHistoryHeading: t('eloHistoryHeading'),
        eloColMatch: t('eloColMatch'),
        eloColOpponent: t('eloColOpponent'),
        eloColResult: t('eloColResult'),
        eloColDelta: t('eloColDelta'),
        eloColRating: t('eloColRating'),
        eloResultWin: t('eloResultWin'),
        eloResultLoss: t('eloResultLoss'),
        eloResultDraw: t('eloResultDraw'),
        eloResultSeed: t('eloResultSeed'),
        dutiesSectionTitle: t('dutiesSectionTitle'),
        dutiesJudgeHeading: t('dutiesJudgeHeading'),
        dutiesJudgeMatchesHeading: t('dutiesJudgeMatchesHeading'),
        dutiesOpenMatchesBadge: t('dutiesOpenMatchesBadge'),
        dutiesDisputedBadge: t('dutiesDisputedBadge'),
        dutiesOpenTournamentCta: t('dutiesOpenTournamentCta'),
        dutiesDmHeading: t('dutiesDmHeading'),
        dutiesChapterLabel: t('dutiesChapterLabel'),
        dutiesNextSessionLabel: t('dutiesNextSessionLabel'),
        dutiesOpenCampaignCta: t('dutiesOpenCampaignCta'),
        badgesSectionTitle: t('badgesSectionTitle'),
        badgesSectionSubtitle: t('badgesSectionSubtitle'),
        badgeUnlockedLabel: t('badgeUnlockedLabel'),
        badgeLockedLabel: t('badgeLockedLabel'),
        badgeCatalog,
        reservationsSectionTitle: t('reservationsSectionTitle'),
        reservationsSectionSubtitle: t('reservationsSectionSubtitle'),
        reservationsEmpty: t('reservationsEmpty'),
        reservationsExploreLocationsCta: t('reservationsExploreLocationsCta'),
        reservationStatusApproved: t('reservationStatusApproved'),
        reservationStatusPending: t('reservationStatusPending'),
        reservationStatusRejected: t('reservationStatusRejected'),
        reservationOpenStoreCta: t('reservationOpenStoreCta'),
      }}
    />
  );
}
