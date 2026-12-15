'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ActionIcon,
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Loader,
  NavLink,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconArrowRight,
  IconBuildingStore,
  IconCalendarEvent,
  IconClock,
  IconCompass,
  IconLayoutList,
  IconPinFilled,
  IconRefresh,
  IconSpeakerphone,
  IconSwords,
  IconTrophy,
  IconWorld,
} from '@tabler/icons-react';
import defaultPureLogo from '../../assets/gametablesync_pure.png';
import { SidebarShell } from '../shared/SidebarShell';
import { FeedTypeGraphic, type FeedGraphicKind } from './FeedTypeGraphic';
import { MirroredCommentsPanel, type CommentEntityType } from '../shared/MirroredCommentsPanel';

export type FeedItemKind = 'announcement' | 'event' | 'tournament' | 'campaign' | 'game';

export interface FeedClubSummary {
  id: string;
  name: string;
  slug: string;
  logo_url?: string | null;
}

export interface DashboardFeedCounts {
  all: number;
  announcement: number;
  event: number;
  tournament: number;
  campaign?: number;
  game: number;
}

export interface DashboardFeedItem {
  id: string;
  entity_id?: string;
  kind: FeedItemKind;
  is_global?: boolean;
  is_pinned?: boolean;
  title: string;
  summary?: string | null;
  image_url?: string | null;
  timestamp: string;
  event_time?: string | null;
  club?: FeedClubSummary | null;
  author_name?: string | null;
  meta?: Record<string, string | number | boolean | null | undefined>;
  href_path?: string | null;
}

export interface DashboardFeedLabels {
  title: string;
  subtitle?: string;
  refresh: string;
  mobileFilterLabel?: string;
  allStores?: string;
  kindAnnouncement: string;
  kindGlobalAnnouncement: string;
  kindEvent: string;
  kindTournament: string;
  kindCampaign?: string;
  kindGame: string;
  pinnedBadge: string;
  connectedStoresLabel: string;
  noConnectedStores: string;
  discoverLocationsCta: string;
  emptyTitle: string;
  emptySubtitle: string;
  openDetails: string;
  attendeesLabel: string;
  playersLabel: string;
  pointsSuffix: string;
  filterAll?: string;
  filterAnnouncements?: string;
  filterEvents?: string;
  filterTournaments?: string;
  filterCampaigns?: string;
  filterGames?: string;
  quickGames?: string;
  quickTournaments?: string;
  quickLocations?: string;
}

export interface DashboardFeedProps {
  locale: string;
  items: DashboardFeedItem[];
  connectedClubs: FeedClubSummary[];
  counts?: DashboardFeedCounts;
  activeKind?: 'all' | FeedItemKind;
  activeClubId?: string | null;
  onKindChange?: (kind: 'all' | FeedItemKind) => void;
  onClubChange?: (clubId: string | null) => void;
  loading?: boolean;
  loadingMore?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
  withSidebar?: boolean;
  onRefresh?: () => void;
  contentWrapper?: (feedNode: React.ReactNode) => React.ReactNode;
  labels: DashboardFeedLabels;
}

