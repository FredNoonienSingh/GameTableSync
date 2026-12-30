'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  ActionIcon,
  Avatar,
  Badge,
  Button,
  Center,
  Checkbox,
  Group,
  Loader,
  MultiSelect,
  Paper,
  SegmentedControl,
  Select,
  Slider,
  Stack,
  Switch,
  Text,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core';
import {
  IconBuildingStore,
  IconCards,
  IconChevronRight,
  IconCurrentLocation,
  IconDeviceDesktop,
  IconDice2,
  IconLock,
  IconMapPin,
  IconRadar2,
  IconSearch,
  IconSwords,
  IconTrophy,
  IconX,
} from '@tabler/icons-react';
import { AppHeader, AnimatedBackground, SidebarShell } from '@gts/ui';
import { useAuth } from '../../../context/AuthContext';

type LocationType = 'all' | 'stores' | 'clubs' | 'virtual';
type SortMode = 'distance' | 'name' | 'activity';
type Category = 'wargaming' | 'tcg' | 'rpg';

interface OpeningDay {
  is_open: boolean;
  open: string;
  close: string;
}

interface ApiLocation {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  logo_url?: string | null;
  tier: string;
  is_private?: boolean;
  is_virtual?: boolean;
  opening_hours_on_request?: boolean;
  allow_virtual_games?: boolean;
  membership_status?: 'Approved' | 'Pending' | null;
  address?: { street?: string | null; city?: string | null; postal_code?: string | null } | null;
  opening_hours?: Record<string, OpeningDay> | null;
  latitude?: number | null;
  longitude?: number | null;
  game_systems?: string[];
  active_systems?: string[];
  categories?: Category[];
  upcoming_games_count?: number;
  open_tournaments_count?: number;
}

interface Origin {
  lat: number;
  lng: number;
  label: string;
}

/** Radius steps in km; the last step means "no limit". */
const RADIUS_STEPS = [5, 10, 25, 50, 100, 250, 0];

const CATEGORY_META: { key: Category; icon: React.ReactNode }[] = [
  { key: 'wargaming', icon: <IconSwords size={14} className="gts-shell-system-icon" data-system="wargaming" /> },
  { key: 'tcg', icon: <IconCards size={14} className="gts-shell-system-icon" data-system="tcg" /> },
  { key: 'rpg', icon: <IconDice2 size={14} className="gts-shell-system-icon" data-system="rpg" /> },
];

import { haversineKm as calcDistanceKm } from '../../../lib/geo';

