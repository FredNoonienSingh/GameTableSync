'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Center, Loader, Paper, Text } from '@mantine/core';
import {
  LeagueManager,
  type CreateLeagueInput,
  type LeagueDto,
} from '@gts/ui';
import {
  getClubAuthHeaders,
  useClubManagement,
} from '../../../../context/ClubManagementContext';

const DEFAULT_LEAGUE_SYSTEMS = [
  'Warhammer 40k',
  'Age of Sigmar',
  'Horus Heresy (30k)',
  'Old World',
  'Kill Team',
  'Necromunda',
  'Magic: The Gathering',
  'Pokémon TCG',
  'Yu-Gi-Oh!',
  'Disney Lorcana',
  'One Piece Card Game',
  'Star Wars: Unlimited',
  'Flesh and Blood',
];

export default function ClubLeaguesPage() {
  const locale = useLocale();
  const t = useTranslations('Leagues');
  const { selectedClubId, clubDetail } = useClubManagement();

  const [leagues, setLeagues] = useState<LeagueDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    tone: 'success' | 'danger' | 'info';
    text: string;
  } | null>(null);

  const loadLeagues = useCallback(async () => {
    if (!selectedClubId) {
      setLeagues([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/clubs/${selectedClubId}/leagues`, {
        headers: getClubAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setLeagues(Array.isArray(data) ? data : []);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedClubId]);

  useEffect(() => {
    loadLeagues();
  }, [loadLeagues]);

  const handleCreate = async (input: CreateLeagueInput): Promise<boolean> => {
    if (!selectedClubId) return false;
    setNotice(null);
    const res = await fetch(`/api/clubs/${selectedClubId}/leagues`, {
      method: 'POST',
      headers: getClubAuthHeaders(),
      body: JSON.stringify(input),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setNotice({ tone: 'danger', text: data.msg || t('errors.create') });
      return false;
    }
    setNotice({ tone: 'success', text: data.msg || t('notices.created') });
    await loadLeagues();
    return true;
  };

  const handleRecalculate = async (leagueId: string) => {
    setBusyId(leagueId);
    setNotice(null);
    try {
      const res = await fetch(`/api/leagues/${leagueId}/recalculate`, {
        method: 'POST',
        headers: getClubAuthHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      setNotice({
        tone: res.ok ? 'info' : 'danger',
        text: data.msg || (res.ok ? t('notices.recalculated') : t('errors.action')),
      });
      if (res.ok) await loadLeagues();
    } finally {
      setBusyId(null);
    }
  };

  const handleFinalize = async (leagueId: string) => {
    setBusyId(leagueId);
    setNotice(null);
    try {
      const res = await fetch(`/api/leagues/${leagueId}/finalize`, {
        method: 'POST',
        headers: getClubAuthHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      setNotice({
        tone: res.ok ? 'success' : 'danger',
        text: data.msg || (res.ok ? t('notices.finalized') : t('errors.action')),
      });
      if (res.ok) await loadLeagues();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (leagueId: string) => {
    setBusyId(leagueId);
    setNotice(null);
    try {
      const res = await fetch(`/api/leagues/${leagueId}`, {
        method: 'DELETE',
        headers: getClubAuthHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      setNotice({
        tone: res.ok ? 'info' : 'danger',
        text: data.msg || (res.ok ? t('notices.deleted') : t('errors.action')),
      });
      if (res.ok) await loadLeagues();
    } finally {
      setBusyId(null);
    }
  };

  if (!selectedClubId) {
    return (
      <Paper p="xl" radius="md" className="gts-panel-card">
        <Text size="sm" className="gts-text-muted">
          {t('selectClubFirst')}
        </Text>
      </Paper>
    );
  }

  if (loading && leagues.length === 0) {
    return (
      <Center py="xl">
        <Loader size="md" />
      </Center>
    );
  }

  const systemOptions = Array.from(
    new Set([
      ...(clubDetail?.game_systems || []),
      ...DEFAULT_LEAGUE_SYSTEMS,
    ])
  );

  return (
    <LeagueManager
      locale={locale}
      leagues={leagues}
      systemOptions={systemOptions}
      busyId={busyId}
      statusNotice={notice}
      onDismissNotice={() => setNotice(null)}
      onRefresh={loadLeagues}
      onCreate={handleCreate}
      onRecalculate={handleRecalculate}
      onFinalize={handleFinalize}
      onDelete={handleDelete}
      labels={{
        headerTitle: t('manager.headerTitle'),
        headerSubtitle: t('manager.headerSubtitle'),
        createBtn: t('manager.createBtn'),
        refreshTooltip: t('manager.refreshTooltip'),
        emptyList: t('manager.emptyList'),
        modalTitle: t('manager.modalTitle'),
        nameLabel: t('manager.nameLabel'),
        namePlaceholder: t('manager.namePlaceholder'),
        systemLabel: t('manager.systemLabel'),
        seasonMonthsLabel: t('manager.seasonMonthsLabel'),
        minGamesLabel: t('manager.minGamesLabel'),
        minGamesDesc: t('manager.minGamesDesc'),
        autoEnrollLabel: t('manager.autoEnrollLabel'),
        autoEnrollDesc: t('manager.autoEnrollDesc'),
        descriptionLabel: t('manager.descriptionLabel'),
        descriptionPlaceholder: t('manager.descriptionPlaceholder'),
        cancelBtn: t('manager.cancelBtn'),
        submitCreateBtn: t('manager.submitCreateBtn'),
        recalcTooltip: t('manager.recalcTooltip'),
        finalizeBtn: t('manager.finalizeBtn'),
        finalizeConfirm: String(t.raw('manager.finalizeConfirm')),
        deleteTooltip: t('manager.deleteTooltip'),
        deleteConfirm: String(t.raw('manager.deleteConfirm')),
        statusActive: t('card.statusActive'),
        statusUpcoming: t('card.statusUpcoming'),
        statusCompleted: t('card.statusCompleted'),
        allSystemsLabel: t('card.allSystemsLabel'),
        daysLeftLabel: String(t.raw('card.daysLeftLabel')),
        seasonEndedLabel: t('card.seasonEndedLabel'),
        playersUnit: t('card.playersUnit'),
        gamesUnit: t('card.gamesUnit'),
        winnerBannerPrefix: t('card.winnerBannerPrefix'),
        scoringHint: String(t.raw('card.scoringHint')),
        joinBtn: t('card.joinBtn'),
        leaveBtn: t('card.leaveBtn'),
        loginToJoinBtn: t('card.loginToJoinBtn'),
        emptyStandings: t('card.emptyStandings'),
        colRank: t('card.colRank'),
        colPlayer: t('card.colPlayer'),
        colGames: t('card.colGames'),
        colRecord: t('card.colRecord'),
        colWinRate: t('card.colWinRate'),
        colScore: t('card.colScore'),
        colElo: t('card.colElo'),
      }}
    />
  );
}
