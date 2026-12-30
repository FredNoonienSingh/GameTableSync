'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  Container,
  Paper,
  Title,
  Text,
  Group,
  Stack,
  Badge,
  Button,
  Grid,
  SimpleGrid,
  Divider,
  Avatar,
  Center,
  Loader,
  Alert,
  Modal,
  Tabs,
  Box,
  TextInput,
  Select,
  NumberInput,
  SegmentedControl,
} from '@mantine/core';
import {
  IconBuildingStore,
  IconMapPin,
  IconMail,
  IconPhone,
  IconWorld,
  IconShoppingBag,
  IconBrandDiscord,
  IconCalendarEvent,
  IconTrophy,
  IconUsers,
  IconLock,
  IconCheck,
  IconClock,
  IconUserPlus,
  IconUserCheck,
  IconSwords,
  IconCards,
  IconBook,
  IconCompass,
  IconLayoutGrid,
  IconDeviceDesktop,
  IconMedal,
} from '@tabler/icons-react';
import {
  AnimatedBackground,
  AppHeader,
  CampaignCard,
  GalleryShowcase,
  LeagueStandingsCard,
  ShareButton,
  TacticalTableGrid,
  TournamentCard,
  TournamentBracketGraphic,
  SwissTournamentGraphic,
  TournamentStandingsTable,
  resolveClubTableStatus,
  type LeagueDto,
  type TacticalTableLabels,
  type TacticalTableProps,
  type BracketRound,
  type SwissRound,
  type UICampaign,
} from '@gts/ui';
import { useAuth } from '../../../../context/AuthContext';
import { authHeaders, getAuthToken } from '../../../../lib/apiClient';
import {
  CreateChallengeModal,
  type CreateChallengePayload,
} from '../../games/CreateChallengeModal';
import type {
  ArmyListOption,
  ClubDirectoryItem,
  GameSystemConfigDto,
} from '../../games/types';

const THEME_PRESET_KEYS = ['gts', 'ember', 'gold', 'crimson', 'emerald', 'violet', 'steel'] as const;
type ThemePresetKey = (typeof THEME_PRESET_KEYS)[number];

const resolveThemePreset = (value: unknown): ThemePresetKey =>
  (THEME_PRESET_KEYS as readonly string[]).includes(value as string)
    ? (value as ThemePresetKey)
    : 'gts';