function haversineKm(a: Origin, lat: number, lng: number): number {
  return calcDistanceKm(a.lat, a.lng, lat, lng);
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** true / false, or null when the location has no public opening hours. */
function isOpenNow(hours: ApiLocation['opening_hours'], now = new Date()): boolean | null {
  if (!hours) return null;
  const today = String((now.getDay() + 6) % 7); // backend: 0 = Monday
  const yesterday = String((now.getDay() + 5) % 7);
  const minutes = now.getHours() * 60 + now.getMinutes();

  const cfg = hours[today];
  if (cfg?.is_open) {
    const open = toMinutes(cfg.open);
    const close = toMinutes(cfg.close);
    if (close > open ? minutes >= open && minutes < close : minutes >= open) return true;
  }
  // Overnight opening from yesterday (e.g. 18:00 – 02:00)
  const prev = hours[yesterday];
  if (prev?.is_open && toMinutes(prev.close) <= toMinutes(prev.open) && minutes < toMinutes(prev.close)) {
    return true;
  }
  return false;
}

function locationSystems(loc: ApiLocation): string[] {
  return Array.from(new Set([...(loc.game_systems || []), ...(loc.active_systems || [])]));
}

export default function LocationsPage() {
  const locale = useLocale();
  const pathname = usePathname() || `/${locale}/locations`;
  const t = useTranslations('Locations');
  const { token } = useAuth();

  const [locations, setLocations] = useState<ApiLocation[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [type, setType] = useState<LocationType>('all');
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [originQuery, setOriginQuery] = useState('');
  const [originError, setOriginError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [radiusIdx, setRadiusIdx] = useState(RADIUS_STEPS.length - 1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [systems, setSystems] = useState<string[]>([]);
  const [openNow, setOpenNow] = useState(false);
  const [withTournaments, setWithTournaments] = useState(false);
  const [withGames, setWithGames] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);
  const [sort, setSort] = useState<SortMode>('name');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch('/api/clubs', { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled) setLocations(Array.isArray(data) ? data : []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const applyOrigin = (next: Origin) => {
    setOrigin(next);
    setOriginError(null);
    setSort('distance');
    if (RADIUS_STEPS[radiusIdx] === 0) setRadiusIdx(3); // default to 50 km once a location is known
  };

  const handleLocateMe = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setOriginError(t('locationUnavailable'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        applyOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: t('myLocation') });
        setOriginQuery('');
        setLocating(false);
      },
      () => {
        setOriginError(t('locationDenied'));
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  };

  const handleOriginSearch = async () => {
    const q = originQuery.trim();
    if (q.length < 2) return;
    setLocating(true);
    try {
      const res = await fetch(`/api/geo/search?q=${encodeURIComponent(q)}`);
      if (!res.ok) {
        setOriginError(t('locationNotFound'));
        return;
      }
      const hit = await res.json();
      applyOrigin({ lat: hit.lat, lng: hit.lng, label: q });
    } finally {
      setLocating(false);
    }
  };

  const clearOrigin = () => {
    setOrigin(null);
    setOriginQuery('');
    setRadiusIdx(RADIUS_STEPS.length - 1);
    if (sort === 'distance') setSort('name');
  };

  const resetFilters = () => {
    setSearch('');
    setType('all');
    clearOrigin();
    setCategories([]);
    setSystems([]);
    setOpenNow(false);
    setWithTournaments(false);
    setWithGames(false);
    setOnlyMine(false);
  };

  const systemOptions = useMemo(
    () => Array.from(new Set(locations.flatMap(locationSystems))).sort((a, b) => a.localeCompare(b)),
    [locations]
  );

  const distanceOf = useCallback(
    (loc: ApiLocation): number | null =>
      origin && loc.latitude != null && loc.longitude != null
        ? haversineKm(origin, loc.latitude, loc.longitude)
        : null,
    [origin]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const radius = RADIUS_STEPS[radiusIdx];

    const filtered = locations.filter((loc) => {
      const isClub = loc.tier === 'tier_1';
      const isVirtual = Boolean(loc.is_virtual);
      if (type === 'stores' && (isClub || isVirtual)) return false;
      if (type === 'clubs' && (!isClub || isVirtual)) return false;
      if (type === 'virtual' && !isVirtual) return false;
      if (onlyMine && !loc.membership_status) return false;
      if (withTournaments && !loc.open_tournaments_count) return false;
      if (withGames && !loc.upcoming_games_count) return false;
      if (openNow && isOpenNow(loc.opening_hours) !== true) return false;
      if (categories.length > 0 && !categories.some((c) => (loc.categories || []).includes(c))) return false;
      if (systems.length > 0) {
        const own = locationSystems(loc).map((s) => s.toLowerCase());
        if (!systems.some((s) => own.includes(s.toLowerCase()))) return false;
      }
      if (origin && radius > 0 && type !== 'virtual') {
        if (isVirtual) return false;
        const d = distanceOf(loc);
        if (d === null || d > radius) return false;
      }
      if (q) {
        const haystack = [loc.name, loc.address?.city, loc.address?.postal_code, loc.description]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (sort === 'distance' && origin) {
        const da = distanceOf(a) ?? Number.POSITIVE_INFINITY;
        const db = distanceOf(b) ?? Number.POSITIVE_INFINITY;
        return da - db;
      }
      if (sort === 'activity') {
        const aa = (a.upcoming_games_count || 0) + (a.open_tournaments_count || 0);
        const bb = (b.upcoming_games_count || 0) + (b.open_tournaments_count || 0);
        if (bb !== aa) return bb - aa;
      }
      return a.name.localeCompare(b.name);
    });
  }, [
    locations,
    search,
    type,
    onlyMine,
    withTournaments,
    withGames,
    openNow,
    categories,
    systems,
    origin,
    radiusIdx,
    sort,
    distanceOf,
  ]);

  const activeFilterCount =
    (search ? 1 : 0) +
    (type !== 'all' ? 1 : 0) +
    (origin ? 1 : 0) +
    categories.length +
    systems.length +
    [openNow, withTournaments, withGames, onlyMine].filter(Boolean).length;

  const radius = RADIUS_STEPS[radiusIdx];

  const filterPanel = (
    <Stack gap="lg" className="gts-form gts-filter-panel">
      <Group justify="space-between" align="center">
        <Text className="gts-section-heading">{t('filters')}</Text>
        {activeFilterCount > 0 && (
          <Button variant="default" size="compact-xs" className="gts-btn-ghost" onClick={resetFilters}>
            {t('reset')} ({activeFilterCount})
          </Button>
        )}
      </Group>

      <TextInput
        placeholder={t('search')}
        leftSection={<IconSearch size={16} />}
        value={search}
        onChange={(e) => setSearch(e.currentTarget.value)}
      />

      {/* Type */}
      <Stack gap={6}>
        <Text className="gts-eyebrow">{t('type')}</Text>
        <SegmentedControl
          size="xs"
          fullWidth
          className="gts-segmented"
          value={type}
          onChange={(v) => setType(v as LocationType)}
          data={[
            { label: t('all'), value: 'all' },
            { label: t('stores'), value: 'stores' },
            { label: t('clubs'), value: 'clubs' },
            { label: t('virtual'), value: 'virtual' },
          ]}
        />
      </Stack>

      {/* Distance */}
      <Stack gap={8}>
        <Text className="gts-eyebrow">{t('distance')}</Text>
        {origin ? (
          <Group gap="xs" wrap="nowrap" className="gts-filter-origin">
            <IconMapPin size={14} className="gts-section-icon" />
            <Text size="xs" truncate="end" className="gts-grow gts-text-body">
              {origin.label}
            </Text>
            <ActionIcon variant="default" size="sm" className="gts-icon-btn-danger" onClick={clearOrigin} aria-label={t('clearLocation')}>
              <IconX size={14} />
            </ActionIcon>
          </Group>
        ) : (
          <Group gap="xs" wrap="nowrap">
            <TextInput
              className="gts-grow"
              placeholder={t('locationPlaceholder')}
              value={originQuery}
              onChange={(e) => setOriginQuery(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleOriginSearch();
              }}
              rightSection={
                <ActionIcon variant="subtle" size="sm" className="gts-icon-btn" onClick={handleOriginSearch} aria-label={t('search')}>
                  <IconSearch size={14} />
                </ActionIcon>
              }
            />
            <Tooltip label={t('useMyLocation')} withArrow>
              <ActionIcon
                variant="default"
                size="lg"
                className="gts-icon-btn"
                loading={locating}
                onClick={handleLocateMe}
                aria-label={t('useMyLocation')}
              >
                <IconCurrentLocation size={18} />
              </ActionIcon>
            </Tooltip>
          </Group>
        )}
        {originError && (
          <Text size="xs" className="gts-text-danger">
            {originError}
          </Text>
        )}
        <Group justify="space-between" mt={4}>
          <Text size="xs" className="gts-text-muted">
            {t('radius')}
          </Text>
          <Text size="xs" fw={700} className={origin ? 'gts-text-accent' : 'gts-text-muted'}>
            {radius === 0 ? t('anyDistance') : `${radius} km`}
          </Text>
        </Group>
        <Slider
          className="gts-filter-slider"
          disabled={!origin}
          min={0}
          max={RADIUS_STEPS.length - 1}
          step={1}
          value={radiusIdx}
          onChange={setRadiusIdx}
          label={null}
          marks={RADIUS_STEPS.map((_, i) => ({ value: i }))}
        />
      </Stack>

      {/* Categories */}
      <Stack gap={8}>
        <Text className="gts-eyebrow">{t('categories')}</Text>
        <Checkbox.Group value={categories} onChange={(v) => setCategories(v as Category[])}>
          <Stack gap={8}>
            {CATEGORY_META.map((c) => (
              <Checkbox
                key={c.key}
                value={c.key}
                label={
                  <Group gap={6} wrap="nowrap">
                    {c.icon}
                    <span>{t(`category_${c.key}`)}</span>
                  </Group>
                }
              />
            ))}
          </Stack>
        </Checkbox.Group>
      </Stack>

      {/* Game systems */}
      <Stack gap={8}>
        <Text className="gts-eyebrow">{t('gameSystems')}</Text>
        <MultiSelect
          placeholder={systems.length ? undefined : t('gameSystemsPlaceholder')}
          data={systemOptions}
          value={systems}
          onChange={setSystems}
          searchable
          clearable
          nothingFoundMessage={t('noSystems')}
          comboboxProps={{ withinPortal: true }}
        />
      </Stack>

      {/* Activity & membership */}
      <Stack gap={10}>
        <Text className="gts-eyebrow">{t('more')}</Text>
        <Switch label={t('openNow')} checked={openNow} onChange={(e) => setOpenNow(e.currentTarget.checked)} />
        <Switch
          label={t('withTournaments')}
          checked={withTournaments}
          onChange={(e) => setWithTournaments(e.currentTarget.checked)}
        />
        <Switch label={t('withGames')} checked={withGames} onChange={(e) => setWithGames(e.currentTarget.checked)} />
        {token && (
          <Switch label={t('onlyMine')} checked={onlyMine} onChange={(e) => setOnlyMine(e.currentTarget.checked)} />
        )}
      </Stack>
    </Stack>
  );

  return (
    <div className="gts-shell-root">
      <AppHeader locale={locale} />
      <AnimatedBackground />

      <SidebarShell
        title={t('title')}
        mobileMenuLabel={activeFilterCount > 0 ? `${t('filters')} (${activeFilterCount})` : t('filters')}
        activePath={pathname}
        sidebarContent={filterPanel}
      >
        <Stack gap="lg" className="gts-full-width">
          <Paper p={{ base: 'lg', md: 'xl' }} radius="md" className="gts-panel-header gts-form">
            <Group justify="space-between" align="center" wrap="wrap" gap="md">
              <Group gap="sm" align="center">
                <Title order={2} className="brand-logo gts-army-title">
                  {t('title')}
                </Title>
                <Badge variant="outline" className="gts-tier-badge">
                  {t('count', { count: visible.length })}
                </Badge>
              </Group>
              <Select
                size="xs"
                w={190}
                value={sort}
                onChange={(v) => setSort((v as SortMode) || 'name')}
                allowDeselect={false}
                data={[
                  { value: 'distance', label: t('sortDistance'), disabled: !origin },
                  { value: 'name', label: t('sortName') },
                  { value: 'activity', label: t('sortActivity') },
                ]}
              />
            </Group>
          </Paper>

          {loading ? (
            <Center py="xl">
              <Loader size="md" />
            </Center>
          ) : visible.length === 0 ? (
            <div className="gts-empty-state">{t('empty')}</div>
          ) : (
            <Paper radius="md" className="gts-panel-card gts-location-list">
              {visible.map((loc) => (
                <LocationRow
                  key={loc.id}
                  loc={loc}
                  locale={locale}
                  distanceKm={distanceOf(loc)}
                  highlightSystems={systems}
                />
              ))}
            </Paper>
          )}
        </Stack>
      </SidebarShell>
    </div>
  );
}

function LocationRow({
  loc,
  locale,
  distanceKm,
  highlightSystems,
}: {
  loc: ApiLocation;
  locale: string;
  distanceKm: number | null;
  highlightSystems: string[];
}) {
  const t = useTranslations('Locations');
  const isClub = loc.tier === 'tier_1';
  const isVirtual = Boolean(loc.is_virtual);
  const onRequest = Boolean(loc.opening_hours_on_request);
  const open = isVirtual || onRequest ? null : isOpenNow(loc.opening_hours);
  const allSystems = locationSystems(loc);
  const highlighted = new Set(highlightSystems.map((s) => s.toLowerCase()));
  const shownSystems = [...allSystems]
    .sort((a, b) => Number(highlighted.has(b.toLowerCase())) - Number(highlighted.has(a.toLowerCase())))
    .slice(0, 4);
  const hiddenCount = allSystems.length - shownSystems.length;
  const place = isVirtual ? '' : [loc.address?.postal_code, loc.address?.city].filter(Boolean).join(' ');

  return (
    <Link href={`/${locale}/s/${loc.slug}`} className="gts-location-row">
      {loc.logo_url ? (
        <Avatar src={loc.logo_url} alt={loc.name} size={48} radius="md" className="gts-logo-frame gts-shrink-0" />
      ) : (
        <Avatar size={48} radius="md" className="gts-logo-fallback gts-shrink-0">
          {isVirtual ? <IconDeviceDesktop size={22} /> : <IconBuildingStore size={22} />}
        </Avatar>
      )}

      <Stack gap={4} className="gts-grow">
        <Group gap={8} wrap="wrap" align="center">
          <Text fw={700} className="gts-location-name" truncate="end">
            {loc.name}
          </Text>
          {isVirtual ? (
            <Badge
              size="xs"
              variant="outline"
              className="gts-status-badge"
              data-tone="accent"
              leftSection={<IconDeviceDesktop size={10} />}
            >
              {t('virtualBadge')}
            </Badge>
          ) : (
            <Badge size="xs" variant="outline" className="gts-status-badge" data-tone={isClub ? 'accent' : undefined}>
              {isClub ? t('club') : t('store')}
            </Badge>
          )}
          {loc.is_private && (
            <Badge size="xs" variant="outline" className="gts-status-badge" data-tone="muted" leftSection={<IconLock size={10} />}>
              {t('private')}
            </Badge>
          )}
          {loc.membership_status === 'Approved' && (
            <Badge size="xs" variant="outline" className="gts-status-badge" data-tone="success">
              {isClub ? t('member') : t('connected')}
            </Badge>
          )}
          {loc.membership_status === 'Pending' && (
            <Badge size="xs" variant="outline" className="gts-status-badge" data-tone="warning">
              {t('pending')}
            </Badge>
          )}
        </Group>

        <Group gap="md" wrap="wrap" className="gts-location-meta">
          {place && (
            <Group gap={4} wrap="nowrap">
              <IconMapPin size={13} className="gts-section-icon" />
              <Text size="xs" className="gts-text-secondary">
                {place}
              </Text>
            </Group>
          )}
          {distanceKm !== null && (
            <Text size="xs" fw={700} className="gts-text-accent">
              {distanceKm < 10 ? distanceKm.toFixed(1) : Math.round(distanceKm)} km
            </Text>
          )}
          {!isVirtual && onRequest && (
            <Badge size="xs" variant="outline" className="gts-status-badge" data-tone="accent">
              {t('onRequestBadge')}
            </Badge>
          )}
          {open !== null && (
            <Group gap={6} wrap="nowrap">
              <span className="gts-open-dot" data-open={open ? 'true' : 'false'} />
              <Text size="xs" className={open ? 'gts-text-success' : 'gts-text-muted'}>
                {open ? t('openNowShort') : t('closedNow')}
              </Text>
            </Group>
          )}
        </Group>

        {(shownSystems.length > 0 || (loc.categories || []).length > 0) && (
          <Group gap={6} wrap="wrap" mt={2}>
            {(loc.categories || []).map((c) => (
              <Badge key={c} size="xs" variant="outline" className="gts-game-meta-tag">
                {t(`category_${c}`)}
              </Badge>
            ))}
            {shownSystems.map((s) => (
              <Badge
                key={s}
                size="xs"
                variant="outline"
                className="gts-status-badge"
                data-tone={highlighted.has(s.toLowerCase()) ? 'accent' : 'muted'}
              >
                {s}
              </Badge>
            ))}
            {hiddenCount > 0 && (
              <Text size="xs" className="gts-text-muted">
                +{hiddenCount}
              </Text>
            )}
          </Group>
        )}
      </Stack>

      <Group gap="md" wrap="nowrap" className="gts-location-stats" visibleFrom="sm">
        <Tooltip label={t('upcomingGames')} withArrow>
          <Group gap={4} wrap="nowrap" className="gts-location-stat" data-active={loc.upcoming_games_count ? 'true' : undefined}>
            <IconRadar2 size={15} />
            <Text size="xs" fw={700}>
              {loc.upcoming_games_count || 0}
            </Text>
          </Group>
        </Tooltip>
        <Tooltip label={t('openTournaments')} withArrow>
          <Group gap={4} wrap="nowrap" className="gts-location-stat" data-active={loc.open_tournaments_count ? 'true' : undefined}>
            <IconTrophy size={15} />
            <Text size="xs" fw={700}>
              {loc.open_tournaments_count || 0}
            </Text>
          </Group>
        </Tooltip>
      </Group>

      <IconChevronRight size={18} className="gts-location-chevron gts-shrink-0" />
    </Link>
  );
}
