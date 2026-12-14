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
  IconBook,
  IconBook2,
  IconCheck,
  IconLogin,
  IconSwords,
} from '@tabler/icons-react';
import {
  CampaignCard,
  GameFilterBar,
  type GameFilterSystemConfig,
  type GameFilterValues,
  type UICampaign,
} from '@gts/ui';
import { GAME_SYSTEM_SUGGESTIONS } from '../../../components/club/ClubOfferingFields';
import { useAuth } from '../../../context/AuthContext';

export type CampaignsScope = 'upcoming' | 'live' | 'archive' | 'mine';

const STATUS_BY_SCOPE: Record<Exclude<CampaignsScope, 'mine'>, string> = {
  upcoming: 'Registration',
  live: 'In Progress',
  archive: 'Completed',
};

const HEADER_KEYS: Record<CampaignsScope, string> = {
  upcoming: 'headerUpcoming',
  live: 'headerLive',
  archive: 'headerArchive',
  mine: 'headerMine',
};

const EMPTY_FILTERS: GameFilterValues = {
  system: null,
  venue: 'all',
  maxPoints: '',
  dateFrom: '',
  dateTo: '',
  sortBy: 'soonest',
  restrictions: {},
};

import { haversineKm } from '../../../lib/geo';
import { authHeaders } from '../../../lib/apiClient';
import { getDocsPageUrl } from '../../../lib/legalUrl';