export default function PublicClubStorePage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = typeof params?.slug === 'string' ? params.slug : '';
  const locale = useLocale();
  const t = useTranslations('Storefront');
  const tCamp = useTranslations('Campaigns');
  const tTour = useTranslations('Tournaments');
  const tLeagues = useTranslations('Leagues');
  const tShare = useTranslations('Share');
  const { token, user, openLogin } = useAuth();

  const [club, setClub] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [busyLeagueId, setBusyLeagueId] = useState<string | null>(null);

  // Tournament Bracket / Swiss Animation Modal
  const [activeTourneyCategory, setActiveTourneyCategory] = useState<'tabletop' | 'tcg'>('tabletop');
  const [activeCampaignCategory, setActiveCampaignCategory] = useState<'wargaming' | 'rpg'>('wargaming');
  const [inspectedTourney, setInspectedTourney] = useState<any | null>(null);

  // Table Status & Reservation State
  const [tableTimeMode, setTableTimeMode] = useState<'live' | 'schedule'>('live');
  const [resDate, setResDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [resStartTime, setResStartTime] = useState<string>('16:00');
  const [resDurationHours, setResDurationHours] = useState<number>(3);
  const [resTableId, setResTableId] = useState<string | null>(null);
  const [resSystem, setResSystem] = useState<string>('Warhammer 40k');
  const [resNote, setResNote] = useState<string>('');
  const [resSubmitting, setResSubmitting] = useState(false);

  // Storefront Pickup Game Request Modal State
  const [gameModalOpen, setGameModalOpen] = useState(false);
  const [gameModalError, setGameModalError] = useState<string | null>(null);
  const [systemConfigs, setSystemConfigs] = useState<GameSystemConfigDto[]>([]);
  const [armyLists, setArmyLists] = useState<ArmyListOption[]>([]);

  const loadGameRequestOptions = useCallback(async () => {
    try {
      const sysRes = await fetch('/api/games/systems');
      if (sysRes.ok) {
        const sysData = await sysRes.json();
        if (Array.isArray(sysData)) {
          setSystemConfigs(sysData.filter((s: GameSystemConfigDto) => s.is_active !== false));
        }
      }
    } catch {
      // ignore non-critical prefetch failure
    }
    const jwt = token || getAuthToken();
    if (!jwt) return;
    try {
      const listRes = await fetch('/api/army-lists', { headers: authHeaders(jwt) });
      if (listRes.ok) {
        const listData = await listRes.json();
        if (Array.isArray(listData)) {
          setArmyLists(listData);
        }
      }
    } catch {
      // ignore
    }
  }, [token]);

  const handleOpenGameRequest = () => {
    const jwt = token || getAuthToken();
    if (!jwt) {
      openLogin();
      return;
    }
    setGameModalError(null);
    if (systemConfigs.length === 0) {
      void loadGameRequestOptions();
    }
    setGameModalOpen(true);
  };

  const handleCreateStoreGame = async (payload: CreateChallengePayload): Promise<boolean> => {
    const jwt = token || getAuthToken();
    if (!jwt) {
      openLogin();
      return false;
    }
    setGameModalError(null);
    try {
      const res = await fetch('/api/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders(jwt) },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setGameModalError(data.msg || t('errors.actionFailed'));
        return false;
      }
      setActionMsg(
        data.is_approved === false
          ? t('games.requestPendingApproval')
          : t('games.requestConfirmed')
      );
      await loadPublicPage();
      return true;
    } catch {
      setGameModalError(t('errors.serverUnreachable'));
      return false;
    }
  };

  const loadPublicPage = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    const activeToken = token || getAuthToken();
    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(slug)}/public`, {
        headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : {},
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.msg || t('errors.notFound'));
        return;
      }
      setClub(data);
    } catch {
      setError(t('errors.serverUnreachable'));
    } finally {
      setLoading(false);
    }
  }, [slug, t, token]);

  useEffect(() => {
    loadPublicPage();
  }, [loadPublicPage]);

  const handleJoinOrAssociate = async () => {
    const activeToken = token || getAuthToken();
    if (!activeToken) {
      openLogin();
      return;
    }
    setJoining(true);
    setActionMsg(null);
    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(slug)}/join`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      const data = await res.json();
      if (res.ok) {
        setActionMsg(data.msg);
        await loadPublicPage();
      } else {
        setActionMsg(data.msg || t('errors.actionFailed'));
      }
    } finally {
      setJoining(false);
    }
  };

  const handleLeaveClub = async () => {
    const activeToken = token || getAuthToken();
    if (!activeToken) return;
    setJoining(true);
    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(slug)}/join`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.ok) {
        await loadPublicPage();
      }
    } finally {
      setJoining(false);
    }
  };

  const handleToggleEventAttendance = async (eventId: string) => {
    const activeToken = token || getAuthToken();
    if (!activeToken) {
      openLogin();
      return;
    }
    const res = await fetch(`/api/events/${eventId}/attend`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${activeToken}` },
    });
    const data = await res.json();
    if (res.ok) {
      setActionMsg(data.msg);
      await loadPublicPage();
    }
  };

  const handleRegisterTournament = async (tournamentId: string | number) => {
    const activeToken = token || getAuthToken();
    if (!activeToken) {
      openLogin();
      return;
    }
    const res = await fetch(`/api/tournaments/${tournamentId}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken}`,
      },
      body: JSON.stringify({}),
    });
    const data = await res.json();
    if (res.ok) {
      setActionMsg(data.msg);
      await loadPublicPage();
    } else {
      setActionMsg(data.msg);
    }
  };

  const handleToggleCampaign = async (campaignId: string, join: boolean) => {
    const activeToken = token || getAuthToken();
    if (!activeToken) {
      openLogin();
      return;
    }
    const res = await fetch(`/api/campaigns/${campaignId}/join`, {
      method: join ? 'POST' : 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken}`,
      },
      body: join ? JSON.stringify({}) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    setActionMsg(data.msg || (res.ok ? tCamp('actionSuccess') : tCamp('actionError')));
    if (res.ok) {
      await loadPublicPage();
    }
  };

  const handleToggleLeague = async (leagueId: string, join: boolean) => {
    const activeToken = token || getAuthToken();
    if (!activeToken) {
      openLogin();
      return;
    }
    setBusyLeagueId(leagueId);
    setActionMsg(null);
    try {
      const res = await fetch(`/api/leagues/${leagueId}/${join ? 'join' : 'leave'}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
      });
      const data = await res.json().catch(() => ({}));
      setActionMsg(data.msg || (res.ok ? tLeagues('notices.joined') : tLeagues('errors.action')));
      if (res.ok) {
        await loadPublicPage();
      }
    } finally {
      setBusyLeagueId(null);
    }
  };

  const handleRequestTableReservation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const activeToken = token || getAuthToken();
    if (!activeToken) {
      openLogin();
      return;
    }
    if (!club?.id || !resTableId || !resDate || !resStartTime) return;
    setResSubmitting(true);
    setActionMsg(null);
    try {
      const startIso = `${resDate}T${resStartTime}:00`;
      const startDt = new Date(startIso);
      const endDt = new Date(startDt.getTime() + (resDurationHours || 3) * 3600 * 1000);
      const pad = (n: number) => String(n).padStart(2, '0');
      const endIso = `${endDt.getFullYear()}-${pad(endDt.getMonth() + 1)}-${pad(
        endDt.getDate()
      )}T${pad(endDt.getHours())}:${pad(endDt.getMinutes())}:00`;

      const res = await fetch(`/api/clubs/${club.id}/reservations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify({
          table_id: resTableId,
          system: resSystem,
          start_time: startIso,
          end_time: endIso,
          note: resNote,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setActionMsg(
          data.status === 'Approved'
            ? t('reservation.confirmed')
            : t('reservation.pendingApproval')
        );
        setResNote('');
        await loadPublicPage();
      } else {
        setActionMsg(data.msg || t('errors.reservationFailed'));
      }
    } finally {
      setResSubmitting(false);
    }
  };

  // Build visual Swiss / KO rounds for inspectedTourney
  const inspectedSwissRounds: SwissRound[] = useMemo(() => {
    if (!inspectedTourney) return [];
    const byRound = new Map<number, any[]>();
    for (const m of inspectedTourney.matches || []) {
      const list = byRound.get(m.round_number) || [];
      list.push(m);
      byRound.set(m.round_number, list);
    }
    return Array.from(byRound.entries()).map(([rNum, rMatches]) => ({
      id: `round-${rNum}`,
      title: t('tournaments.roundTitle', { num: rNum }),
      status: rMatches.every((m) => m.status === 'Completed') ? 'completed' : 'active',
      matches: rMatches.map((m, idx) => ({
        id: `${rNum}.${idx + 1}`,
        status: m.status === 'Completed' ? 'finished' : 'open',
        top: {
          id: m.player1_id,
          name: m.player1_name || 'TBD',
          score: m.score_player1 !== null ? String(m.score_player1) : null,
          isWinner: m.winner_id !== null && m.winner_id === m.player1_id,
        },
        bottom: {
          id: m.player2_id,
          name: m.player2_name || 'BYE',
          score: m.score_player2 !== null ? String(m.score_player2) : null,
          isWinner: m.winner_id !== null && m.winner_id === m.player2_id,
        },
      })),
    }));
  }, [inspectedTourney, t]);

  const inspectedBracketRounds: BracketRound[] = useMemo(() => {
    if (!inspectedTourney) return [];
    const byRound = new Map<number, any[]>();
    for (const m of inspectedTourney.matches || []) {
      const list = byRound.get(m.round_number) || [];
      list.push(m);
      byRound.set(m.round_number, list);
    }
    return Array.from(byRound.entries()).map(([rNum, rMatches]) => ({
      id: `ko-${rNum}`,
      title: t('tournaments.koRoundTitle', { num: rNum }),
      matches: rMatches.map((m, idx) => ({
        id: `${rNum}.${idx + 1}`,
        status: m.status === 'Completed' ? 'finished' : 'open',
        top: {
          id: m.player1_id,
          name: m.player1_name || 'TBD',
          score: m.score_player1 !== null ? String(m.score_player1) : null,
          isWinner: m.winner_id !== null && m.winner_id === m.player1_id,
        },
        bottom: {
          id: m.player2_id,
          name: m.player2_name || 'BYE',
          score: m.score_player2 !== null ? String(m.score_player2) : null,
          isWinner: m.winner_id !== null && m.winner_id === m.player2_id,
        },
      })),
    }));
  }, [inspectedTourney, t]);

  if (loading) {
    return (
      <Center mih="100vh">
        <Loader size="lg" />
      </Center>
    );
  }

  if (error || !club) {
    return (
      <Box className="gts-page-root">
        <AnimatedBackground />
        <AppHeader locale={locale} />
        <Container size="sm" py={80} className="gts-relative-layer">
          <Paper p="xl" radius="md" className="gts-panel-header">
            <Title order={3} className="brand-logo" mb="xs">
              {t('errors.notFoundTitle')}
            </Title>
            <Text size="sm" className="gts-text-muted">
              {error}
            </Text>
          </Paper>
        </Container>
      </Box>
    );
  }

  const themePreset = resolveThemePreset(club.theme_config?.preset);
  const isOutpost = Boolean(club.is_outpost || club.tier === 'tier_1');
  const isRestricted = Boolean(club.restricted_view);
  const membershipStatus = club.membership_status; // null | 'Pending' | 'Approved'

  const groupedGalleries = (() => {
    const map = new Map<string, { src: string; alt: string }[]>();
    const configuredOrder: string[] = Array.isArray(club.theme_config?.galleries)
      ? club.theme_config.galleries
      : [];
    for (const gName of configuredOrder) {
      map.set(gName, []);
    }
    for (const p of club.pictures || []) {
      const gName = p.gallery_name || t('defaultGalleryName');
      const list = map.get(gName) || [];
      list.push({ src: p.url, alt: p.title || club.name });
      map.set(gName, list);
    }
    return Array.from(map.entries())
      .map(([name, images]) => ({ name, images }))
      .filter((g) => g.images.length > 0);
  })();

  const tournamentsList = Array.isArray(club.tournaments) ? club.tournaments : [];
  const filteredTournaments = tournamentsList.filter(
    (t: any) => (t.category || 'tabletop').toLowerCase() === activeTourneyCategory
  );

  const campaignsList: UICampaign[] = Array.isArray(club.campaigns) ? club.campaigns : [];
  const filteredCampaigns = campaignsList.filter(
    (c) => (c.category || 'wargaming').toLowerCase() === activeCampaignCategory
  );
  const currentUserId = user?.id ? String(user.id) : null;

  const tableStatusLabels: TacticalTableLabels = {
    badgeOpen: t('tableHud.badgeOpen'),
    badgeEngaged: t('tableHud.badgeEngaged'),
    badgeOnRequest: t('tableHud.badgeOnRequest'),
    badgeOffline: t('tableHud.badgeOffline'),
    footerReady: t('tableHud.footerReady'),
    footerAvailableNow: t('tableHud.footerAvailableNow'),
    footerOnRequest: t('tableHud.footerOnRequest'),
    footerRequestSlot: t('tableHud.footerRequestSlot'),
    footerOffline: t('tableHud.footerOffline'),
    footerUnavailable: t('tableHud.footerUnavailable'),
    footerInSession: t('tableHud.footerInSession'),
    footerUntil: String(t.raw('tableHud.footerUntil')),
  };

  // Compute animated TacticalTableProps for either "Live Now" or the selected Date & Time window
  const tacticalTables: TacticalTableProps[] = (() => {
    const rawTables: any[] = Array.isArray(club.tables) ? club.tables : [];
    const bookings: any[] = Array.isArray(club.table_bookings) ? club.table_bookings : [];

    const checkStart =
      tableTimeMode === 'schedule' && resDate && resStartTime
        ? new Date(`${resDate}T${resStartTime}:00`)
        : new Date();
    const checkEnd =
      tableTimeMode === 'schedule'
        ? new Date(checkStart.getTime() + (resDurationHours || 3) * 3600 * 1000)
        : checkStart;

    return rawTables.map((t) => {
      const resolved = resolveClubTableStatus({
        tableId: t.id,
        isActive: t.is_active !== false,
        serverLiveStatus: t.status,
        serverOccupiedUntil: t.occupied_until || null,
        mode: tableTimeMode,
        checkStart,
        checkEnd,
        openingHours: club.opening_hours,
        openingHoursOnRequest: Boolean(club.opening_hours_on_request),
        bookings,
        blockers: Array.isArray(t.blockers) ? t.blockers : [],
      });

      const supportsWargaming = Boolean(t.supports_wargaming ?? t.supports_tabletop);
      const category = supportsWargaming ? 'wargaming' : 'card_board';
      const isSelected = resTableId === t.id;
      return {
        id: t.id,
        name: t.name,
        category,
        status: resolved.status,
        occupiedUntil: resolved.occupiedUntil,
        dimensionsLabel:
          t.dimensions ||
          (category === 'wargaming'
            ? `60" × 44" • Max ${t.max_players || 2}P`
            : `TCG / RPG Pod • Max ${t.max_players || 4}P`),
        isSelected,
      };
    });
  })();

  const lockedClubForModal: ClubDirectoryItem = {
    id: club.id,
    name: club.name,
    slug: club.slug,
    tier: club.tier,
    is_private: Boolean(club.is_private),
    is_virtual: Boolean(club.is_virtual),
    opening_hours_on_request: Boolean(club.opening_hours_on_request),
    allow_virtual_games: Boolean(club.allow_virtual_games),
    accepts_virtual_games: Boolean(club.accepts_virtual_games || club.is_virtual || club.allow_virtual_games),
    is_outpost: Boolean(club.is_outpost || club.tier === 'tier_1'),
    categories: Array.isArray(club.categories) ? club.categories : [],
    game_systems: Array.isArray(club.game_systems) ? club.game_systems : [],
    membership_status: club.membership_status ?? null,
    is_owner_or_staff: Boolean(club.is_owner_or_staff),
  };
  const pickupGamesList: any[] = Array.isArray(club.pickup_games) ? club.pickup_games : [];

  return (
    <Box className="gts-page-root" data-gts-theme={themePreset}>
      <AnimatedBackground />
      <AppHeader locale={locale} />

      <Container size="xl" pt={{ base: 32, md: 48 }} className="gts-relative-layer">
        {/* =========================================================
            HERO HEADER (WITH SIDE LOGO FOR CITADEL+ & JOIN / ASSOCIATE BUTTON)
           ========================================================= */}
        <Paper p={{ base: 'lg', md: 'xl' }} radius="md" mb="xl" className="gts-store-hero">
          <Group justify="space-between" align="center" wrap="wrap" gap="lg">
            <Group gap="lg" wrap="nowrap" className="gts-store-hero-identity">
              {/* Citadel+ Side Logo */}
              {club.logo_url ? (
                <Avatar
                  src={club.logo_url}
                  alt={club.name}
                  size={88}
                  radius="md"
                  className="gts-logo-frame"
                />
              ) : (
                <Avatar size={72} radius="md" className="gts-logo-fallback gts-store-logo">
                  {club.is_virtual ? <IconDeviceDesktop size={34} /> : <IconBuildingStore size={34} />}
                </Avatar>
              )}

              <Stack gap={6} className="gts-grow">
                <Group gap="xs">
                  {club.is_virtual && (
                    <Badge
                      variant="outline"
                      className="gts-status-badge"
                      data-tone="accent"
                      leftSection={<IconDeviceDesktop size={12} />}
                    >
                      {t('hero.virtualBadge')}
                    </Badge>
                  )}
                  {club.is_private && (
                    <Badge
                      variant="outline"
                      className="gts-status-badge"
                      data-tone="muted"
                      leftSection={<IconLock size={12} />}
                    >
                      {t('hero.privateBadge')}
                    </Badge>
                  )}
                  <Badge
                    variant="outline"
                    className="gts-game-meta-tag"
                    leftSection={<IconUsers size={12} />}
                  >
                    {t('hero.membersCount', { count: club.members_count || 1 })}
                  </Badge>
                </Group>

                <Title order={1} className="brand-logo gts-army-title">
                  {club.name.toUpperCase()}
                </Title>

                {club.description && (
                  <Text size="sm" className="gts-text-secondary" maw={760}>
                    {club.description}
                  </Text>
                )}
              </Stack>
            </Group>

            {/* Join / Associate CTA */}
            <Stack gap="xs" align="flex-end">
              {membershipStatus === 'Approved' ? (
                <Group gap="xs">
                  <Badge
                    size="lg"
                    variant="outline"
                    className="gts-status-badge"
                    data-tone="success"
                    leftSection={<IconUserCheck size={16} />}
                  >
                    {isOutpost ? t('hero.memberBadge') : t('hero.connectedStoreBadge')}
                  </Badge>
                  {!club.is_owner_or_staff && (
                    <Button
                      size="xs"
                      variant="default"
                      className="gts-btn-danger"
                      loading={joining}
                      onClick={handleLeaveClub}
                    >
                      {t('hero.leaveBtn')}
                    </Button>
                  )}
                </Group>
              ) : membershipStatus === 'Pending' ? (
                <Badge size="lg" variant="outline" className="gts-status-badge" data-tone="warning">
                  {t('hero.pendingApprovalBadge')}
                </Badge>
              ) : (
                <Button
                  size="md"
                  variant="default"
                  loading={joining}
                  leftSection={<IconUserPlus size={18} />}
                  className="brand-logo gts-btn-primary"
                  onClick={handleJoinOrAssociate}
                >
                  {isOutpost ? t('hero.requestJoinBtn') : t('hero.connectStoreBtn')}
                </Button>
              )}
              <Group gap="xs" wrap="wrap" justify="flex-end">
                {!isRestricted && (
                  <Button
                    size="xs"
                    variant="default"
                    className="gts-btn-secondary"
                    leftSection={<IconSwords size={14} />}
                    onClick={handleOpenGameRequest}
                  >
                    {t('games.requestGameBtn')}
                  </Button>
                )}
                <ShareButton
                  url={`/${locale}/s/${club.slug}`}
                  title={`${club.name} — GameTableSync`}
                  text={
                    club.description ||
                    `${club.name}${club.address?.city ? ` (${club.address.city})` : ''} — GameTableSync`
                  }
                  label={tShare('shareBtn')}
                  copiedLabel={tShare('copiedLabel')}
                  mode="button"
                  size="xs"
                />
              </Group>
            </Stack>
          </Group>
        </Paper>

        {actionMsg && (
          <Alert
            className="gts-alert"
            data-tone="success"
            mb="lg"
            icon={<IconCheck size={18} />}
            withCloseButton
            onClose={() => setActionMsg(null)}
          >
            {actionMsg}
          </Alert>
        )}

        {/* =========================================================
            RESTRICTED VIEW (OUTPOST NON-MEMBERS OR PRIVATE PAGES)
           ========================================================= */}
        {isRestricted ? (
          <Paper p="xl" radius="md" className="gts-restricted-panel">
            <Stack align="center" gap="sm" py="lg">
              <IconLock size={36} className="gts-restricted-icon" />
              <Title order={3} className="gts-section-heading-lg">
                {club.restriction_reason === 'private'
                  ? t('restricted.privateTitle')
                  : t('restricted.clubOnlyTitle')}
              </Title>
              <Text size="sm" className="gts-text-muted" maw={520}>
                {club.restriction_reason === 'private'
                  ? t('restricted.privateDesc')
                  : t('restricted.clubOnlyDesc')}
              </Text>
            </Stack>
          </Paper>
        ) : (
          <Stack gap="xl" w="100%">
            {/* 0. LOCATION, CONTACT & GLOBAL OPENING HOURS ROW (Full width 2-col row) */}
            <SimpleGrid
              cols={{
                base: 1,
                md: club.is_virtual || (!club.opening_hours && !club.opening_hours_on_request) ? 1 : 2,
              }}
              spacing="xl"
            >
                <Paper p="lg" radius="md" className="gts-panel-card">
                  <Stack gap="sm">
                    <Text className="gts-section-heading">
                      {club.is_virtual ? t('contact.onlineSectionTitle') : t('contact.sectionTitle')}
                    </Text>

                    {!club.is_virtual &&
                      club.address &&
                      (club.address.street || club.address.city || club.address.postal_code) && (
                        <Group gap="xs" align="flex-start" wrap="nowrap">
                          <IconMapPin size={16} className="gts-section-icon gts-store-icon-offset" />
                          <Box>
                            {club.address.street && (
                              <Text size="xs" className="gts-text-heading">
                                {club.address.street}
                              </Text>
                            )}
                            <Text size="xs" className="gts-text-muted">
                              {club.address.postal_code} {club.address.city}{' '}
                              {club.address.country ? `(${club.address.country})` : ''}
                            </Text>
                          </Box>
                        </Group>
                      )}

                    {club.contact?.email && (
                      <Group gap="xs">
                        <IconMail size={16} className="gts-section-icon" />
                        <Text
                          size="xs"
                          component="a"
                          href={`mailto:${club.contact.email}`}
                          className="gts-link"
                        >
                          {club.contact.email}
                        </Text>
                      </Group>
                    )}

                    {club.contact?.phone && (
                      <Group gap="xs">
                        <IconPhone size={16} className="gts-section-icon" />
                        <Text size="xs" className="gts-text-secondary">
                          {club.contact.phone}
                        </Text>
                      </Group>
                    )}

                    {club.contact?.website_url && (
                      <Group gap="xs">
                        <IconWorld size={16} className="gts-section-icon" />
                        <Text
                          size="xs"
                          component="a"
                          href={club.contact.website_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="gts-link"
                        >
                          {t('contact.openWebsite')}
                        </Text>
                      </Group>
                    )}

                    <Group gap="xs" mt={4}>
                      {club.contact?.online_store_url && (
                        <Button
                          component="a"
                          href={club.contact.online_store_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          variant="default"
                          className="gts-btn-secondary"
                          size="xs"
                          leftSection={<IconShoppingBag size={14} />}
                        >
                          {t('contact.onlineShopBtn')}
                        </Button>
                      )}

                      {club.discord?.invite_url && (
                        <Button
                          component="a"
                          href={club.discord.invite_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          variant="default"
                          className="gts-btn-discord"
                          size="xs"
                          leftSection={<IconBrandDiscord size={15} />}
                        >
                          {t('contact.joinDiscordBtn')}
                        </Button>
                      )}
                    </Group>
                  </Stack>
                </Paper>

                {!club.is_virtual && (club.opening_hours || club.opening_hours_on_request) && (
                  <Paper p="lg" radius="md" className="gts-panel-card">
                    <Group gap="xs" mb="sm" justify="space-between" wrap="wrap">
                      <Group gap="xs">
                        <IconClock size={16} className="gts-section-icon" />
                        <Text className="gts-section-heading">{t('hours.sectionTitle')}</Text>
                      </Group>
                      {club.opening_hours_on_request && (
                        <Badge size="xs" variant="outline" className="gts-status-badge" data-tone="accent">
                          {t('hours.onRequestBadge')}
                        </Badge>
                      )}
                    </Group>

                    {club.opening_hours_on_request ? (
                      <Text size="sm" className="gts-text-secondary">
                        {t('hours.onRequestDesc')}
                      </Text>
                    ) : (
                      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
                        {(['0', '1', '2', '3', '4', '5', '6'] as const).map((dKey) => {
                          const cfg = club.opening_hours[dKey];
                          if (!cfg) return null;
                          return (
                            <Group key={dKey} justify="space-between" className="gts-store-hours-row">
                              <Text size="xs" fw={600} className="gts-text-secondary">
                                {t(`weekdays.${dKey}`)}
                              </Text>
                              <Text
                                size="xs"
                                className={cfg.is_open ? 'gts-text-body' : 'gts-text-muted'}
                              >
                                {cfg.is_open ? `${cfg.open} – ${cfg.close}` : t('hours.closed')}
                              </Text>
                            </Group>
                          );
                        })}
                      </SimpleGrid>
                    )}
                  </Paper>
                )}
              </SimpleGrid>

            {/* 1. GALLERIES (Rendered via GalleryShowcase from @gts/ui if pictures exist) */}
            {groupedGalleries.map((gal) => (
              <GalleryShowcase
                key={gal.name}
                images={gal.images}
                title={gal.name}
                height={420}
              />
            ))}

            {/* 1.5. TACTICAL TABLES & RESERVATION REQUESTS (TacticalTableGrid from @gts/ui) */}
            {tacticalTables.length > 0 && (
              <Paper p="lg" radius="md" className="gts-panel-card">
                <Stack gap="md">
                  <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                    <Group gap="xs">
                      <IconLayoutGrid size={20} className="gts-section-icon" />
                      <Title order={3} className="brand-logo gts-army-title">
                        {t('reservation.sectionTitle', { count: tacticalTables.length })}
                      </Title>
                    </Group>

                    <SegmentedControl
                      size="xs"
                      className="gts-segmented"
                      value={tableTimeMode}
                      onChange={(v) => setTableTimeMode(v as 'live' | 'schedule')}
                      data={[
                        { label: t('reservation.modeLive'), value: 'live' },
                        { label: t('reservation.modeSchedule'), value: 'schedule' },
                      ]}
                    />
                  </Group>

                  {tableTimeMode === 'schedule' && (
                    <Paper
                      component="form"
                      onSubmit={handleRequestTableReservation}
                      p="md"
                      radius="md"
                      className="gts-reservation-panel gts-form"
                    >
                      <Stack gap="sm">
                        {club.opening_hours_on_request && (
                          <Alert className="gts-alert" data-tone="info" icon={<IconClock size={16} />}>
                            {t('reservation.onRequestNotice')}
                          </Alert>
                        )}
                        <SimpleGrid
                          cols={{ base: 1, sm: 4 }}
                          spacing="sm"
                          className="gts-align-end"
                        >
                          <TextInput
                            label={t('reservation.dateLabel')}
                            type="date"
                            size="xs"
                            value={resDate}
                            onChange={(e) => setResDate(e.currentTarget.value)}
                          />
                          <TextInput
                            label={t('reservation.startTimeLabel')}
                            type="time"
                            size="xs"
                            value={resStartTime}
                            onChange={(e) => setResStartTime(e.currentTarget.value)}
                          />
                          <NumberInput
                            label={t('reservation.durationLabel')}
                            size="xs"
                            min={1}
                            max={10}
                            value={resDurationHours}
                            onChange={(v) => setResDurationHours(Number(v) || 3)}
                          />
                          <TextInput
                            label={t('reservation.systemLabel')}
                            size="xs"
                            placeholder={t('reservation.systemPlaceholder')}
                            value={resSystem}
                            onChange={(e) => setResSystem(e.currentTarget.value)}
                          />
                        </SimpleGrid>

                        <SimpleGrid
                          cols={{ base: 1, sm: 3 }}
                          spacing="sm"
                          className="gts-align-end"
                        >
                          <Select
                            label={t('reservation.selectTableLabel')}
                            size="xs"
                            placeholder={t('reservation.selectTablePlaceholder')}
                            value={resTableId}
                            onChange={setResTableId}
                            data={tacticalTables.map((tbl) => {
                              const statusLabel =
                                tbl.status === 'occupied'
                                  ? t('reservation.statusOccupied')
                                  : tbl.status === 'on_request'
                                    ? t('reservation.statusOnRequest')
                                    : tbl.status === 'offline'
                                      ? t('reservation.statusOffline')
                                      : t('reservation.statusFree');
                              return {
                                value: tbl.id,
                                label: `${tbl.name} (${statusLabel})`,
                                disabled: tbl.status === 'occupied' || tbl.status === 'offline',
                              };
                            })}
                          />
                          <TextInput
                            label={t('reservation.noteLabel')}
                            size="xs"
                            placeholder={t('reservation.notePlaceholder')}
                            value={resNote}
                            onChange={(e) => setResNote(e.currentTarget.value)}
                          />
                          <Button
                            type="submit"
                            size="xs"
                            variant="default"
                            className="gts-btn-primary"
                            disabled={!resTableId}
                            loading={resSubmitting}
                          >
                            {t('reservation.requestBtn')}
                          </Button>
                        </SimpleGrid>
                      </Stack>
                    </Paper>
                  )}

                  <TacticalTableGrid
                    tables={tacticalTables}
                    labels={tableStatusLabels}
                    onSelectTable={(tableId) => {
                      setTableTimeMode('schedule');
                      const clicked = tacticalTables.find((tbl) => tbl.id === tableId);
                      if (clicked && (clicked.status === 'free' || clicked.status === 'on_request')) {
                        setResTableId(tableId);
                      }
                    }}
                  />
                </Stack>
              </Paper>
            )}

            {/* 1.75. PICKUP GAMES & REQUEST A GAME AT THIS STORE / CLUB */}
            <Paper p="lg" radius="md" className="gts-panel-card">
              <Group justify="space-between" mb="md" wrap="wrap" gap="sm">
                <Group gap="xs">
                  <IconSwords size={20} className="gts-section-icon" />
                  <Title order={3} className="brand-logo gts-army-title">
                    {t('games.sectionTitle', { count: pickupGamesList.length })}
                  </Title>
                </Group>

                <Button
                  size="xs"
                  variant="default"
                  className="gts-btn-primary"
                  leftSection={<IconSwords size={14} />}
                  onClick={handleOpenGameRequest}
                >
                  {t('games.requestGameBtn')}
                </Button>
              </Group>

              {pickupGamesList.length === 0 ? (
                <Text size="xs" className="gts-empty-state">
                  {t('games.empty')}
                </Text>
              ) : (
                <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                  {pickupGamesList.map((g: any) => (
                    <Paper key={g.id} p="md" radius="md" className="gts-store-event-card">
                      <Stack justify="space-between" h="100%" gap="sm">
                        <div>
                          <Group gap={6} mb={6} wrap="wrap">
                            {g.start_time && (
                              <Badge
                                size="xs"
                                variant="outline"
                                className="gts-status-badge"
                                data-tone="accent"
                              >
                                {new Date(g.start_time).toLocaleString(locale, {
                                  dateStyle: 'medium',
                                  timeStyle: 'short',
                                })}
                              </Badge>
                            )}
                            <Badge
                              size="xs"
                              variant="outline"
                              className="gts-status-badge"
                              data-tone={
                                !g.is_approved
                                  ? 'warning'
                                  : g.status === 'Matched'
                                    ? 'success'
                                    : 'accent'
                              }
                            >
                              {!g.is_approved
                                ? t('games.statusPendingApproval')
                                : g.status === 'Matched'
                                  ? t('games.statusMatched')
                                  : t('games.statusOpen')}
                            </Badge>
                          </Group>

                          <Text fw={700} size="sm" className="gts-text-heading">
                            {g.system}
                            {g.points ? ` · ${g.points} PKT` : ''}
                          </Text>
                          <Text size="xs" className="gts-text-muted" mt={2}>
                            {g.format_type || '1v1'} · {g.creator_name} ({g.players_count}/{g.max_players})
                          </Text>
                          {g.description && (
                            <Text size="xs" className="gts-text-secondary" mt={4} lineClamp={2}>
                              {g.description}
                            </Text>
                          )}
                        </div>

                        <Group justify="flex-end">
                          <Button
                            size="xs"
                            variant="default"
                            className="gts-btn-secondary"
                            onClick={() => router.push(`/${locale}/games/match/${g.id}`)}
                          >
                            {t('games.viewGameBtn')}
                          </Button>
                        </Group>
                      </Stack>
                    </Paper>
                  ))}
                </SimpleGrid>
              )}
            </Paper>

            {/* 2. UPCOMING EVENTS */}
            <Paper p="lg" radius="md" className="gts-panel-card">
              <Group justify="space-between" mb="md">
                <Group gap="xs">
                  <IconCalendarEvent size={20} className="gts-section-icon" />
                  <Title order={3} className="brand-logo gts-army-title">
                    {t('events.sectionTitle', { count: club.events?.length || 0 })}
                  </Title>
                </Group>
              </Group>

              {(club.events || []).length === 0 ? (
                <Text size="xs" className="gts-empty-state">
                  {t('events.empty')}
                </Text>
              ) : (
                <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                  {club.events.map((ev: any) => (
                    <Paper key={ev.id} p="md" radius="md" className="gts-store-event-card">
                      <Stack justify="space-between" h="100%" gap="sm">
                        <div>
                          <Badge
                            size="xs"
                            variant="outline"
                            className="gts-status-badge"
                            data-tone="accent"
                            mb={4}
                          >
                            {new Date(ev.start_time).toLocaleString(locale, {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </Badge>
                          <Text fw={700} size="sm" className="gts-text-heading">
                            {ev.title}
                          </Text>
                          {ev.description && (
                            <Text size="xs" className="gts-text-muted" mt={4}>
                              {ev.description}
                            </Text>
                          )}
                        </div>

                        <Group justify="space-between" align="center">
                          <Text size="xs" className="gts-text-muted">
                            {t('events.attendeesCount', { count: ev.attendees_count })}
                          </Text>
                          <Button
                            size="xs"
                            variant="default"
                            className={ev.is_attending ? 'gts-btn-ghost' : 'gts-btn-primary'}
                            onClick={() => handleToggleEventAttendance(ev.id)}
                          >
                            {ev.is_attending ? t('events.leaveBtn') : t('events.attendBtn')}
                          </Button>
                        </Group>
                      </Stack>
                    </Paper>
                  ))}
                </SimpleGrid>
              )}
            </Paper>

            {/* 3. TOURNAMENTS (FULL WIDTH WITH EMBEDDED BRACKET / SWISS ANIMATIONS) */}
            <Paper p="lg" radius="md" className="gts-panel-card">
              <Group justify="space-between" mb="md" wrap="wrap">
                <Group gap="xs">
                  <IconTrophy size={20} className="gts-section-icon" />
                  <Title order={3} className="brand-logo gts-army-title">
                    {t('tournaments.sectionTitle', { count: tournamentsList.length })}
                  </Title>
                </Group>

                <Tabs
                  value={activeTourneyCategory}
                  onChange={(v) =>
                    setActiveTourneyCategory((v as 'tabletop' | 'tcg') || 'tabletop')
                  }
                  variant="pills"
                  className="gts-pill-tabs"
                  radius="md"
                >
                  <Tabs.List>
                    <Tabs.Tab value="tabletop" leftSection={<IconSwords size={14} />}>
                      {tTour('tabletop')}
                    </Tabs.Tab>
                    <Tabs.Tab value="tcg" leftSection={<IconCards size={14} />}>
                      {tTour('tcg')}
                    </Tabs.Tab>
                  </Tabs.List>
                </Tabs>
              </Group>

              {filteredTournaments.length === 0 ? (
                <Text size="xs" className="gts-empty-state">
                  {tTour('empty')}
                </Text>
              ) : (
                <Stack gap="lg">
                  {filteredTournaments.map((t: any) => (
                    <TournamentCard
                      key={t.id}
                      tournament={t}
                      isAuthenticated={Boolean(token)}
                      onRegisterClick={() => handleRegisterTournament(t.id)}
                      onViewDetails={() => setInspectedTourney(t)}
                    />
                  ))}
                </Stack>
              )}
            </Paper>

            {/* 4. NARRATIVE CAMPAIGNS (WARGAMING & RPG) */}
            <Paper p="lg" radius="md" className="gts-panel-card">
              <Group justify="space-between" mb="md" wrap="wrap">
                <Group gap="xs">
                  <IconCompass size={20} className="gts-section-icon" />
                  <Title order={3} className="brand-logo gts-army-title">
                    {tCamp('storeSectionTitle', { count: campaignsList.length })}
                  </Title>
                </Group>

                <Tabs
                  value={activeCampaignCategory}
                  onChange={(v) =>
                    setActiveCampaignCategory((v as 'wargaming' | 'rpg') || 'wargaming')
                  }
                  variant="pills"
                  className="gts-pill-tabs"
                  radius="md"
                >
                  <Tabs.List>
                    <Tabs.Tab value="wargaming" leftSection={<IconSwords size={14} />}>
                      {tCamp('wargaming')}
                    </Tabs.Tab>
                    <Tabs.Tab value="rpg" leftSection={<IconBook size={14} />}>
                      {tCamp('rpg')}
                    </Tabs.Tab>
                  </Tabs.List>
                </Tabs>
              </Group>

              {filteredCampaigns.length === 0 ? (
                <Text size="xs" className="gts-empty-state">
                  {tCamp('empty')}
                </Text>
              ) : (
                <Stack gap="lg">
                  {filteredCampaigns.map((c) => {
                    const joined = Boolean(
                      currentUserId &&
                        (c.participants || []).some((p) => String(p.user_id) === currentUserId)
                    );
                    return (
                      <CampaignCard
                        key={c.id}
                        campaign={c}
                        locale={locale}
                        isAuthenticated={Boolean(token)}
                        isParticipant={joined}
                        onJoinClick={(id) => handleToggleCampaign(id, true)}
                        onLeaveClick={(id) => handleToggleCampaign(id, false)}
                        onViewDetails={(id) => {
                          if (!token && !getAuthToken()) {
                            openLogin();
                            return;
                          }
                          router.push(`/${locale}/campaigns/${id}`);
                        }}
                        labels={{
                          statusRegistration: tCamp('card.statusRegistration'),
                          statusInProgress: tCamp('card.statusInProgress'),
                          statusCompleted: tCamp('card.statusCompleted'),
                          categoryWargaming: tCamp('wargaming'),
                          categoryRpg: tCamp('rpg'),
                          venueOnline: tCamp('card.venueOnline'),
                          venueInPerson: tCamp('card.venueInPerson'),
                          chapterProgress: String(tCamp.raw('card.chapterProgress')),
                          viewDetails: tCamp('card.viewDetails'),
                          joinCta: tCamp('card.joinCta'),
                          leaveCta: tCamp('card.leaveCta'),
                          fullCta: tCamp('card.fullCta'),
                        }}
                      />
                    );
                  })}
                </Stack>
              )}
            </Paper>

            {/* 5. SEASONAL LEAGUES (PICKUP GAME AGGREGATE + ELO + SEASON CHAMPION ACHIEVEMENT) */}
            <Paper p="lg" radius="md" className="gts-panel-card">
              <Group justify="space-between" mb="md" wrap="wrap">
                <Group gap="xs">
                  <IconMedal size={20} className="gts-section-icon" />
                  <Title order={3} className="brand-logo gts-army-title">
                    {tLeagues('storeSectionTitle', { count: (club.leagues || []).length })}
                  </Title>
                </Group>
              </Group>

              {(club.leagues || []).length === 0 ? (
                <Text size="xs" className="gts-empty-state">
                  {tLeagues('emptyStore')}
                </Text>
              ) : (
                <Stack gap="lg">
                  {(club.leagues as LeagueDto[]).map((lg) => (
                    <LeagueStandingsCard
                      key={lg.id}
                      league={lg}
                      locale={locale}
                      isAuthenticated={Boolean(token)}
                      busy={busyLeagueId === lg.id}
                      onJoin={(id) => handleToggleLeague(id, true)}
                      onLeave={(id) => handleToggleLeague(id, false)}
                      onRequireLogin={openLogin}
                      labels={{
                        statusActive: tLeagues('card.statusActive'),
                        statusUpcoming: tLeagues('card.statusUpcoming'),
                        statusCompleted: tLeagues('card.statusCompleted'),
                        allSystemsLabel: tLeagues('card.allSystemsLabel'),
                        daysLeftLabel: String(tLeagues.raw('card.daysLeftLabel')),
                        seasonEndedLabel: tLeagues('card.seasonEndedLabel'),
                        playersUnit: tLeagues('card.playersUnit'),
                        gamesUnit: tLeagues('card.gamesUnit'),
                        winnerBannerPrefix: tLeagues('card.winnerBannerPrefix'),
                        scoringHint: String(tLeagues.raw('card.scoringHint')),
                        joinBtn: tLeagues('card.joinBtn'),
                        leaveBtn: tLeagues('card.leaveBtn'),
                        loginToJoinBtn: tLeagues('card.loginToJoinBtn'),
                        emptyStandings: tLeagues('card.emptyStandings'),
                        colRank: tLeagues('card.colRank'),
                        colPlayer: tLeagues('card.colPlayer'),
                        colGames: tLeagues('card.colGames'),
                        colRecord: tLeagues('card.colRecord'),
                        colWinRate: tLeagues('card.colWinRate'),
                        colScore: tLeagues('card.colScore'),
                        colElo: tLeagues('card.colElo'),
                      }}
                    />
                  ))}
                </Stack>
              )}
            </Paper>
          </Stack>
        )}
      </Container>

      {/* ANIMATED TOURNAMENT BRACKET / SWISS MODAL */}
      <Modal
        opened={Boolean(inspectedTourney)}
        onClose={() => setInspectedTourney(null)}
        size="xl"
        data-gts-theme={themePreset}
        title={
          <Group gap="xs">
            <Text fw={700} className="brand-logo">
              {inspectedTourney?.name?.toUpperCase()}
            </Text>
            <Badge size="xs" variant="outline" className="gts-status-badge">
              {inspectedTourney?.pairing_system === 'ko' ? 'KO BRACKET' : 'SWISS'}
            </Badge>
          </Group>
        }
        classNames={{
          content: 'gts-modal-content',
          header: 'gts-modal-header',
          title: 'gts-modal-title',
        }}
      >
        {inspectedTourney && (
          <Stack gap="lg">
            {inspectedTourney.pairing_system === 'ko' ? (
              inspectedBracketRounds.length > 0 ? (
                <TournamentBracketGraphic rounds={inspectedBracketRounds} />
              ) : (
                <Text size="xs" className="gts-empty-state">
                  {t('tournaments.koNotDrawn')}
                </Text>
              )
            ) : inspectedSwissRounds.length > 0 ? (
              <SwissTournamentGraphic rounds={inspectedSwissRounds} />
            ) : (
              <Text size="xs" className="gts-empty-state">
                {t('tournaments.swissNotStarted')}
              </Text>
            )}

            {(inspectedTourney.standings || []).length > 0 && (
              <>
                <Divider
                  label={t('tournaments.standingsLabel')}
                  labelPosition="left"
                  className="gts-divider"
                />
                <TournamentStandingsTable standings={inspectedTourney.standings} />
              </>
            )}
          </Stack>
        )}
      </Modal>
      <CreateChallengeModal
        opened={gameModalOpen}
        onClose={() => setGameModalOpen(false)}
        clubs={[lockedClubForModal]}
        lockedClub={lockedClubForModal}
        initialDate={resDate}
        initialTime={resStartTime}
        initialDurationMin={(resDurationHours || 3) * 60}
        systemConfigs={systemConfigs}
        armyLists={armyLists}
        errorMsg={gameModalError}
        onClearError={() => setGameModalError(null)}
        onCreateChallenge={handleCreateStoreGame}
      />
    </Box>
  );
}