'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  Alert,
  Badge,
  Button,
  Center,
  Group,
  Loader,
  Paper,
  Stack,
  Tabs,
  Text,
  Title,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconBook2,
  IconCards,
  IconCheck,
  IconLogin,
  IconSwords,
} from '@tabler/icons-react';
import {
  GameFilterBar,
  TournamentCard,
  type GameFilterSystemConfig,
  type GameFilterValues,
  type UITournament,
} from '@gts/ui';
import { GAME_SYSTEM_SUGGESTIONS } from '../../../components/club/ClubOfferingFields';
import { useAuth } from '../../../context/AuthContext';

export type TournamentsScope = 'upcoming' | 'live' | 'archive' | 'mine';

const STATUS_BY_SCOPE: Record<Exclude<TournamentsScope, 'mine'>, string> = {
  upcoming: 'Registration',
  live: 'In Progress',
  archive: 'Completed',
};

const HEADER_KEYS: Record<TournamentsScope, string> = {
  upcoming: 'headerUpcoming',
  live: 'headerLive',
  archive: 'headerArchive',
  mine: 'headerMine',
};

type ApiTournament = UITournament & {
  participants?: Array<{ user_id: string | number }>;
};

const EMPTY_FILTERS: GameFilterValues = {
  system: null,
  venue: 'all',
  pairingSystem: 'all',
  maxPoints: '',
  dateFrom: '',
  dateTo: '',
  sortBy: 'soonest',
  restrictions: {},
};

import { haversineKm } from '../../../lib/geo';
import { authHeaders } from '../../../lib/apiClient';
import { getDocsPageUrl } from '../../../lib/legalUrl';

