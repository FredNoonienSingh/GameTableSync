'use client';

import React, { useEffect, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { Avatar, Badge, Button, Group, Paper, Progress, Stack, Text } from '@mantine/core';
import {
  IconBook,
  IconBuilding,
  IconBuildingStore,
  IconChevronDown,
  IconClock,
  IconDeviceDesktop,
  IconLogin,
  IconLogout,
  IconMapPin,
  IconSwords,
  IconUsers,
} from '@tabler/icons-react';

import type { UICampaignJournalEntry } from './CampaignJournalPanel';

export interface UICampaignGangFighterSummary {
  id?: string;
  name: string;
  role: string;
  status: string;
  cost: number;
  xp: number;
  injuries?: string[];
  advancements?: string[];
  imageUrl?: string | null;
  backstory?: string;
}

export interface UICampaignGangSummary {
  id: string;
  name: string;
  house: string;
  rating: number;
  credits: number;
  reputation: number;
  territories_count: number;
  fighters?: UICampaignGangFighterSummary[];
}

export interface UICampaignCharacterSummary {
  id: string;
  name: string;
  system: string;
  role_or_class: string;
  level: number;
  hp_current: number;
  hp_max: number;
  defense_label: string;
  defense_value: number;
  resources?: Array<{ key: string; label: string; current: number; max: number }>;
}

export interface UICampaignForceSummary {
  id: string;
  kind: 'necromunda_gang' | 'wargaming_force' | 'army_list' | string;
  system: string;
  name: string;
  faction: string;
  rating: number;
  treasury: number;
  reputation: number;
  territories_count: number;
  units?: UICampaignGangFighterSummary[];
}

export interface UICampaignParticipant {
  id: string;
  user_id: string;
  display_name: string;
  avatar_url?: string | null;
  role: string;
  faction_or_character?: string | null;
  army_list_id?: string | null;
  army_list_name?: string | null;
  character_summary?: UICampaignCharacterSummary | null;
  gang_summary?: UICampaignGangSummary | null;
  force_summary?: UICampaignForceSummary | null;
}

export interface UICampaignSession {
  id: string;
  chapter_number: number;
  title: string;
  summary?: string | null;
  scheduled_at?: string | null;
  status: string;
}

export interface UICampaign {
  id: string;
  club_id?: string | null;
  archetype?: string;
  archetype_state?: Record<string, any>;
  club?: {
    id: string;
    name: string;
    slug: string;
    logo_url?: string | null;
    city?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  } | null;
  creator_name?: string | null;
  dm_id?: string | null;
  dm_name?: string | null;
  dm_avatar_url?: string | null;
  can_edit?: boolean;
  name: string;
  system: string;
  category: 'wargaming' | 'rpg' | string;
  campaign_type: string;
  setting?: string | null;
  description?: string | null;
  is_virtual?: boolean;
  max_players: number;
  current_chapter: number;
  total_chapters?: number | null;
  session_cadence?: string | null;
  status: 'Registration' | 'In Progress' | 'Completed' | string;
  start_date?: string | null;
  created_at?: string | null;
  participants_count: number;
  participants?: UICampaignParticipant[];
  sessions?: UICampaignSession[];
  journal_entries?: UICampaignJournalEntry[];
}

export interface CampaignCardLabels {
  statusRegistration: string;
  statusInProgress: string;
  statusCompleted: string;
  categoryWargaming: string;
  categoryRpg: string;
  venueOnline: string;
  venueInPerson: string;
  chapterProgress: string;
  viewDetails: string;
  joinCta: string;
  leaveCta: string;
  fullCta: string;
}

export interface CampaignCardProps {
  campaign: UICampaign;
  locale: string;
  isAuthenticated?: boolean;
  isParticipant?: boolean;
  distanceKm?: number | null;
  expandable?: boolean;
  defaultExpanded?: boolean;
  onJoinClick?: (campaignId: string) => void;
  onLeaveClick?: (campaignId: string) => void;
  onViewDetails?: (campaignId: string) => void;
  labels: CampaignCardLabels;
}

export function CampaignCard({
  campaign,
  locale,
  isAuthenticated = false,
  isParticipant = false,
  distanceKm,
  expandable = true,
  defaultExpanded = false,
  onJoinClick,
  onLeaveClick,
  onViewDetails,
  labels,
}: CampaignCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  useEffect(() => {
    setExpanded(defaultExpanded);
  }, [defaultExpanded]);

  const isExpanded = expandable ? expanded : true;
  const toggleExpanded = () => {
    if (!expandable) return;
    setExpanded((prev) => !prev);
  };
  const handleHeaderKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleExpanded();
    }
  };
  const startDate = campaign.start_date ? new Date(campaign.start_date) : null;
  const isFull = campaign.participants_count >= campaign.max_players;
  const isCompleted = campaign.status === 'Completed';
  const totalChapters = campaign.total_chapters || Math.max(campaign.current_chapter, 1);
  const progressPct = Math.min(100, Math.round((campaign.current_chapter / totalChapters) * 100));

  const statusLabel =
    campaign.status === 'Registration'
      ? labels.statusRegistration
      : campaign.status === 'In Progress'
        ? labels.statusInProgress
        : labels.statusCompleted;

  const formattedDate =
    startDate && !Number.isNaN(startDate.getTime())
      ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
          startDate
        )
      : '';

  const isRpg = campaign.category === 'rpg';
  const venueLabel = campaign.is_virtual
    ? campaign.club?.name
      ? `${campaign.club.name} (${labels.venueOnline})`
      : labels.venueOnline
    : campaign.club?.name || labels.venueInPerson;
  const distanceLabel =
    typeof distanceKm === 'number' && Number.isFinite(distanceKm)
      ? distanceKm < 1
        ? '< 1 km'
        : `${distanceKm.toFixed(1)} km`
      : null;

  return (
    <Paper
      radius="md"
      className="gts-game-row gts-tournament-card"
      data-category={isRpg ? 'tcg' : 'wargaming'}
      data-status={campaign.status}
      data-expandable={expandable ? 'true' : undefined}
      data-expanded={isExpanded ? 'true' : undefined}
    >
      {/* Clickable Collapsible Header Row */}
      <div
        role={expandable ? 'button' : undefined}
        tabIndex={expandable ? 0 : undefined}
        aria-expanded={expandable ? isExpanded : undefined}
        className="gts-game-row-header"
        onClick={toggleExpanded}
        onKeyDown={handleHeaderKeyDown}
      >
        {/* Col 1: Category Icon + Campaign Name + System & Status */}
        <Group gap="sm" wrap="nowrap" className="gts-game-row-system-col">
          <span className="gts-game-category-icon">
            {isRpg ? <IconBook size={18} /> : <IconSwords size={18} />}
          </span>
          <Stack gap={2} className="gts-grow">
            <Text className="brand-logo gts-game-row-system" title={campaign.name}>
              {campaign.name}
            </Text>
            <Group gap={6} wrap="wrap">
              <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                {campaign.system}
              </Badge>
              <Badge variant="outline" size="xs" className="brand-logo gts-game-badge">
                {statusLabel}
              </Badge>
            </Group>
          </Stack>
        </Group>

        {/* Col 2: Store/Club Logo + Venue + City + Distance + Players */}
        <Group gap="xs" wrap="nowrap" className="gts-game-row-venue-col">
          <Avatar
            src={!campaign.is_virtual && campaign.club?.logo_url ? campaign.club.logo_url : null}
            alt={venueLabel}
            size={34}
            radius="sm"
            className="gts-game-club-logo"
          >
            {campaign.is_virtual ? <IconDeviceDesktop size={16} /> : <IconBuilding size={16} />}
          </Avatar>
          <Stack gap={1} className="gts-grow">
            <Group gap={6} wrap="nowrap">
              <span className="gts-game-venue-name" title={venueLabel}>
                {venueLabel}
              </span>
              {distanceLabel && (
                <Badge size="xs" variant="outline" className="gts-game-distance-pill">
                  {distanceLabel}
                </Badge>
              )}
            </Group>
            <Group gap={8} wrap="nowrap">
              {!campaign.is_virtual && campaign.club?.city && (
                <Group gap={3} wrap="nowrap">
                  <IconMapPin size={11} className="gts-text-muted" />
                  <Text size="xs" className="gts-text-muted">
                    {campaign.club.city}
                  </Text>
                </Group>
              )}
              <Group gap={4} wrap="nowrap">
                <IconUsers size={12} className="gts-text-accent" />
                <Text size="xs" fw={700} className="gts-text-heading">
                  {campaign.participants_count} / {campaign.max_players}
                </Text>
              </Group>
            </Group>
          </Stack>
        </Group>

        {/* Col 3: Start Date & Time */}
        <Group gap={5} wrap="nowrap" className="gts-game-time gts-game-row-time-col">
          {formattedDate && (
            <>
              <IconClock size={14} />
              <span suppressHydrationWarning>{formattedDate}</span>
            </>
          )}
        </Group>

        {/* Col 4: Expand Chevron */}
        {expandable && (
          <IconChevronDown
            size={18}
            className="gts-game-expand-chevron gts-game-row-chevron"
            data-expanded={isExpanded ? 'true' : undefined}
          />
        )}
      </div>

      {/* Expanded Full Body */}
      {isExpanded && (
        <div className="gts-game-row-details">
          <Stack gap="sm">
            <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
              <Stack gap={6} className="gts-grow">
                <Group gap="xs" wrap="wrap">
                  <Badge variant="outline" size="xs" className="brand-logo gts-game-meta-tag">
                    {isRpg ? labels.categoryRpg : labels.categoryWargaming}
                  </Badge>
                  <Badge variant="outline" size="xs" className="brand-logo gts-game-meta-tag">
                    {campaign.campaign_type}
                  </Badge>
                  <Badge
                    variant="outline"
                    size="xs"
                    className="brand-logo gts-status-badge"
                    data-tone={campaign.is_virtual ? 'discord' : 'success'}
                  >
                    {campaign.is_virtual ? labels.venueOnline : labels.venueInPerson}
                  </Badge>
                  {campaign.setting && (
                    <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                      {campaign.setting}
                    </Badge>
                  )}
                  {campaign.session_cadence && (
                    <Badge variant="outline" size="xs" className="gts-status-badge">
                      {campaign.session_cadence}
                    </Badge>
                  )}
                  {campaign.dm_name && (
                    <Badge variant="outline" size="xs" className="gts-tier-badge">
                      DM: {campaign.dm_name}
                    </Badge>
                  )}
                  {campaign.club && (
                    <Button
                      component={Link}
                      href={`/${locale}/s/${campaign.club.slug}`}
                      variant="default"
                      size="compact-xs"
                      className="gts-feed-store-pill"
                      leftSection={
                        campaign.club.logo_url ? (
                          <Avatar
                            src={campaign.club.logo_url}
                            alt={campaign.club.name}
                            size={14}
                            radius="sm"
                          />
                        ) : (
                          <IconBuildingStore size={12} />
                        )
                      }
                    >
                      {campaign.club.name}
                    </Button>
                  )}
                </Group>

                {campaign.description && (
                  <Text size="sm" className="gts-feed-item-body">
                    {campaign.description}
                  </Text>
                )}
              </Stack>

              <Group gap="xs" wrap="wrap">
                {onViewDetails && (
                  <Button
                    size="xs"
                    variant="default"
                    className="brand-logo gts-tournament-secondary-btn"
                    leftSection={<IconBook size={14} />}
                    onClick={() => onViewDetails(campaign.id)}
                  >
                    {labels.viewDetails}
                  </Button>
                )}

                {isAuthenticated &&
                  !isCompleted &&
                  (isParticipant ? (
                    <Button
                      size="xs"
                      variant="default"
                      className="brand-logo gts-btn-danger"
                      leftSection={<IconLogout size={14} />}
                      onClick={() => onLeaveClick?.(campaign.id)}
                    >
                      {labels.leaveCta}
                    </Button>
                  ) : (
                    <Button
                      size="xs"
                      variant="default"
                      disabled={isFull}
                      leftSection={<IconLogin size={14} />}
                      className="brand-logo gts-game-cta-join"
                      onClick={() => onJoinClick?.(campaign.id)}
                    >
                      {isFull ? labels.fullCta : labels.joinCta}
                    </Button>
                  ))}
              </Group>
            </Group>

            {/* Chapter Progress Bar */}
            <Stack gap={4} mt={4}>
              <Group justify="space-between">
                <Text size="xs" className="gts-eyebrow">
                  {labels.chapterProgress
                    .replace('{current}', String(campaign.current_chapter))
                    .replace('{total}', String(totalChapters))}
                </Text>
                <Text size="xs" className="gts-text-muted">
                  {progressPct}%
                </Text>
              </Group>
              <Progress value={progressPct} size="sm" radius="xl" />
            </Stack>
          </Stack>
        </div>
      )}
    </Paper>
  );
}
