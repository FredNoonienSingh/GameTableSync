'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import {
  Box,
  Button,
  Container,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconArrowRight,
  IconLogin,
  IconShield,
  IconSwords,
  IconTrophy,
} from '@tabler/icons-react';
import {
  AnimatedBackground,
  AppHeader,
  BrandHeader,
  DashboardFeed,
  DashboardHub,
  Section,
  type DashboardFeedCounts,
  type DashboardFeedItem,
  type DashboardHubData,
  type FeedClubSummary,
  type FeedItemKind,
  type LeaderboardData,
} from '@gts/ui';
import { useAuth } from '../../context/AuthContext';

const FEED_BATCH_SIZE = 10;

export default function DashboardPage() {
  const t = useTranslations('App');
  const tFeed = useTranslations('DashboardFeed');
  const tHub = useTranslations('DashboardHub');
  const locale = useLocale();
  const { token, openLogin } = useAuth();

  const [hubData, setHubData] = useState<DashboardHubData | null>(null);
  const [loadingHub, setLoadingHub] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardData | null>(null);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
  const [leaderboardSystem, setLeaderboardSystem] = useState<string | null>(null);
  const [activeHubTab, setActiveHubTab] = useState<string>('feed');

  const [feedItems, setFeedItems] = useState<DashboardFeedItem[]>([]);
  const [connectedClubs, setConnectedClubs] = useState<FeedClubSummary[]>([]);
  const [counts, setCounts] = useState<DashboardFeedCounts | undefined>(undefined);
  const [activeKind, setActiveKind] = useState<'all' | FeedItemKind>('all');
  const [activeClubId, setActiveClubId] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const offsetRef = useRef(0);

  const fetchFeedBatch = useCallback(
    async (opts: { reset: boolean; kind: 'all' | FeedItemKind; clubId: string | null }) => {
      if (!token) return;
      const nextOffset = opts.reset ? 0 : offsetRef.current;
      if (opts.reset) {
        setLoadingFeed(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const params = new URLSearchParams({
          filter: opts.kind,
          limit: String(FEED_BATCH_SIZE),
          offset: String(nextOffset),
          locale,
        });
        if (opts.clubId) {
          params.set('club_id', opts.clubId);
        }

        const res = await fetch(`/api/feed?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;

        const data = await res.json();
        const incoming: DashboardFeedItem[] = Array.isArray(data.items) ? data.items : [];
        setConnectedClubs(Array.isArray(data.connected_clubs) ? data.connected_clubs : []);
        if (data.counts) setCounts(data.counts);
        setHasMore(Boolean(data.has_more));

        if (opts.reset) {
          setFeedItems(incoming);
          offsetRef.current = incoming.length;
        } else {
          setFeedItems((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            const merged = [...prev, ...incoming.filter((it) => !seen.has(it.id))];
            offsetRef.current = merged.length;
            return merged;
          });
        }
      } finally {
        if (opts.reset) {
          setLoadingFeed(false);
        } else {
          setLoadingMore(false);
        }
      }
    },
    [token]
  );

  useEffect(() => {
    if (token) {
      fetchFeedBatch({ reset: true, kind: activeKind, clubId: activeClubId });
    } else {
      setFeedItems([]);
      setConnectedClubs([]);
      setCounts(undefined);
      setHasMore(false);
      offsetRef.current = 0;
    }
  }, [token, activeKind, activeClubId, fetchFeedBatch]);

  useEffect(() => {
    if (!token) {
      setHubData(null);
      setLeaderboard(null);
      return;
    }
    let cancelled = false;
    setLoadingHub(true);
    fetch('/api/dashboard/hub', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setHubData(data);
      })
      .finally(() => {
        if (!cancelled) setLoadingHub(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    setLoadingLeaderboard(true);
    const qs = leaderboardSystem ? `?system=${encodeURIComponent(leaderboardSystem)}` : '';
    fetch(`/api/leaderboards${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setLeaderboard(data);
      })
      .finally(() => {
        if (!cancelled) setLoadingLeaderboard(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, leaderboardSystem]);

  const handleLoadMore = useCallback(() => {
    if (loadingFeed || loadingMore || !hasMore) return;
    fetchFeedBatch({ reset: false, kind: activeKind, clubId: activeClubId });
  }, [loadingFeed, loadingMore, hasMore, activeKind, activeClubId, fetchFeedBatch]);

  const handleRefresh = useCallback(() => {
    fetchFeedBatch({ reset: true, kind: activeKind, clubId: activeClubId });
  }, [activeKind, activeClubId, fetchFeedBatch]);

  return (
    <Box className={token ? 'gts-dashboard-root gts-dashboard-locked-vh' : 'gts-dashboard-root'}>
      <AnimatedBackground />
      <AppHeader locale={locale} />

      <Box component="main" className={token ? 'gts-shell-root gts-dashboard-locked-main' : 'gts-dashboard-main'}>
        {token ? (
          <DashboardFeed
            locale={locale}
            items={feedItems}
            connectedClubs={connectedClubs}
            counts={counts}
            activeKind={activeKind}
            activeClubId={activeClubId}
            onKindChange={(kind) => {
              setActiveKind(kind);
              setActiveHubTab('feed');
            }}
            onClubChange={(clubId) => {
              setActiveClubId(clubId);
              setActiveHubTab('feed');
            }}
            loading={loadingFeed}
            loadingMore={loadingMore}
            hasMore={hasMore}
            onLoadMore={handleLoadMore}
            withSidebar
            onRefresh={handleRefresh}
            labels={{
              title: tFeed('title'),
              subtitle: tFeed('subtitle'),
              refresh: tFeed('refresh'),
              mobileFilterLabel: tFeed('mobileFilterLabel'),
              allStores: tFeed('allStores'),
              filterAll: tFeed('filterAll'),
              filterAnnouncements: tFeed('filterAnnouncements'),
              filterEvents: tFeed('filterEvents'),
              filterTournaments: tFeed('filterTournaments'),
              filterCampaigns: tFeed('filterCampaigns'),
              filterGames: tFeed('filterGames'),
              kindAnnouncement: tFeed('kindAnnouncement'),
              kindGlobalAnnouncement: tFeed('kindGlobalAnnouncement'),
              kindEvent: tFeed('kindEvent'),
              kindTournament: tFeed('kindTournament'),
              kindCampaign: tFeed('kindCampaign'),
              kindGame: tFeed('kindGame'),
              pinnedBadge: tFeed('pinnedBadge'),
              connectedStoresLabel: tFeed('connectedStoresLabel'),
              noConnectedStores: tFeed('noConnectedStores'),
              discoverLocationsCta: tFeed('discoverLocationsCta'),
              emptyTitle: tFeed('emptyTitle'),
              emptySubtitle: tFeed('emptySubtitle'),
              openDetails: tFeed('openDetails'),
              quickGames: tFeed('quickGames'),
              quickTournaments: tFeed('quickTournaments'),
              quickLocations: tFeed('quickLocations'),
              attendeesLabel: tFeed('attendeesLabel'),
              playersLabel: tFeed('playersLabel'),
              pointsSuffix: tFeed('pointsSuffix'),
            }}
            contentWrapper={(feedNode) => (
              <DashboardHub
                locale={locale}
                hub={hubData}
                loadingHub={loadingHub}
                leaderboard={leaderboard}
                loadingLeaderboard={loadingLeaderboard}
                onSelectLeaderboardSystem={setLeaderboardSystem}
                activeTab={activeHubTab}
                onTabChange={setActiveHubTab}
                labels={{
                  tabFeed: tHub('tabFeed'),
                  tabPlayer: tHub('tabPlayer'),
                  tabLeaderboards: tHub('tabLeaderboards'),
                  tabClub: tHub('tabClub'),
                  tabShifts: tHub('tabShifts'),
                  tabJudge: tHub('tabJudge'),
                  tabDm: tHub('tabDm'),
                  eloTitle: tHub('eloTitle'),
                  eloEmpty: tHub('eloEmpty'),
                  rankLabel: tHub('rankLabel'),
                  matchesUnit: tHub('matchesUnit'),
                  myGamesTitle: tHub('myGamesTitle'),
                  myGamesEmpty: tHub('myGamesEmpty'),
                  myTournamentsTitle: tHub('myTournamentsTitle'),
                  myTournamentsEmpty: tHub('myTournamentsEmpty'),
                  myCampaignsTitle: tHub('myCampaignsTitle'),
                  myCampaignsEmpty: tHub('myCampaignsEmpty'),
                  onlineLabel: tHub('onlineLabel'),
                  browseGamesCta: tHub('browseGamesCta'),
                  leaderboardTitle: tHub('leaderboardTitle'),
                  leaderboardSystemLabel: tHub('leaderboardSystemLabel'),
                  leaderboardEmpty: tHub('leaderboardEmpty'),
                  yourRankPrefix: tHub('yourRankPrefix'),
                  colRank: tHub('colRank'),
                  colPlayer: tHub('colPlayer'),
                  colElo: tHub('colElo'),
                  colMatches: tHub('colMatches'),
                  clubSelectLabel: tHub('clubSelectLabel'),
                  openClubPanelCta: tHub('openClubPanelCta'),
                  kpiScheduledGames: tHub('kpiScheduledGames'),
                  kpiPendingReservations: tHub('kpiPendingReservations'),
                  kpiJoinRequests: tHub('kpiJoinRequests'),
                  kpiMembers: tHub('kpiMembers'),
                  clubScheduledGamesTitle: tHub('clubScheduledGamesTitle'),
                  clubScheduledGamesEmpty: tHub('clubScheduledGamesEmpty'),
                  clubEventsTitle: tHub('clubEventsTitle'),
                  clubEventsEmpty: tHub('clubEventsEmpty'),
                  clubTournamentsTitle: tHub('clubTournamentsTitle'),
                  clubTournamentsEmpty: tHub('clubTournamentsEmpty'),
                  clubRecentMembersTitle: tHub('clubRecentMembersTitle'),
                  clubRecentMembersEmpty: tHub('clubRecentMembersEmpty'),
                  attendeesUnit: tHub('attendeesUnit'),
                  shiftsTitle: tHub('shiftsTitle'),
                  shiftsEmpty: tHub('shiftsEmpty'),
                  weeklyHoursLabel: tHub('weeklyHoursLabel'),
                  openStaffPortalCta: tHub('openStaffPortalCta'),
                  judgeTournamentsTitle: tHub('judgeTournamentsTitle'),
                  judgeMatchesTitle: tHub('judgeMatchesTitle'),
                  judgeMatchesEmpty: tHub('judgeMatchesEmpty'),
                  openMatchesBadge: tHub('openMatchesBadge'),
                  disputedBadge: tHub('disputedBadge'),
                  manageTournamentsCta: tHub('manageTournamentsCta'),
                  dmCampaignsTitle: tHub('dmCampaignsTitle'),
                  dmCampaignsEmpty: tHub('dmCampaignsEmpty'),
                  openDmEditorCta: tHub('openDmEditorCta'),
                  chapterLabel: tHub('chapterLabel'),
                  nextSessionLabel: tHub('nextSessionLabel'),
                }}
                feedSlot={feedNode}
              />
            )}
          />
        ) : (
          <>
            <Section
              badge={t('home.landingBadge')}
              title={t('home.landingTitle')}
              description={t('home.landingSubtitle')}
              headerSlot={<BrandHeader />}
            >
              <Group justify="center" gap="md" mt="md" wrap="wrap">
                <Button
                  size="lg"
                  variant="default"
                  className="gts-btn-primary"
                  leftSection={<IconLogin size={18} />}
                  onClick={openLogin}
                >
                  {t('home.ctaSignIn')}
                </Button>
                <Button
                  component={Link}
                  href={`/${locale}/locations`}
                  size="lg"
                  variant="default"
                  className="gts-btn-secondary"
                  rightSection={<IconArrowRight size={18} />}
                >
                  {t('nav.locations')}
                </Button>
              </Group>
            </Section>

            <Container size="lg" pb={{ base: 48, md: 80 }}>
              <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="lg">
                <Paper p="xl" radius="md" className="gts-panel-card gts-dashboard-card">
                  <Stack gap="md">
                    <ThemeIcon size={48} radius="md" variant="default" className="gts-logo-fallback">
                      <IconSwords size={24} />
                    </ThemeIcon>
                    <Title order={3} className="gts-section-heading-lg">
                      {t('home.cardMatchmakingTitle')}
                    </Title>
                    <Text size="sm" className="gts-text-description">
                      {t('home.cardMatchmakingDesc')}
                    </Text>
                  </Stack>
                </Paper>
                <Paper p="xl" radius="md" className="gts-panel-card gts-dashboard-card">
                  <Stack gap="md">
                    <ThemeIcon size={48} radius="md" variant="default" className="gts-logo-fallback">
                      <IconTrophy size={24} />
                    </ThemeIcon>
                    <Title order={3} className="gts-section-heading-lg">
                      {t('home.cardTournamentsTitle')}
                    </Title>
                    <Text size="sm" className="gts-text-description">
                      {t('home.cardTournamentsDesc')}
                    </Text>
                  </Stack>
                </Paper>
                <Paper p="xl" radius="md" className="gts-panel-card gts-dashboard-card">
                  <Stack gap="md">
                    <ThemeIcon size={48} radius="md" variant="default" className="gts-logo-fallback">
                      <IconShield size={24} />
                    </ThemeIcon>
                    <Title order={3} className="gts-section-heading-lg">
                      {t('home.cardArmyViewerTitle')}
                    </Title>
                    <Text size="sm" className="gts-text-description">
                      {t('home.cardArmyViewerDesc')}
                    </Text>
                  </Stack>
                </Paper>
              </SimpleGrid>
            </Container>
          </>
        )}
      </Box>
    </Box>
  );
}