export function TournamentsBoard({ scope }: { scope: TournamentsScope }) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('Tournaments');
  const { token, user, openLogin } = useAuth();

  const [tournaments, setTournaments] = useState<ApiTournament[]>([]);
  const [systemConfigs, setSystemConfigs] = useState<GameFilterSystemConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<'tabletop' | 'tcg'>('tabletop');
  const [filters, setFilters] = useState<GameFilterValues>(EMPTY_FILTERS);
  const [viewMode, setViewMode] = useState<'list' | 'cards'>('cards');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'loading' | 'ready' | 'denied'>('idle');
  const [banner, setBanner] = useState<{ tone: 'success' | 'danger'; msg: string } | null>(null);

  const requestUserLocation = useCallback(() => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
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

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tourRes, sysRes] = await Promise.all([
        fetch('/api/tournaments', { headers: authHeaders(token) }),
        fetch('/api/games/systems').catch(() => null),
      ]);
      if (tourRes.ok) setTournaments(await tourRes.json());
      if (sysRes && sysRes.ok) {
        setSystemConfigs(await sysRes.json());
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const userId = user?.id ? String(user.id) : null;
  const isRegistered = useCallback(
    (tour: ApiTournament) =>
      Boolean(userId && (tour.participants || []).some((p) => String(p.user_id) === userId)),
    [userId]
  );

  const scoped = useMemo(() => {
    if (scope === 'mine') return tournaments.filter(isRegistered);
    return tournaments.filter((tour) => tour.status === STATUS_BY_SCOPE[scope]);
  }, [tournaments, scope, isRegistered]);

  const countByCategory = useMemo(
    () => ({
      tabletop: scoped.filter((x) => (x.category || 'tabletop') !== 'tcg').length,
      tcg: scoped.filter((x) => x.category === 'tcg').length,
    }),
    [scoped]
  );

  const categorySystemConfigs = useMemo(() => {
    const targetCat = category === 'tcg' ? 'tcg' : 'wargaming';
    return systemConfigs.filter((s) => s.category === targetCat);
  }, [systemConfigs, category]);

  const categorySystemOptions = useMemo(() => {
    const targetCat = category === 'tcg' ? 'tcg' : 'wargaming';
    const names = new Set<string>(GAME_SYSTEM_SUGGESTIONS[targetCat] || []);
    for (const s of categorySystemConfigs) names.add(s.name);
    for (const tour of scoped) {
      const isTcg = tour.category === 'tcg';
      if ((category === 'tcg' && isTcg) || (category !== 'tcg' && !isTcg)) {
        if (tour.system) names.add(tour.system);
      }
    }
    return Array.from(names).sort();
  }, [categorySystemConfigs, scoped, category]);

  const distanceByTournamentId = useMemo(() => {
    const map = new Map<string, number>();
    if (!userCoords) return map;
    for (const tour of tournaments) {
      const lat = tour.club?.latitude;
      const lng = tour.club?.longitude;
      if (!tour.is_virtual && typeof lat === 'number' && typeof lng === 'number') {
        map.set(String(tour.id), haversineKm(userCoords.lat, userCoords.lng, lat, lng));
      }
    }
    return map;
  }, [tournaments, userCoords]);

  const visible = useMemo(() => {
    const filtered = scoped.filter((x) => {
      const catMatch =
        category === 'tcg' ? x.category === 'tcg' : (x.category || 'tabletop') !== 'tcg';
      if (!catMatch) return false;
      if (filters.system && x.system !== filters.system) return false;
      if (filters.venue === 'virtual' && !x.is_virtual) return false;
      if (filters.venue === 'club' && x.is_virtual) return false;
      if (filters.pairingSystem && filters.pairingSystem !== 'all') {
        const ps = (x.pairing_system || 'swiss').toLowerCase();
        if (ps !== filters.pairingSystem) return false;
      }
      if (filters.maxPoints !== '' && Number(filters.maxPoints) > 0) {
        const ptsMatch = /(\d{3,5})/.exec(x.format_type || '');
        if (ptsMatch && Number(ptsMatch[1]) > Number(filters.maxPoints)) {
          return false;
        }
      }
      const dateOnly = (x.start_date || '').slice(0, 10);
      if (filters.dateFrom && dateOnly < filters.dateFrom) return false;
      if (filters.dateTo && dateOnly > filters.dateTo) return false;
      return true;
    });

    const sortBy = filters.sortBy || (scope === 'archive' ? 'newest' : 'soonest');
    return [...filtered].sort((a, b) => {
      if (sortBy === 'distance') {
        const da = distanceByTournamentId.get(String(a.id)) ?? Number.POSITIVE_INFINITY;
        const db = distanceByTournamentId.get(String(b.id)) ?? Number.POSITIVE_INFINITY;
        if (da !== db) return da - db;
      } else if (sortBy === 'newest') {
        const ca = new Date(a.created_at || a.start_date).getTime();
        const cb = new Date(b.created_at || b.start_date).getTime();
        if (ca !== cb) return cb - ca;
      } else if (sortBy === 'oldest') {
        const ca = new Date(a.created_at || a.start_date).getTime();
        const cb = new Date(b.created_at || b.start_date).getTime();
        if (ca !== cb) return ca - cb;
      }
      return scope === 'archive'
        ? b.start_date.localeCompare(a.start_date)
        : a.start_date.localeCompare(b.start_date);
    });
  }, [scoped, category, filters, scope, distanceByTournamentId]);

  const handleFilterChange = (next: GameFilterValues) => {
    if (next.sortBy === 'distance' && geoStatus === 'idle') {
      requestUserLocation();
    }
    setFilters(next);
  };

  const toggleRegistration = async (tournamentId: string | number, register: boolean) => {
    if (!token) {
      openLogin();
      return;
    }
    const res = await fetch(`/api/tournaments/${tournamentId}/register`, {
      method: register ? 'POST' : 'DELETE',
      headers: authHeaders(token),
      body: register ? JSON.stringify({}) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    setBanner({
      tone: res.ok ? 'success' : 'danger',
      msg: data.msg || (res.ok ? t('detail.actionSuccess') : t('detail.actionError')),
    });
    if (res.ok) await loadData();
  };

  const needsLogin = scope === 'mine' && !token;

  return (
    <Stack gap="lg" className="gts-full-width">
      <Paper p={{ base: 'lg', md: 'xl' }} radius="md" className="gts-panel-header">
        <Group justify="space-between" align="center" wrap="wrap" gap="md">
          <Group gap="sm" align="center">
            <Title order={2} className="brand-logo gts-army-title">
              {t(HEADER_KEYS[scope])}
            </Title>
            {!needsLogin && (
              <Badge variant="outline" className="gts-tier-badge">
                {t('count', { count: visible.length })}
              </Badge>
            )}
          </Group>

          <Group gap="sm" align="center" wrap="wrap">
            <Button
              component="a"
              href={getDocsPageUrl(locale, 'organized-play')}
              target="_blank"
              rel="noopener noreferrer"
              variant="default"
              size="xs"
              radius="md"
              leftSection={<IconBook2 size={14} />}
              className="gts-btn-ghost"
            >
              {t('docsGuide')}
            </Button>
            {!needsLogin && (
              <Tabs
                value={category}
                onChange={(v) => {
                  setCategory(v === 'tcg' ? 'tcg' : 'tabletop');
                  setFilters((prev) => ({ ...prev, system: null }));
                }}
                variant="pills"
                className="gts-pill-tabs"
              >
                <Tabs.List>
                  <Tabs.Tab value="tabletop" leftSection={<IconSwords size={14} />}>
                    {t('tabletop')} ({countByCategory.tabletop})
                  </Tabs.Tab>
                  <Tabs.Tab value="tcg" leftSection={<IconCards size={14} />}>
                    {t('tcg')} ({countByCategory.tcg})
                  </Tabs.Tab>
                </Tabs.List>
              </Tabs>
            )}
          </Group>
        </Group>
      </Paper>

      {!needsLogin && (
        <GameFilterBar
          values={filters}
          systemOptions={categorySystemOptions}
          systemConfigs={categorySystemConfigs}
          showPairingSystemFilter
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          geoStatus={geoStatus}
          onRequestGeo={requestUserLocation}
          onChange={handleFilterChange}
          onReset={() => setFilters(EMPTY_FILTERS)}
        />
      )}

      {banner && (
        <Alert
          className="gts-alert gts-alert-sticky"
          data-tone={banner.tone}
          icon={banner.tone === 'success' ? <IconCheck size={20} /> : <IconAlertTriangle size={20} />}
          withCloseButton
          onClose={() => setBanner(null)}
        >
          {banner.msg}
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
      ) : loading ? (
        <Center py="xl">
          <Loader size="md" />
        </Center>
      ) : visible.length === 0 ? (
        <div className="gts-empty-state">{t('empty')}</div>
      ) : (
        <Stack gap="sm">
          {visible.map((tour) => (
            <TournamentCard
              key={tour.id}
              tournament={tour}
              isAuthenticated={Boolean(token)}
              isRegistered={isRegistered(tour)}
              distanceKm={distanceByTournamentId.get(String(tour.id)) ?? null}
              expandable
              defaultExpanded={viewMode === 'cards'}
              onRegisterClick={(id) => toggleRegistration(id, true)}
              onUnregisterClick={(id) => toggleRegistration(id, false)}
              onViewDetails={(id) => router.push(`/${locale}/tournaments/${id}`)}
            />
          ))}
        </Stack>
      )}
    </Stack>
  );
}
