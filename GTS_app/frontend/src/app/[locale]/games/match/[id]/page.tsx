'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Alert, Button, Center, Group, Loader, Stack } from '@mantine/core';
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconBuildingStore,
  IconCheck,
  IconLogin,
} from '@tabler/icons-react';
import { GameCard, ShareButton, type UIGame } from '@gts/ui';
import { useAuth } from '../../../../../context/AuthContext';
import { authHeaders, getAuthJsonHeaders } from '../../../../../lib/apiClient';
import { JoinChallengeModal } from '../../JoinChallengeModal';
import type { ApiGame, ArmyListOption } from '../../types';

export default function SharedGameDetailPage() {
  const params = useParams();
  const gameId = String(params?.id || '');
  const locale = useLocale();
  const tShare = useTranslations('Share');
  const { token, user, openLogin } = useAuth();

  const [game, setGame] = useState<ApiGame | null>(null);
  const [armyLists, setArmyLists] = useState<ArmyListOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ tone: 'success' | 'danger'; msg: string } | null>(null);

  const [joinTarget, setJoinTarget] = useState<ApiGame | null>(null);
  const [joinTeam, setJoinTeam] = useState<string | null>('Team 2');
  const [joinListId, setJoinListId] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const loadGame = useCallback(async () => {
    if (!gameId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/games/${encodeURIComponent(gameId)}`, {
        headers: authHeaders(token),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.msg || tShare('gameNotFound'));
        setGame(null);
        return;
      }
      setGame(await res.json());
    } catch {
      setErrorMsg(tShare('gameLoadError'));
    } finally {
      setLoading(false);
    }
  }, [gameId, token, tShare]);

  useEffect(() => {
    loadGame();
  }, [loadGame]);

  useEffect(() => {
    if (!token) return;
    fetch('/api/armylists', { headers: authHeaders(token) })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setArmyLists(data);
      })
      .catch(() => {});
  }, [token]);

  const handleSubmitJoin = async () => {
    if (!joinTarget || !token) return;
    setJoining(true);
    setJoinError(null);
    try {
      const res = await fetch(`/api/games/${joinTarget.id}/join`, {
        method: 'POST',
        headers: getAuthJsonHeaders(),
        body: JSON.stringify({
          team: joinTarget.format_type === '2v2' ? joinTeam : undefined,
          army_list_id: joinListId || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setJoinError(data.msg || tShare('actionError'));
        return;
      }
      setJoinTarget(null);
      setBanner({ tone: 'success', msg: data.msg || tShare('actionSuccess') });
      await loadGame();
    } catch {
      setJoinError(tShare('actionError'));
    } finally {
      setJoining(false);
    }
  };

  const handleLeave = async (id: string | number) => {
    if (!token) {
      openLogin();
      return;
    }
    const res = await fetch(`/api/games/${id}/leave`, {
      method: 'POST',
      headers: getAuthJsonHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    setBanner({
      tone: res.ok ? 'success' : 'danger',
      msg: data.msg || (res.ok ? tShare('actionSuccess') : tShare('actionError')),
    });
    if (res.ok) await loadGame();
  };

  const handleDelete = async (id: string | number) => {
    if (!token) {
      openLogin();
      return;
    }
    const res = await fetch(`/api/games/${id}`, {
      method: 'DELETE',
      headers: getAuthJsonHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    setBanner({
      tone: res.ok ? 'success' : 'danger',
      msg: data.msg || (res.ok ? tShare('actionSuccess') : tShare('actionError')),
    });
    if (res.ok) setGame(null);
  };

  if (loading) {
    return (
      <Center py="xl">
        <Loader size="md" />
      </Center>
    );
  }

  if (errorMsg || !game) {
    return (
      <Stack gap="md">
        <Group>
          <Button
            component={Link}
            href={`/${locale}/games`}
            size="xs"
            variant="default"
            className="gts-btn-ghost"
            leftSection={<IconArrowLeft size={14} />}
          >
            {tShare('backToGames')}
          </Button>
        </Group>
        <Alert className="gts-alert" data-tone="danger" icon={<IconAlertTriangle size={18} />}>
          {errorMsg || tShare('gameNotFound')}
        </Alert>
      </Stack>
    );
  }

  const shareTitle = `${game.system}${game.format_type ? ` (${game.format_type})` : ''}${game.points ? ` · ${game.points} Pkt` : ''}`;
  const shareText = `${shareTitle}${game.club_name ? ` @ ${game.club_name}` : ''}`;

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center" wrap="wrap" gap="sm">
        <Button
          component={Link}
          href={`/${locale}/games`}
          size="xs"
          variant="default"
          className="gts-btn-ghost"
          leftSection={<IconArrowLeft size={14} />}
        >
          {tShare('backToGames')}
        </Button>

        <Group gap="xs" wrap="wrap">
          {game.club_slug && game.club_name && (
            <Button
              component={Link}
              href={`/${locale}/s/${game.club_slug}`}
              size="xs"
              variant="default"
              className="gts-feed-store-pill"
              leftSection={<IconBuildingStore size={14} />}
            >
              {game.club_name}
            </Button>
          )}
          <ShareButton
            url={`/${locale}/games/match/${game.id}`}
            title={shareTitle}
            text={shareText}
            label={tShare('shareBtn')}
            copiedLabel={tShare('copiedLabel')}
            mode="button"
            size="xs"
          />
        </Group>
      </Group>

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

      <GameCard
        game={game as unknown as UIGame}
        currentUserId={user?.id ?? null}
        isAuthenticated={Boolean(token)}
        variant="card"
        expandable={false}
        defaultExpanded={true}
        onJoinClick={() => {
          if (!token) {
            openLogin();
            return;
          }
          setJoinError(null);
          setJoinTarget(game);
        }}
        onLeaveClick={handleLeave}
        onDeleteClick={handleDelete}
      />

      {!token && (
        <Group justify="center">
          <Button
            variant="default"
            className="gts-btn-primary brand-logo"
            leftSection={<IconLogin size={16} />}
            onClick={openLogin}
          >
            {tShare('loginToJoinGame')}
          </Button>
        </Group>
      )}

      <JoinChallengeModal
        joinTarget={joinTarget}
        joinTeam={joinTeam}
        joinListId={joinListId}
        armyLists={armyLists}
        joining={joining}
        errorMsg={joinError}
        onClose={() => setJoinTarget(null)}
        onTeamChange={setJoinTeam}
        onListIdChange={setJoinListId}
        onSubmit={handleSubmitJoin}
      />
    </Stack>
  );
}
