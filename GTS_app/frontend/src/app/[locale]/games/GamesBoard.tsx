'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import {
  Alert,
  Badge,
  Button,
  Center,
  Group,
  Loader,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconBook2,
  IconCheck,
  IconLogin,
  IconPlus,
} from '@tabler/icons-react';
import { GameCard, GameFilterBar, type GameFilterValues, type UIGame } from '@gts/ui';
import { useAuth } from '../../../context/AuthContext';
import { inferGameCategory } from '../../../lib/gameCategory';
import { getDocsPageUrl } from '../../../lib/legalUrl';
import {
  CreateChallengeModal,
  type CreateChallengePayload,
} from './CreateChallengeModal';
import { JoinChallengeModal } from './JoinChallengeModal';
import {
  authHeaders,
  EMPTY_FILTERS,
  haversineKm,
  HEADER_KEYS,
  type ApiGame,
  type ArmyListOption,
  type ClubDirectoryItem,
  type GamesBoardProps,
  type GameSystemConfigDto,
} from './types';

export function GamesBoard({ scope = 'open', category }: GamesBoardProps) {
  const t = useTranslations('Games');
  const locale = useLocale();
  const { token, user, openLogin } = useAuth();

  const [games, setGames] = useState<ApiGame[]>([]);
  const [systemConfigs, setSystemConfigs] = useState<GameSystemConfigDto[]>([]);
  const [clubs, setClubs] = useState<ClubDirectoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<GameFilterValues>(EMPTY_FILTERS);
  const [viewMode, setViewMode] = useState<'list' | 'cards'>('cards');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'loading' | 'ready' | 'denied'>('idle');
  const [banner, setBanner] = useState<{
    tone: 'success' | 'danger';
    title?: string;
    msg: string;
    showMyGamesLink?: boolean;
  } | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [joinTarget, setJoinTarget] = useState<ApiGame | null>(null);
  const [joinTeam, setJoinTeam] = useState<string | null>(null);
  const [joinListId, setJoinListId] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [armyLists, setArmyLists] = useState<ArmyListOption[]>([]);
  const [joining, setJoining] = useState(false);

  const requestUserLocation = useCallback(() => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setGeoStatus('denied');
      return;
    }
    setGeoStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoStatus('ready');
      },
      () => {
        setGeoStatus('denied');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  }, []);

  const loadGamesAndMeta = useCallback(async () => {
    setLoading(true);
    try {
      const [gamesRes, sysRes, clubsRes] = await Promise.all([
        fetch('/api/games', { headers: authHeaders(token) }),
        fetch('/api/games/systems'),
        fetch('/api/clubs', { headers: authHeaders(token) }),
      ]);
      if (gamesRes.ok) setGames(await gamesRes.json());
      if (sysRes.ok) setSystemConfigs(await sysRes.json());
      if (clubsRes.ok) setClubs(await clubsRes.json());
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadGamesAndMeta();
  }, [loadGamesAndMeta]);

  const userId = user?.id ? String(user.id) : null;

  const scopedGames = useMemo(() => {
    let list = games.filter((g) => (g.category || inferGameCategory(g.system)) !== 'rpg');
    if (category) {
      list = list.filter((g) => (g.category || inferGameCategory(g.system)) === category);
    }
    if (scope === 'mine') {
      list = userId
        ? list.filter(
            (g) =>
              String(g.created_by_id) === userId ||
              g.players.some((p) => String(p.user_id) === userId)
          )
        : [];
    } else {
      list = list.filter((g) => {
        const st = (g.status || '').toLowerCase();
        if (st === 'matched' || st === 'locked' || st === 'completed' || st === 'cancelled') {
          return false;
        }
        const maxPlayers = g.format_type === '2v2' ? 4 : 2;
        if ((g.players || []).length >= maxPlayers) {
          return false;
        }
        return true;
      });
    }
    return list;
  }, [games, category, scope, userId]);

  const distanceByGameId = useMemo(() => {
    const map = new Map<string, number>();
    if (!userCoords) return map;
    for (const g of scopedGames) {
      if (
        !g.is_virtual &&
        typeof g.club_latitude === 'number' &&
        typeof g.club_longitude === 'number'
      ) {
        map.set(
          g.id,
          haversineKm(userCoords.lat, userCoords.lng, g.club_latitude, g.club_longitude)
        );
      }
    }
    return map;
  }, [scopedGames, userCoords]);

  const scopedSystemConfigs = useMemo(() => {
    const active = systemConfigs.filter((c) => c.is_active !== false && c.category !== 'rpg');
    if (!category) return active;
    return active.filter((c) => c.category === category);
  }, [systemConfigs, category]);

  const systemOptions = useMemo(
    () =>
      Array.from(
        new Set([
          ...scopedSystemConfigs.map((c) => c.name).filter(Boolean),
          ...scopedGames.map((g) => g.system).filter(Boolean),
        ])
      ).sort(),
    [scopedSystemConfigs, scopedGames]
  );

  const visibleGames = useMemo(() => {
    const activeRestrictionFilters = Object.entries(filters.restrictions || {}).filter(
      ([, v]) => v !== '' && v !== undefined && v !== null
    );
    const activeCfg = filters.system
      ? scopedSystemConfigs.find((c) => c.name === filters.system) || null
      : null;

    const filtered = scopedGames.filter((g) => {
      if (filters.system && g.system !== filters.system) return false;
      if (filters.venue === 'club' && g.is_virtual) return false;
      if (filters.venue === 'virtual' && !g.is_virtual) return false;
      if (
        filters.maxPoints !== '' &&
        g.uses_points !== false &&
        (g.points || 0) > Number(filters.maxPoints)
      ) {
        return false;
      }
      const day = g.start_time.slice(0, 10);
      if (filters.dateFrom && day < filters.dateFrom) return false;
      if (filters.dateTo && day > filters.dateTo) return false;

      if (activeRestrictionFilters.length > 0) {
        const gameRestrictions = g.restrictions || [];
        for (const [rKey, expectedVal] of activeRestrictionFilters) {
          const match = gameRestrictions.find(
            (r) => r.key === rKey || r.restriction_id === rKey
          );
          if (!match) return false;
          const rDef = activeCfg?.restrictions.find((d) => d.key === rKey);
          if (rDef?.field_type === 'number') {
            if (Number(match.value) > Number(expectedVal)) return false;
          } else if (rDef?.field_type === 'text') {
            if (!String(match.value || '').toLowerCase().includes(expectedVal.toLowerCase())) {
              return false;
            }
          } else {
            if (String(match.value).toLowerCase() !== expectedVal.toLowerCase()) return false;
          }
        }
      }

      return true;
    });

    const sortBy = filters.sortBy || 'soonest';
    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === 'newest') {
        const ta = new Date(a.created_at || a.start_time).getTime();
        const tb = new Date(b.created_at || b.start_time).getTime();
        return tb - ta;
      }
      if (sortBy === 'oldest') {
        const ta = new Date(a.created_at || a.start_time).getTime();
        const tb = new Date(b.created_at || b.start_time).getTime();
        return ta - tb;
      }
      if (sortBy === 'distance') {
        const da = distanceByGameId.has(a.id)
          ? distanceByGameId.get(a.id)!
          : a.is_virtual
            ? Number.POSITIVE_INFINITY
            : 1e9;
        const db = distanceByGameId.has(b.id)
          ? distanceByGameId.get(b.id)!
          : b.is_virtual
            ? Number.POSITIVE_INFINITY
            : 1e9;
        if (da !== db) return da - db;
        return new Date(a.start_time).getTime() - new Date(b.start_time).getTime();
      }
      if (sortBy === 'points_desc') {
        return (b.points ?? -1) - (a.points ?? -1);
      }
      if (sortBy === 'points_asc') {
        const pa = typeof a.points === 'number' ? a.points : Number.POSITIVE_INFINITY;
        const pb = typeof b.points === 'number' ? b.points : Number.POSITIVE_INFINITY;
        return pa - pb;
      }
      return new Date(a.start_time).getTime() - new Date(b.start_time).getTime();
    });

    return sorted;
  }, [scopedGames, scopedSystemConfigs, filters, distanceByGameId]);

  const conflictingGame = useMemo(() => {
    if (!joinTarget || !userId) return null;
    const targetStart = new Date(joinTarget.start_time).getTime();
    const targetEnd = joinTarget.end_time
      ? new Date(joinTarget.end_time).getTime()
      : targetStart + 3 * 3600 * 1000;
    if (Number.isNaN(targetStart) || Number.isNaN(targetEnd)) return null;

    return (
      games.find((g) => {
        if (g.id === joinTarget.id) return false;
        const isInGame =
          String(g.created_by_id) === userId ||
          (g.players || []).some((p) => String(p.user_id) === userId);
        if (!isInGame) return false;
        const gStart = new Date(g.start_time).getTime();
        const gEnd = g.end_time ? new Date(g.end_time).getTime() : gStart + 3 * 3600 * 1000;
        if (Number.isNaN(gStart) || Number.isNaN(gEnd)) return false;
        return gStart < targetEnd && gEnd > targetStart;
      }) || null
    );
  }, [joinTarget, userId, games]);

  const runAction = async (
    url: string,
    method: 'POST' | 'DELETE',
    body?: object,
    options?: { suppressErrorBanner?: boolean; suppressSuccessBanner?: boolean }
  ): Promise<{ ok: boolean; msg: string }> => {
    const res = await fetch(url, {
      method,
      headers: authHeaders(token),
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    const msg = data.msg || (res.ok ? t('actionSuccess') : t('actionError'));
    if (res.ok && !options?.suppressSuccessBanner) {
      setBanner({
        tone: 'success',
        title: t('successTitle'),
        msg,
      });
    } else if (!res.ok && !options?.suppressErrorBanner) {
      setBanner({
        tone: 'danger',
        title: t('actionError'),
        msg,
      });
    }
    if (res.ok) await loadGamesAndMeta();
    return { ok: res.ok, msg };
  };

  const handleOpenCreateModal = async () => {
    if (!token) {
      openLogin();
      return;
    }
    setCreateError(null);
    setCreateOpen(true);
    const res = await fetch('/api/armylists', { headers: authHeaders(token) });
    if (res.ok) setArmyLists(await res.json());
  };

  const handleCreateChallenge = async (payload: CreateChallengePayload) => {
    if (!token) {
      openLogin();
      return false;
    }
    setCreateError(null);
    const result = await runAction('/api/games', 'POST', payload, {
      suppressErrorBanner: true,
    });
    if (!result.ok) {
      setCreateError(result.msg);
    }
    return result.ok;
  };

  const handleJoinClick = async (gameId: string) => {
    if (!token) {
      openLogin();
      return;
    }
    const game = games.find((g) => g.id === gameId);
    if (!game) return;

    setJoinError(null);
    setJoinTarget(game);
    setJoinTeam(null);
    setJoinListId(null);
    const res = await fetch('/api/armylists', { headers: authHeaders(token) });
    setArmyLists(res.ok ? await res.json() : []);
  };

  const submitJoin = async () => {
    if (!joinTarget) return;
    setJoining(true);
    setJoinError(null);
    try {
      const target = joinTarget;
      const result = await runAction(
        `/api/games/${target.id}/join`,
        'POST',
        {
          team: joinTeam,
          army_list_id: joinListId,
        },
        { suppressErrorBanner: true, suppressSuccessBanner: true }
      );
      if (result.ok) {
        const dateLocale =
          locale === 'de'
            ? 'de-DE'
            : locale === 'fr'
              ? 'fr-FR'
              : locale === 'pl'
                ? 'pl-PL'
                : 'en-GB';
        const formattedDate = new Date(target.start_time).toLocaleString(dateLocale, {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
        const venue = target.is_virtual
          ? target.club_name || t('badges.publicVirtual')
          : target.club_name || t('badges.publicStore');
        setJoinTarget(null);
        setBanner({
          tone: 'success',
          title: t('joinSuccessTitle'),
          msg: t('joinSuccessDetail', {
            system: target.system,
            date: formattedDate,
            venue,
          }),
          showMyGamesLink: scope !== 'mine',
        });
      } else {
        setJoinError(result.msg);
      }
    } finally {
      setJoining(false);
    }
  };

  const headerKey = HEADER_KEYS[category || scope];
  const needsLogin = scope === 'mine' && !token;

  return (
    <Stack gap="lg" className="gts-full-width">
      <Paper p={{ base: 'lg', md: 'xl' }} radius="md" className="gts-panel-header">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Group gap="sm">
            <Title order={2} className="brand-logo gts-army-title">
              {t(headerKey)}
            </Title>
            {!needsLogin && (
              <Badge variant="outline" className="gts-tier-badge">
                {t('count', { count: visibleGames.length })}
              </Badge>
            )}
          </Group>

          <Group gap="xs" wrap="wrap">
            <Button
              component="a"
              href={getDocsPageUrl(locale, 'pickup-games')}
              target="_blank"
              rel="noopener noreferrer"
              variant="default"
              size="sm"
              radius="md"
              leftSection={<IconBook2 size={16} />}
              className="gts-btn-ghost"
            >
              {t('docsGuide')}
            </Button>
            <Button
              variant="default"
              size="sm"
              radius="md"
              leftSection={<IconPlus size={16} />}
              className="brand-logo gts-btn-primary"
              onClick={handleOpenCreateModal}
            >
              {t('createChallenge')}
            </Button>
          </Group>
        </Group>
      </Paper>

      {banner && (
        <Alert
          className="gts-alert gts-alert-sticky"
          data-tone={banner.tone}
          title={banner.title}
          icon={
            banner.tone === 'success' ? <IconCheck size={20} /> : <IconAlertTriangle size={20} />
          }
          withCloseButton
          onClose={() => setBanner(null)}
        >
          <Group justify="space-between" align="center" wrap="wrap" gap="sm">
            <Text size="sm" className="gts-text-heading">
              {banner.msg}
            </Text>
            {banner.showMyGamesLink && (
              <Button
                component={Link}
                href={`/${locale}/games/mine`}
                size="xs"
                variant="default"
                className="brand-logo gts-btn-primary"
              >
                {t('viewMyGamesBtn')}
              </Button>
            )}
          </Group>
        </Alert>
      )}

      {needsLogin ? (
        <Paper p="xl" radius="md" className="gts-panel-card">
          <Stack align="center" gap="sm">
            <Text size="sm" className="gts-text-muted">
              {t('loginRequired')}
            </Text>
            <Button
              variant="default"
              className="gts-btn-primary"
              leftSection={<IconLogin size={16} />}
              onClick={openLogin}
            >
              {t('login')}
            </Button>
          </Stack>
        </Paper>
      ) : (
        <>
          <GameFilterBar
            values={filters}
            systemOptions={systemOptions.length > 0 ? systemOptions : undefined}
            systemConfigs={scopedSystemConfigs}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            geoStatus={geoStatus}
            onRequestGeo={requestUserLocation}
            onChange={setFilters}
            onReset={() => setFilters(EMPTY_FILTERS)}
          />

          {loading ? (
            <Center py="xl">
              <Loader size="md" />
            </Center>
          ) : visibleGames.length === 0 ? (
            <div className="gts-empty-state">{t('empty')}</div>
          ) : viewMode === 'list' ? (
            <Stack gap="xs">
              {visibleGames.map((g) => (
                <GameCard
                  key={g.id}
                  game={g as unknown as UIGame}
                  variant="row"
                  expandable
                  defaultExpanded={false}
                  distanceKm={distanceByGameId.get(g.id) ?? null}
                  currentUserId={userId}
                  isAuthenticated={Boolean(token)}
                  onJoinClick={(id) => handleJoinClick(String(id))}
                  onLeaveClick={(id) => runAction(`/api/games/${id}/leave`, 'POST', {})}
                  onDeleteClick={(id) => runAction(`/api/games/${id}`, 'DELETE')}
                />
              ))}
            </Stack>
          ) : (
            <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }} spacing="md">
              {visibleGames.map((g) => (
                <GameCard
                  key={g.id}
                  game={g as unknown as UIGame}
                  variant="card"
                  expandable={false}
                  distanceKm={distanceByGameId.get(g.id) ?? null}
                  currentUserId={userId}
                  isAuthenticated={Boolean(token)}
                  onJoinClick={(id) => handleJoinClick(String(id))}
                  onLeaveClick={(id) => runAction(`/api/games/${id}/leave`, 'POST', {})}
                  onDeleteClick={(id) => runAction(`/api/games/${id}`, 'DELETE')}
                />
              ))}
            </SimpleGrid>
          )}
        </>
      )}

      <CreateChallengeModal
        opened={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setCreateError(null);
        }}
        category={category}
        clubs={clubs}
        systemConfigs={systemConfigs}
        armyLists={armyLists}
        errorMsg={createError}
        onClearError={() => setCreateError(null)}
        onCreateChallenge={handleCreateChallenge}
      />

      <JoinChallengeModal
        joinTarget={joinTarget}
        joinTeam={joinTeam}
        joinListId={joinListId}
        armyLists={armyLists}
        joining={joining}
        errorMsg={joinError}
        conflictingGame={conflictingGame}
        onClose={() => {
          setJoinTarget(null);
          setJoinError(null);
        }}
        onTeamChange={setJoinTeam}
        onListIdChange={setJoinListId}
        onSubmit={submitJoin}
      />
    </Stack>
  );
}
