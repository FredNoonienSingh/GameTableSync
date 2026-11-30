'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Alert, Center, Loader, Stack } from '@mantine/core';
import { IconAlertTriangle, IconCheck } from '@tabler/icons-react';
import { TournamentDetailView, type UITournament } from '@gts/ui';
import { useAuth } from '../../../../context/AuthContext';

function authHeaders(token: string | null): HeadersInit {
  return token
    ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    : { 'Content-Type': 'application/json' };
}

export default function TournamentDetailPage() {
  const params = useParams();
  const tournamentId = String(params?.id || '');
  const locale = useLocale();
  const t = useTranslations('Tournaments');
  const { token, user, openLogin } = useAuth();

  const [tournament, setTournament] = useState<UITournament | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ tone: 'success' | 'danger'; msg: string } | null>(null);

  const loadTournament = useCallback(async () => {
    if (!tournamentId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/tournaments/${tournamentId}`, {
        headers: authHeaders(token),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.msg || t('detail.notFound'));
        setTournament(null);
        return;
      }
      setTournament(await res.json());
    } catch {
      setErrorMsg(t('detail.loadError'));
    } finally {
      setLoading(false);
    }
  }, [tournamentId, token, t]);

  useEffect(() => {
    loadTournament();
  }, [loadTournament]);

  const isRegistered = Boolean(
    user?.id &&
      (tournament?.participants || []).some((p) => String(p.user_id) === String(user.id))
  );

  const handleToggleRegistration = async (id: string | number, register: boolean) => {
    if (!token) {
      openLogin();
      return;
    }
    const res = await fetch(`/api/tournaments/${id}/register`, {
      method: register ? 'POST' : 'DELETE',
      headers: authHeaders(token),
      body: register ? JSON.stringify({}) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    setBanner({
      tone: res.ok ? 'success' : 'danger',
      msg: data.msg || (res.ok ? t('detail.actionSuccess') : t('detail.actionError')),
    });
    if (res.ok) {
      await loadTournament();
    }
  };

  if (loading) {
    return (
      <Center py="xl">
        <Loader size="md" />
      </Center>
    );
  }

  if (errorMsg || !tournament) {
    return (
      <Alert className="gts-alert" data-tone="danger" icon={<IconAlertTriangle size={18} />}>
        {errorMsg || t('detail.notFound')}
      </Alert>
    );
  }

  return (
    <Stack gap="md">
      {banner && (
        <Alert
          className="gts-alert"
          data-tone={banner.tone}
          icon={banner.tone === 'success' ? <IconCheck size={18} /> : <IconAlertTriangle size={18} />}
          withCloseButton
          onClose={() => setBanner(null)}
        >
          {banner.msg}
        </Alert>
      )}

      <TournamentDetailView
        tournament={tournament}
        locale={locale}
        isAuthenticated={Boolean(token)}
        isRegistered={isRegistered}
        onRegisterClick={(id) => handleToggleRegistration(id, true)}
        onUnregisterClick={(id) => handleToggleRegistration(id, false)}
        labels={{
          backToTournaments: t('detail.backToTournaments'),
          statusRegistration: t('detail.statusRegistration'),
          statusInProgress: t('detail.statusInProgress'),
          statusCompleted: t('detail.statusCompleted'),
          koBracketBadge: t('detail.koBracketBadge'),
          swissSystemBadge: t('detail.swissSystemBadge'),
          venueOnline: t('detail.venueOnline'),
          venueInPerson: t('detail.venueInPerson'),
          roundDurationLabel: t('detail.roundDurationLabel'),
          daysUnit: t('detail.daysUnit'),
          hoursUnit: t('detail.hoursUnit'),
          asyncLabel: t('detail.asyncLabel'),
          liveLabel: t('detail.liveLabel'),
          registerCta: t('detail.registerCta'),
          unregisterCta: t('detail.unregisterCta'),
          fullCta: t('detail.fullCta'),
          bracketSectionTitle: t('detail.bracketSectionTitle'),
          swissSectionTitle: t('detail.swissSectionTitle'),
          standingsTitle: t('detail.standingsTitle'),
          playersSidebarTitle: t('detail.playersSidebarTitle'),
          eloBadgeSuffix: t('detail.eloBadgeSuffix'),
          noPlayersYet: t('detail.noPlayersYet'),
          roundPrefix: t('detail.roundPrefix'),
          roundSemifinals: t('detail.roundSemifinals'),
          roundFinals: t('detail.roundFinals'),
          swissPendingSuffix: t('detail.swissPendingSuffix'),
          tbdLabel: t('detail.tbdLabel'),
          byeLabel: t('detail.byeLabel'),
        }}
      />
    </Stack>
  );
}