export function CampaignsBoard({ scope }: { scope: CampaignsScope }) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('Campaigns');
  const { token, user, openLogin } = useAuth();

  const [campaigns, setCampaigns] = useState<UICampaign[]>([]);
  const [systemConfigs, setSystemConfigs] = useState<GameFilterSystemConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<'wargaming' | 'rpg'>('wargaming');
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
      const [campRes, sysRes] = await Promise.all([
        fetch('/api/campaigns', { headers: authHeaders(token) }),
        fetch('/api/games/systems').catch(() => null),
      ]);
      if (campRes.ok) setCampaigns(await campRes.json());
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
  const isParticipant = useCallback(
    (c: UICampaign) =>
      Boolean(userId && (c.participants || []).some((p) => String(p.user_id) === userId)),
    [userId]
  );

  const scoped = useMemo(() => {
    if (scope === 'mine') return campaigns.filter(isParticipant);
    return campaigns.filter((c) => c.status === STATUS_BY_SCOPE[scope]);
  }, [campaigns, scope, isParticipant]);

  const countByCategory = useMemo(
    () => ({
      wargaming: scoped.filter((x) => (x.category || 'wargaming') !== 'rpg').length,
      rpg: scoped.filter((x) => x.category === 'rpg').length,
    }),
    [scoped]
  );

  const categorySystemConfigs = useMemo(
    () => systemConfigs.filter((s) => s.category === category),
    [systemConfigs, category]
  );

  const categorySystemOptions = useMemo(() => {
    const names = new Set<string>(GAME_SYSTEM_SUGGESTIONS[category] || []);
    for (const s of categorySystemConfigs) names.add(s.name);
    for (const c of scoped) {
      const isRpg = c.category === 'rpg';
      if ((category === 'rpg' && isRpg) || (category !== 'rpg' && !isRpg)) {
        if (c.system) names.add(c.system);
      }
    }
    return Array.from(names).sort();
  }, [categorySystemConfigs, scoped, category]);

  const distanceByCampaignId = useMemo(() => {
    const map = new Map<string, number>();
    if (!userCoords) return map;
    for (const c of campaigns) {
      const lat = c.club?.latitude;
      const lng = c.club?.longitude;
      if (!c.is_virtual && typeof lat === 'number' && typeof lng === 'number') {
        map.set(String(c.id), haversineKm(userCoords.lat, userCoords.lng, lat, lng));
      }
    }
    return map;
  }, [campaigns, userCoords]);

  const visible = useMemo(() => {
    const filtered = scoped.filter((x) => {
      const catMatch =
        category === 'rpg' ? x.category === 'rpg' : (x.category || 'wargaming') !== 'rpg';
      if (!catMatch) return false;
      if (filters.system && x.system !== filters.system) return false;
      if (filters.venue === 'virtual' && !x.is_virtual) return false;
      if (filters.venue === 'club' && x.is_virtual) return false;
      if (filters.maxPoints !== '' && Number(filters.maxPoints) > 0) {
        const ptsMatch = /(\d{3,5})/.exec(`${x.campaign_type || ''} ${x.setting || ''}`);
        if (ptsMatch && Number(ptsMatch[1]) > Number(filters.maxPoints)) {
          return false;
        }
      }
      const dateOnly = (x.start_date || '').slice(0, 10);
      if (filters.dateFrom && dateOnly && dateOnly < filters.dateFrom) return false;
      if (filters.dateTo && dateOnly && dateOnly > filters.dateTo) return false;
      return true;
    });

    const sortBy = filters.sortBy || (scope === 'archive' ? 'newest' : 'soonest');
    return [...filtered].sort((a, b) => {
      if (sortBy === 'distance') {
        const da = distanceByCampaignId.get(String(a.id)) ?? Number.POSITIVE_INFINITY;
        const db = distanceByCampaignId.get(String(b.id)) ?? Number.POSITIVE_INFINITY;
        if (da !== db) return da - db;
      } else if (sortBy === 'newest') {
        const ca = new Date(a.created_at || a.start_date || 0).getTime();
        const cb = new Date(b.created_at || b.start_date || 0).getTime();
        if (ca !== cb) return cb - ca;
      } else if (sortBy === 'oldest') {
        const ca = new Date(a.created_at || a.start_date || 0).getTime();
        const cb = new Date(b.created_at || b.start_date || 0).getTime();
        if (ca !== cb) return ca - cb;
      }
      const da = a.start_date || '';
      const db = b.start_date || '';
      return scope === 'archive' ? db.localeCompare(da) : da.localeCompare(db);
    });
  }, [scoped, category, filters, scope, distanceByCampaignId]);

  const handleFilterChange = (next: GameFilterValues) => {
    if (next.sortBy === 'distance' && geoStatus === 'idle') {
      requestUserLocation();
    }
    setFilters(next);
  };

  const toggleParticipation = async (campaignId: string, join: boolean) => {
    if (!token) {
      openLogin();
      return;
    }
    const res = await fetch(`/api/campaigns/${campaignId}/join`, {
      method: join ? 'POST' : 'DELETE',
      headers: authHeaders(token),
      body: join ? JSON.stringify({}) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    setBanner({
      tone: res.ok ? 'success' : 'danger',
      msg: data.msg || (res.ok ? t('actionSuccess') : t('actionError')),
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
                  setCategory(v === 'rpg' ? 'rpg' : 'wargaming');
                  setFilters((prev) => ({ ...prev, system: null }));
                }}
                variant="pills"
                className="gts-pill-tabs"
              >
                <Tabs.List>
                  <Tabs.Tab value="wargaming" leftSection={<IconSwords size={14} />}>
                    {t('wargaming')} ({countByCategory.wargaming})
                  </Tabs.Tab>
                  <Tabs.Tab value="rpg" leftSection={<IconBook size={14} />}>
                    {t('rpg')} ({countByCategory.rpg})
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
          {visible.map((campaign) => (
            <CampaignCard
              key={campaign.id}
              campaign={campaign}
              locale={locale}
              isAuthenticated={Boolean(token)}
              isParticipant={isParticipant(campaign)}
              distanceKm={distanceByCampaignId.get(String(campaign.id)) ?? null}
              expandable
              defaultExpanded={viewMode === 'cards'}
              onJoinClick={(id) => toggleParticipation(id, true)}
              onLeaveClick={(id) => toggleParticipation(id, false)}
              onViewDetails={(id) => router.push(`/${locale}/campaigns/${id}`)}
              labels={{
                statusRegistration: t('card.statusRegistration'),
                statusInProgress: t('card.statusInProgress'),
                statusCompleted: t('card.statusCompleted'),
                categoryWargaming: t('wargaming'),
                categoryRpg: t('rpg'),
                venueOnline: t('card.venueOnline'),
                venueInPerson: t('card.venueInPerson'),
                chapterProgress: String(t.raw('card.chapterProgress')),
                viewDetails: t('card.viewDetails'),
                joinCta: t('card.joinCta'),
                leaveCta: t('card.leaveCta'),
                fullCta: t('card.fullCta'),
              }}
            />
          ))}
        </Stack>
      )}
    </Stack>
  );
}