function formatDateTime(iso: string | null | undefined, locale: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function DashboardFeed({
  locale,
  items,
  connectedClubs,
  counts: externalCounts,
  activeKind: controlledKind,
  activeClubId: controlledClubId,
  onKindChange,
  onClubChange,
  loading = false,
  loadingMore = false,
  hasMore = false,
  onLoadMore,
  withSidebar = false,
  onRefresh,
  contentWrapper,
  labels,
}: DashboardFeedProps) {
  const [internalKind, setInternalKind] = useState<'all' | FeedItemKind>('all');
  const [internalClubId, setInternalClubId] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const isControlled = Boolean(onKindChange || onClubChange);
  const activeKind = controlledKind ?? internalKind;
  const activeClubId = controlledClubId !== undefined ? controlledClubId : internalClubId;

  const handleKindSelect = (next: 'all' | FeedItemKind) => {
    if (onKindChange) {
      onKindChange(next);
    } else {
      setInternalKind(next);
    }
    scrollContainerRef.current?.scrollTo({ top: 0 });
  };

  const handleClubSelect = (next: string | null) => {
    if (onClubChange) {
      onClubChange(next);
    } else {
      setInternalClubId(next);
    }
    scrollContainerRef.current?.scrollTo({ top: 0 });
  };

  // When uncontrolled (e.g. /dev preview), filter locally
  const visibleItems = useMemo(() => {
    if (isControlled) return items;
    let list = activeClubId ? items.filter((it) => it.club?.id === activeClubId) : items;
    if (activeKind !== 'all') {
      list = list.filter((it) => it.kind === activeKind);
    }
    return list;
  }, [items, isControlled, activeClubId, activeKind]);

  const counts: DashboardFeedCounts = useMemo(() => {
    if (externalCounts) return externalCounts;
    const base = activeClubId ? items.filter((it) => it.club?.id === activeClubId) : items;
    const res: DashboardFeedCounts = {
      all: base.length,
      announcement: 0,
      event: 0,
      tournament: 0,
      campaign: 0,
      game: 0,
    };
    for (const item of base) {
      res[item.kind] = (res[item.kind] || 0) + 1;
    }
    return res;
  }, [externalCounts, items, activeClubId]);

  // Seamless infinite scroll observer inside the scrollable feed container
  useEffect(() => {
    if (!onLoadMore || !hasMore || loading || loadingMore) return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore();
        }
      },
      {
        root: withSidebar ? scrollContainerRef.current : null,
        rootMargin: '240px',
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [onLoadMore, hasMore, loading, loadingMore, withSidebar, visibleItems.length]);

  const kindMeta = (item: DashboardFeedItem) => {
    if (item.kind === 'announcement') {
      return {
        label: item.is_global ? labels.kindGlobalAnnouncement : labels.kindAnnouncement,
        tone: item.is_global ? 'accent' : 'primary',
        icon: item.is_global ? <IconWorld size={16} /> : <IconSpeakerphone size={16} />,
      };
    }
    if (item.kind === 'event') {
      return {
        label: labels.kindEvent,
        tone: 'success',
        icon: <IconCalendarEvent size={16} />,
      };
    }
    if (item.kind === 'tournament') {
      return {
        label: labels.kindTournament,
        tone: 'gold',
        icon: <IconTrophy size={16} />,
      };
    }
    if (item.kind === 'campaign') {
      return {
        label: labels.kindCampaign || labels.kindTournament,
        tone: 'accent',
        icon: <IconCompass size={16} />,
      };
    }
    return {
      label: labels.kindGame,
      tone: 'primary',
      icon: <IconSwords size={16} />,
    };
  };

  const activeCount = counts[activeKind] ?? 0;

  const sidebarFilterContent = (
    <Stack gap="xs">
      <NavLink
        label={labels.filterAll || labels.title}
        leftSection={<IconLayoutList size={16} />}
        rightSection={
          <Badge variant="outline" size="xs" className="gts-game-meta-tag">
            {counts.all}
          </Badge>
        }
        active={activeKind === 'all'}
        onClick={() => handleKindSelect('all')}
        variant="light"
        className="gts-shell-navlink"
      />
      <NavLink
        label={labels.filterAnnouncements || labels.kindAnnouncement}
        leftSection={<IconSpeakerphone size={16} />}
        rightSection={
          <Badge variant="outline" size="xs" className="gts-game-meta-tag">
            {counts.announcement}
          </Badge>
        }
        active={activeKind === 'announcement'}
        onClick={() => handleKindSelect('announcement')}
        variant="light"
        className="gts-shell-navlink"
      />
      <NavLink
        label={labels.filterEvents || labels.kindEvent}
        leftSection={<IconCalendarEvent size={16} />}
        rightSection={
          <Badge variant="outline" size="xs" className="gts-game-meta-tag">
            {counts.event}
          </Badge>
        }
        active={activeKind === 'event'}
        onClick={() => handleKindSelect('event')}
        variant="light"
        className="gts-shell-navlink"
      />
      <NavLink
        label={labels.filterTournaments || labels.kindTournament}
        leftSection={<IconTrophy size={16} />}
        rightSection={
          <Badge variant="outline" size="xs" className="gts-game-meta-tag">
            {counts.tournament}
          </Badge>
        }
        active={activeKind === 'tournament'}
        onClick={() => handleKindSelect('tournament')}
        variant="light"
        className="gts-shell-navlink"
      />
      <NavLink
        label={labels.filterCampaigns || labels.kindCampaign || labels.kindTournament}
        leftSection={<IconCompass size={16} />}
        rightSection={
          <Badge variant="outline" size="xs" className="gts-game-meta-tag">
            {counts.campaign ?? 0}
          </Badge>
        }
        active={activeKind === 'campaign'}
        onClick={() => handleKindSelect('campaign')}
        variant="light"
        className="gts-shell-navlink"
      />
      <NavLink
        label={labels.filterGames || labels.kindGame}
        leftSection={<IconSwords size={16} />}
        rightSection={
          <Badge variant="outline" size="xs" className="gts-game-meta-tag">
            {counts.game}
          </Badge>
        }
        active={activeKind === 'game'}
        onClick={() => handleKindSelect('game')}
        variant="light"
        className="gts-shell-navlink"
      />

      <Divider my={6} className="gts-divider" />

      <Text size="xs" className="gts-eyebrow">
        {labels.connectedStoresLabel}
      </Text>

      {connectedClubs.length > 0 ? (
        <Stack gap={4}>
          <NavLink
            label={labels.allStores || labels.filterAll || labels.title}
            leftSection={<IconWorld size={16} />}
            active={activeClubId === null}
            onClick={() => handleClubSelect(null)}
            variant="light"
            className="gts-shell-navlink"
          />
          {connectedClubs.map((club) => (
            <NavLink
              key={club.id}
              label={club.name}
              leftSection={
                club.logo_url ? (
                  <Avatar src={club.logo_url} alt={club.name} size={18} radius="sm" />
                ) : (
                  <IconBuildingStore size={16} />
                )
              }
              active={activeClubId === club.id}
              onClick={() => handleClubSelect(activeClubId === club.id ? null : club.id)}
              variant="light"
              className="gts-shell-navlink"
            />
          ))}
        </Stack>
      ) : (
        <Stack gap="xs">
          <Text size="xs" className="gts-text-muted">
            {labels.noConnectedStores}
          </Text>
          <Button
            component={Link}
            href={`/${locale}/locations`}
            variant="default"
            size="xs"
            className="gts-btn-secondary"
            rightSection={<IconArrowRight size={13} />}
          >
            {labels.discoverLocationsCta}
          </Button>
        </Stack>
      )}
    </Stack>
  );

  const feedBody = (
    <Box className={withSidebar ? 'gts-feed-viewport' : 'gts-full-width'}>
      {/* Compact Header Row */}
      <Group justify="space-between" align="center" wrap="nowrap" gap="sm" className="gts-shrink-0">
        <Group gap="xs" align="center" wrap="wrap">
          <Title order={2} className="brand-logo gts-section-heading-lg">
            {labels.title}
          </Title>
          <Badge variant="outline" size="xs" className="gts-game-meta-tag">
            {activeCount}
          </Badge>
        </Group>
        {onRefresh && (
          <ActionIcon
            variant="default"
            size="md"
            className="gts-icon-btn"
            onClick={onRefresh}
            loading={loading}
            aria-label={labels.refresh}
            title={labels.refresh}
          >
            <IconRefresh size={16} />
          </ActionIcon>
        )}
      </Group>

      {/* Scrollable Feed Stream Container (seamless infinite scroll) */}
      <Box
        ref={scrollContainerRef}
        className={withSidebar ? 'gts-feed-scroll-container' : 'gts-full-width'}
      >
        {loading && visibleItems.length === 0 ? (
          <Paper p="xl" radius="md" className="gts-panel-card gts-feed-center-state">
            <Loader size="md" />
          </Paper>
        ) : visibleItems.length === 0 ? (
          <Paper p="lg" radius="md" className="gts-panel-card gts-empty-state">
            <Stack align="center" gap="xs">
              <Text fw={700} className="gts-text-heading">
                {labels.emptyTitle}
              </Text>
              <Text size="sm" className="gts-text-muted">
                {connectedClubs.length === 0 ? labels.noConnectedStores : labels.emptySubtitle}
              </Text>
              <Button
                component={Link}
                href={`/${locale}/locations`}
                variant="default"
                size="xs"
                mt="xs"
                className="gts-btn-primary"
                rightSection={<IconArrowRight size={14} />}
              >
                {labels.discoverLocationsCta}
              </Button>
            </Stack>
          </Paper>
        ) : (
          <Stack gap="md" className="gts-full-width">
            {visibleItems.map((item) => {
              const km = kindMeta(item);
              const displayTime = formatDateTime(item.event_time || item.timestamp, locale);
              const isExternalHref = Boolean(
                item.href_path && /^https?:\/\//i.test(item.href_path)
              );
              const targetHref = item.href_path
                ? isExternalHref
                  ? item.href_path
                  : `/${locale}${item.href_path}`
                : null;
              const clubInitials = item.club?.name
                ? item.club.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join('')
                    .toUpperCase()
                : '';

              return (
                <Paper
                  key={item.id}
                  p={0}
                  radius="md"
                  className="gts-panel-card gts-feed-card"
                  data-kind={item.kind}
                  data-global={item.is_global ? 'true' : undefined}
                  data-pinned={item.is_pinned ? 'true' : undefined}
                >
                  {/* Color-Coded Post Type Header Strip */}
                  <Box className="gts-feed-card-header">
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                      <Group gap="xs" wrap="wrap">
                        <span className="gts-feed-type-pill">
                          {km.icon}
                          <span>{km.label}</span>
                        </span>
                        {item.is_pinned && (
                          <Badge
                            variant="outline"
                            size="xs"
                            className="gts-status-badge"
                            data-tone="warning"
                            leftSection={<IconPinFilled size={11} />}
                          >
                            {labels.pinnedBadge}
                          </Badge>
                        )}
                      </Group>

                      {displayTime && (
                        <Group gap={5} wrap="nowrap" className="gts-feed-timestamp">
                          <IconClock size={13} />
                          <Text size="xs">{displayTime}</Text>
                        </Group>
                      )}
                    </Group>
                  </Box>

                  {/* Card Body: Source Logo + Title + Summary + Right Graphic + Image + Footer */}
                  <Stack gap="sm" p="md">
                    <Group justify="space-between" align="flex-start" wrap="nowrap" gap="md">
                      <Stack gap="sm" className="gts-grow">
                        {/* Source Identity Row (Admin GTS Logo or Club/Store Logo) */}
                        <Group gap="sm" wrap="nowrap" className="gts-feed-source-row">
                          {item.is_global ? (
                            <Box className="gts-feed-logo-frame gts-feed-logo-gts">
                              <img
                                src={defaultPureLogo.src}
                                alt="GameTableSync"
                                className="gts-feed-logo-img"
                              />
                            </Box>
                          ) : item.club ? (
                            <Link
                              href={`/${locale}/s/${item.club.slug}`}
                              className="gts-feed-logo-link"
                            >
                              {item.club.logo_url ? (
                                <Box className="gts-feed-logo-frame">
                                  <img
                                    src={item.club.logo_url}
                                    alt={item.club.name}
                                    className="gts-feed-logo-img"
                                  />
                                </Box>
                              ) : (
                                <Box className="gts-feed-logo-fallback brand-logo">
                                  {clubInitials || <IconBuildingStore size={18} />}
                                </Box>
                              )}
                            </Link>
                          ) : (
                            <ThemeIcon
                              size={38}
                              radius="md"
                              variant="default"
                              className="gts-feed-kind-icon"
                            >
                              {km.icon}
                            </ThemeIcon>
                          )}

                          <Stack gap={0} className="gts-grow">
                            {item.is_global ? (
                              <Text size="sm" fw={700} className="brand-logo gts-text-heading">
                                GameTableSync
                              </Text>
                            ) : item.club ? (
                              <Link
                                href={`/${locale}/s/${item.club.slug}`}
                                className="gts-feed-club-link"
                              >
                                <Text size="sm" fw={700} className="gts-text-heading" truncate="end">
                                  {item.club.name}
                                </Text>
                              </Link>
                            ) : item.author_name ? (
                              <Text size="sm" fw={700} className="gts-text-heading" truncate="end">
                                {item.author_name}
                              </Text>
                            ) : null}

                            {item.author_name && (item.is_global || item.club) && (
                              <Text size="xs" className="gts-text-muted" truncate="end">
                                {item.author_name}
                              </Text>
                            )}
                          </Stack>
                        </Group>

                        {/* Title & Summary */}
                        <Title order={3} className="gts-feed-item-title">
                          {item.title}
                        </Title>

                        {item.summary && (
                          <Text size="sm" className="gts-feed-item-body">
                            {item.summary}
                          </Text>
                        )}
                      </Stack>

                      {/* Small Post-Type Vector Graphic */}
                      <FeedTypeGraphic
                        kind={
                          (item.kind === 'announcement' && item.is_global
                            ? 'global'
                            : item.kind) as FeedGraphicKind
                        }
                      />
                    </Group>

                    {/* Optional Image */}
                    {item.image_url && (
                      <Box className="gts-feed-image-wrap">
                        <img src={item.image_url} alt={item.title} className="gts-feed-image" />
                      </Box>
                    )}

                    {/* Footer Badges & Action */}
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs" mt={2}>
                      <Group gap="xs" wrap="wrap">
                        {item.meta?.system && (
                          <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                            {String(item.meta.system)}
                          </Badge>
                        )}
                        {item.meta?.points && (
                          <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                            {String(item.meta.points)} {labels.pointsSuffix}
                          </Badge>
                        )}
                        {typeof item.meta?.attendees_count === 'number' && (
                          <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                            {item.meta.attendees_count} {labels.attendeesLabel}
                          </Badge>
                        )}
                        {typeof item.meta?.participants_count === 'number' && (
                          <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                            {item.meta.participants_count}
                            {item.meta.max_players ? ` / ${item.meta.max_players}` : ''}{' '}
                            {labels.playersLabel}
                          </Badge>
                        )}
                      </Group>

                      {targetHref &&
                        (isExternalHref ? (
                          <Button
                            component="a"
                            href={targetHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            variant="default"
                            size="compact-xs"
                            className="gts-btn-ghost"
                            rightSection={<IconArrowRight size={13} />}
                          >
                            {labels.openDetails}
                          </Button>
                        ) : (
                          <Button
                            component={Link}
                            href={targetHref}
                            variant="default"
                            size="compact-xs"
                            className="gts-btn-ghost"
                            rightSection={<IconArrowRight size={13} />}
                          >
                            {labels.openDetails}
                          </Button>
                        ))}
                    </Group>

                    {/* Bidirectional Discord-Mirrored Comments */}
                    <MirroredCommentsPanel
                      entityType={item.kind as CommentEntityType}
                      entityId={item.id.includes(':') ? item.id.split(':')[1] : item.id}
                    />
                  </Stack>
                </Paper>
              );
            })}

            {/* Infinite scroll sentinel */}
            <Box ref={sentinelRef} className="gts-feed-sentinel">
              {loadingMore && <Loader size="sm" />}
            </Box>
          </Stack>
        )}
      </Box>
    </Box>
  );

  if (withSidebar) {
    return (
      <SidebarShell
        title={labels.title}
        mobileMenuLabel={labels.mobileFilterLabel || labels.title}
        activePath={`/${locale}`}
        sidebarContent={sidebarFilterContent}
      >
        {contentWrapper ? contentWrapper(feedBody) : feedBody}
      </SidebarShell>
    );
  }

  return feedBody;
}
