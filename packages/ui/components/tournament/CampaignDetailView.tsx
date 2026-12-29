'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ActionIcon,
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  NumberInput,
  Paper,
  Progress,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core';
import {
  IconArrowLeft,
  IconBook,
  IconBuildingStore,
  IconCalendarEvent,
  IconCheck,
  IconClock,
  IconEdit,
  IconLogin,
  IconLogout,
  IconPlus,
  IconTrash,
  IconUsers,
} from '@tabler/icons-react';
import type { UICampaign } from './CampaignCard';
import { ShareButton } from '../shared/ShareButton';
import {
  CampaignArchetypePanel,
  type CampaignArchetypeLabels,
} from './CampaignArchetypePanel';
import {
  CampaignJournalPanel,
  type CampaignJournalLabels,
} from './CampaignJournalPanel';
import type { CampaignArchetype } from '../types';
import {
  WargamingCampaignRosterPanel,
  type WargamingCampaignRosterLabels,
  type WargamingCampaignRosterOption,
} from './WargamingCampaignRosterPanel';
import type { NecromundaCampaignRosterLabels } from '../necromunda/NecromundaCampaignRosterPanel';
import type { SavedNecromundaGangSummary } from '../necromunda/types';
import {
  RpgGmScreenPanel,
  type RpgGmScreenLabels,
} from '../rpg/RpgGmScreenPanel';
import type { SavedRpgCharacterSummary } from '../rpg/types';

export interface CampaignEditorUpdatePayload {
  name?: string;
  setting?: string;
  description?: string;
  session_cadence?: string;
  status?: string;
  current_chapter?: number;
  total_chapters?: number;
}

export interface CampaignEditorSessionPayload {
  chapter_number: number;
  title: string;
  summary: string;
  scheduled_at?: string;
}

export interface CampaignDetailLabels {
  backToCampaigns: string;
  statusRegistration: string;
  statusInProgress: string;
  statusCompleted: string;
  categoryWargaming: string;
  categoryRpg: string;
  venueOnline: string;
  venueInPerson: string;
  chapterProgress: string;
  joinCta: string;
  leaveCta: string;
  fullCta: string;
  chaptersTitle: string;
  chapterPrefix: string;
  sessionScheduled: string;
  sessionCompleted: string;
  noSessionsYet: string;
  rosterTitle: string;
  noPlayersYet: string;
  editorToggleOpen?: string;
  editorToggleClose?: string;
  editorTitle?: string;
  editorNameLabel?: string;
  editorSettingLabel?: string;
  editorCadenceLabel?: string;
  editorStatusLabel?: string;
  editorCurrentChapterLabel?: string;
  editorTotalChaptersLabel?: string;
  editorDescriptionLabel?: string;
  editorSaveCta?: string;
  editorAddSessionTitle?: string;
  editorSessionChapterLabel?: string;
  editorSessionTitleLabel?: string;
  editorSessionDateLabel?: string;
  editorSessionSummaryLabel?: string;
  editorAddSessionCta?: string;
  editorToggleStatusTooltip?: string;
  editorDeleteSessionTooltip?: string;
  shareLabel?: string;
  copiedLabel?: string;
}

export interface CampaignDetailViewProps {
  campaign: UICampaign;
  locale: string;
  isAuthenticated?: boolean;
  isParticipant?: boolean;
  canEdit?: boolean;
  editorSubmitting?: boolean;
  onJoinClick?: (campaignId: string) => void;
  onLeaveClick?: (campaignId: string) => void;
  onUpdateCampaign?: (campaignId: string, payload: CampaignEditorUpdatePayload) => Promise<boolean> | boolean;
  onAddSession?: (campaignId: string, payload: CampaignEditorSessionPayload) => Promise<boolean> | boolean;
  onToggleSessionStatus?: (campaignId: string, sessionId: string, nextStatus: 'Scheduled' | 'Completed') => Promise<void> | void;
  onDeleteSession?: (campaignId: string, sessionId: string) => Promise<void> | void;
  myRpgCharacters?: SavedRpgCharacterSummary[];
  myNecromundaGangs?: SavedNecromundaGangSummary[];
  myWargamingForces?: WargamingCampaignRosterOption[];
  myLinkedCharacterId?: string | null;
  onLinkMyCharacter?: (characterId: string | null) => Promise<void> | void;
  currentUserId?: string | null;
  onCreateJournalEntry?: (payload: {
    entry_type: 'gm_chronicle' | 'mission_log';
    chapter_number: number;
    title: string;
    body: string;
    image_url?: string | null;
  }) => Promise<boolean>;
  onDeleteJournalEntry?: (entryId: string) => Promise<void> | void;
  onSaveArchetypeState?: (payload: {
    archetype: CampaignArchetype;
    state_data: Record<string, any>;
  }) => Promise<boolean>;
  gmScreenLabels?: Partial<RpgGmScreenLabels>;
  necromundaRosterLabels?: Partial<NecromundaCampaignRosterLabels>;
  wargamingRosterLabels?: Partial<WargamingCampaignRosterLabels>;
  archetypeLabels?: Partial<CampaignArchetypeLabels>;
  journalLabels?: Partial<CampaignJournalLabels>;
  labels: CampaignDetailLabels;
}

export function CampaignDetailView({
  campaign,
  locale,
  isAuthenticated = false,
  isParticipant = false,
  canEdit = false,
  editorSubmitting = false,
  onJoinClick,
  onLeaveClick,
  onUpdateCampaign,
  onAddSession,
  onToggleSessionStatus,
  onDeleteSession,
  myRpgCharacters = [],
  myNecromundaGangs = [],
  myWargamingForces,
  myLinkedCharacterId = null,
  onLinkMyCharacter,
  currentUserId = null,
  onCreateJournalEntry,
  onDeleteJournalEntry,
  onSaveArchetypeState,
  gmScreenLabels,
  necromundaRosterLabels,
  wargamingRosterLabels,
  archetypeLabels,
  journalLabels,
  labels,
}: CampaignDetailViewProps) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editName, setEditName] = useState(campaign.name);
  const [editSetting, setEditSetting] = useState(campaign.setting || '');
  const [editCadence, setEditCadence] = useState(campaign.session_cadence || '');
  const [editStatus, setEditStatus] = useState(campaign.status);
  const [editCurrentChapter, setEditCurrentChapter] = useState(campaign.current_chapter);
  const [editTotalChapters, setEditTotalChapters] = useState(campaign.total_chapters || 6);
  const [editDescription, setEditDescription] = useState(campaign.description || '');

  const [newSessChapter, setNewSessChapter] = useState((campaign.sessions?.length || 0) + 1);
  const [newSessTitle, setNewSessTitle] = useState('');
  const [newSessDate, setNewSessDate] = useState('');
  const [newSessSummary, setNewSessSummary] = useState('');

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateCampaign) return;
    await onUpdateCampaign(campaign.id, {
      name: editName.trim(),
      setting: editSetting.trim(),
      session_cadence: editCadence.trim(),
      status: editStatus,
      current_chapter: editCurrentChapter,
      total_chapters: editTotalChapters,
      description: editDescription.trim(),
    });
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddSession || !newSessTitle.trim()) return;
    const ok = await onAddSession(campaign.id, {
      chapter_number: newSessChapter || 1,
      title: newSessTitle.trim(),
      summary: newSessSummary.trim(),
      scheduled_at: newSessDate || undefined,
    });
    if (ok) {
      setNewSessChapter((prev) => prev + 1);
      setNewSessTitle('');
      setNewSessDate('');
      setNewSessSummary('');
    }
  };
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

  const formatDate = (iso?: string | null) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(d);
  };

  const participants = campaign.participants || [];
  const sessions = campaign.sessions || [];

  return (
    <Stack gap="lg" className="gts-full-width">
      <Group justify="space-between" align="center" wrap="wrap" gap="sm">
        <Button
          component={Link}
          href={`/${locale}/campaigns`}
          variant="default"
          size="xs"
          className="gts-btn-ghost"
          leftSection={<IconArrowLeft size={14} />}
        >
          {labels.backToCampaigns}
        </Button>

        <Group gap="xs" wrap="wrap">
          {campaign.club && (
            <Button
              component={Link}
              href={`/${locale}/s/${campaign.club.slug}`}
              variant="default"
              size="xs"
              className="gts-feed-store-pill"
              leftSection={
                campaign.club.logo_url ? (
                  <Avatar src={campaign.club.logo_url} alt={campaign.club.name} size={16} radius="sm" />
                ) : (
                  <IconBuildingStore size={14} />
                )
              }
            >
              {campaign.club.name}
            </Button>
          )}
          <ShareButton
            url={`/${locale}/campaigns/${campaign.id}`}
            title={`${campaign.name} · ${campaign.system}`}
            text={`${campaign.name} (${campaign.system}${campaign.setting ? ` · ${campaign.setting}` : ''}${campaign.club?.name ? ` @ ${campaign.club.name}` : ''})`}
            label={labels.shareLabel || 'Share'}
            copiedLabel={labels.copiedLabel || 'Copied'}
            mode="button"
            size="xs"
          />
        </Group>
      </Group>

      <Box className="gts-tournament-detail-grid">
        {/* Main Column: Header + Chapter Log */}
        <Stack gap="lg" className="gts-tournament-detail-main">
          <Paper p="lg" radius="md" className="gts-panel-header">
            <Stack gap="sm">
              <div className="gts-game-header-bar">
                <Group gap="xs" wrap="wrap">
                  <Badge variant="outline" size="sm" className="brand-logo gts-game-badge">
                    {statusLabel}
                  </Badge>
                  <Badge variant="outline" size="xs" className="brand-logo gts-game-meta-tag">
                    {campaign.category === 'rpg' ? labels.categoryRpg : labels.categoryWargaming}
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
                </Group>

                {campaign.start_date && (
                  <Group gap={5} wrap="nowrap" className="gts-game-time">
                    <IconClock size={14} />
                    <span>{formatDate(campaign.start_date)}</span>
                  </Group>
                )}
              </div>

              <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
                <Stack gap={6} className="gts-grow">
                  <Title order={2} className="brand-logo gts-army-title">
                    {campaign.name}
                  </Title>
                  <Group gap="xs" wrap="wrap">
                    <Badge variant="outline" size="sm" className="gts-game-meta-tag">
                      {campaign.system}
                    </Badge>
                    {campaign.setting && (
                      <Badge variant="outline" size="sm" className="gts-game-meta-tag">
                        {campaign.setting}
                      </Badge>
                    )}
                    {campaign.session_cadence && (
                      <Badge variant="outline" size="sm" className="gts-status-badge">
                        {campaign.session_cadence}
                      </Badge>
                    )}
                    {campaign.dm_name && (
                      <Badge variant="outline" size="sm" className="gts-tier-badge">
                        DM: {campaign.dm_name}
                      </Badge>
                    )}
                  </Group>
                </Stack>

                <Group gap="xs" wrap="wrap">
                  {canEdit && onUpdateCampaign && (
                    <Button
                      size="sm"
                      variant="default"
                      className={editorOpen ? 'gts-btn-ghost' : 'gts-btn-primary'}
                      leftSection={<IconEdit size={15} />}
                      onClick={() => setEditorOpen((prev) => !prev)}
                    >
                      {editorOpen
                        ? labels.editorToggleClose || 'Close Editor'
                        : labels.editorToggleOpen || 'Campaign Editor'}
                    </Button>
                  )}

                  {isAuthenticated &&
                    !isCompleted &&
                    (isParticipant ? (
                      <Button
                        size="sm"
                        variant="default"
                        className="brand-logo gts-btn-danger"
                        leftSection={<IconLogout size={15} />}
                        onClick={() => onLeaveClick?.(campaign.id)}
                      >
                        {labels.leaveCta}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="default"
                        disabled={isFull}
                        leftSection={<IconLogin size={15} />}
                        className="brand-logo gts-game-cta-join"
                        onClick={() => onJoinClick?.(campaign.id)}
                      >
                        {isFull ? labels.fullCta : labels.joinCta}
                      </Button>
                    ))}
                </Group>
              </Group>

              {campaign.description && (
                <Text size="sm" className="gts-feed-item-body">
                  {campaign.description}
                </Text>
              )}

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
          </Paper>

          {/* DM Campaign Editor Panel (visible to assigned DM / Club Staff / AppAdmin) */}
          {canEdit && editorOpen && onUpdateCampaign && (
            <Paper p="lg" radius="md" className="gts-panel-card">
              <Stack gap="lg">
                <form onSubmit={handleSaveCampaign}>
                  <Stack gap="md">
                    <Group gap="xs">
                      <IconEdit size={18} className="gts-section-icon" />
                      <Text className="gts-section-heading">
                        {labels.editorTitle || 'DM CAMPAIGN EDITOR'}
                      </Text>
                    </Group>

                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                      <TextInput
                        label={labels.editorNameLabel || 'Name'}
                        value={editName}
                        onChange={(e) => setEditName(e.currentTarget.value)}
                        required
                        className="gts-input"
                      />
                      <Select
                        label={labels.editorStatusLabel || 'Status'}
                        value={editStatus}
                        onChange={(v) => v && setEditStatus(v)}
                        data={[
                          { value: 'Registration', label: labels.statusRegistration },
                          { value: 'In Progress', label: labels.statusInProgress },
                          { value: 'Completed', label: labels.statusCompleted },
                        ]}
                        className="gts-input"
                      />
                      <TextInput
                        label={labels.editorSettingLabel || 'Setting'}
                        value={editSetting}
                        onChange={(e) => setEditSetting(e.currentTarget.value)}
                        className="gts-input"
                      />
                      <TextInput
                        label={labels.editorCadenceLabel || 'Cadence'}
                        value={editCadence}
                        onChange={(e) => setEditCadence(e.currentTarget.value)}
                        className="gts-input"
                      />
                      <NumberInput
                        label={labels.editorCurrentChapterLabel || 'Current Chapter'}
                        min={1}
                        value={editCurrentChapter}
                        onChange={(v) => setEditCurrentChapter(typeof v === 'number' ? v : 1)}
                        className="gts-input"
                      />
                      <NumberInput
                        label={labels.editorTotalChaptersLabel || 'Total Chapters'}
                        min={1}
                        value={editTotalChapters}
                        onChange={(v) => setEditTotalChapters(typeof v === 'number' ? v : 6)}
                        className="gts-input"
                      />
                    </SimpleGrid>

                    <Textarea
                      label={labels.editorDescriptionLabel || 'Description'}
                      minRows={3}
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.currentTarget.value)}
                      className="gts-input"
                    />

                    <Group justify="flex-end">
                      <Button
                        type="submit"
                        size="xs"
                        loading={editorSubmitting}
                        variant="default"
                        className="gts-btn-primary"
                        leftSection={<IconCheck size={14} />}
                      >
                        {labels.editorSaveCta || 'Save'}
                      </Button>
                    </Group>
                  </Stack>
                </form>

                {onAddSession && (
                  <>
                    <Divider className="gts-divider" />
                    <form onSubmit={handleCreateSession}>
                      <Stack gap="sm">
                        <Text className="gts-section-heading">
                          {labels.editorAddSessionTitle || 'ADD CHAPTER SESSION'}
                        </Text>
                        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
                          <NumberInput
                            label={labels.editorSessionChapterLabel || 'Chapter #'}
                            min={1}
                            value={newSessChapter}
                            onChange={(v) => setNewSessChapter(typeof v === 'number' ? v : 1)}
                            className="gts-input"
                          />
                          <TextInput
                            label={labels.editorSessionTitleLabel || 'Session Title'}
                            value={newSessTitle}
                            onChange={(e) => setNewSessTitle(e.currentTarget.value)}
                            required
                            className="gts-input"
                          />
                          <TextInput
                            type="datetime-local"
                            label={labels.editorSessionDateLabel || 'Date'}
                            value={newSessDate}
                            onChange={(e) => setNewSessDate(e.currentTarget.value)}
                            className="gts-input"
                          />
                        </SimpleGrid>
                        <Textarea
                          label={labels.editorSessionSummaryLabel || 'Summary'}
                          minRows={2}
                          value={newSessSummary}
                          onChange={(e) => setNewSessSummary(e.currentTarget.value)}
                          className="gts-input"
                        />
                        <Group justify="flex-end">
                          <Button
                            type="submit"
                            size="xs"
                            loading={editorSubmitting}
                            variant="default"
                            className="gts-btn-primary"
                            leftSection={<IconPlus size={14} />}
                          >
                            {labels.editorAddSessionCta || 'Add Session'}
                          </Button>
                        </Group>
                      </Stack>
                    </form>
                  </>
                )}
              </Stack>
            </Paper>
          )}

          {/* Chapter / Session Log */}
          <Paper p="lg" radius="md" className="gts-panel-card">
            <Stack gap="md">
              <Group gap="xs">
                <IconBook size={18} className="gts-section-icon" />
                <Text className="gts-section-heading">
                  {labels.chaptersTitle} ({sessions.length})
                </Text>
              </Group>

              {sessions.length === 0 ? (
                <Box className="gts-empty-state">
                  <Text size="sm" className="gts-text-muted">
                    {labels.noSessionsYet}
                  </Text>
                </Box>
              ) : (
                <Stack gap="sm">
                  {sessions.map((s) => (
                    <Paper key={s.id} p="md" radius="md" className="gts-subcard-accent">
                      <Stack gap={6}>
                        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                          <Group gap="xs" wrap="wrap">
                            <Badge variant="outline" size="xs" className="brand-logo gts-game-badge">
                              {labels.chapterPrefix} {s.chapter_number}
                            </Badge>
                            <Badge
                              variant="outline"
                              size="xs"
                              className="gts-status-badge"
                              data-tone={s.status === 'Completed' ? 'success' : 'accent'}
                            >
                              {s.status === 'Completed'
                                ? labels.sessionCompleted
                                : labels.sessionScheduled}
                            </Badge>
                          </Group>
                          <Group gap="xs" wrap="nowrap">
                            {s.scheduled_at && (
                              <Group gap={4} wrap="nowrap" className="gts-text-muted">
                                <IconCalendarEvent size={13} />
                                <Text size="xs">{formatDate(s.scheduled_at)}</Text>
                              </Group>
                            )}
                            {canEdit && onToggleSessionStatus && (
                              <Tooltip label={labels.editorToggleStatusTooltip || 'Toggle status'}>
                                <ActionIcon
                                  size="sm"
                                  variant="default"
                                  className="gts-btn-ghost"
                                  aria-label={labels.editorToggleStatusTooltip || 'Toggle status'}
                                  onClick={() =>
                                    onToggleSessionStatus(
                                      campaign.id,
                                      s.id,
                                      s.status === 'Completed' ? 'Scheduled' : 'Completed'
                                    )
                                  }
                                >
                                  <IconCheck size={13} />
                                </ActionIcon>
                              </Tooltip>
                            )}
                            {canEdit && onDeleteSession && (
                              <Tooltip label={labels.editorDeleteSessionTooltip || 'Delete session'}>
                                <ActionIcon
                                  size="sm"
                                  variant="default"
                                  className="gts-btn-danger"
                                  aria-label={labels.editorDeleteSessionTooltip || 'Delete session'}
                                  onClick={() => onDeleteSession(campaign.id, s.id)}
                                >
                                  <IconTrash size={13} />
                                </ActionIcon>
                              </Tooltip>
                            )}
                          </Group>
                        </Group>

                        <Title order={4} className="gts-feed-item-title">
                          {s.title}
                        </Title>

                        {s.summary && (
                          <Text size="sm" className="gts-feed-item-body">
                            {s.summary}
                          </Text>
                        )}
                      </Stack>
                    </Paper>
                  ))}
                </Stack>
              )}
            </Stack>
          </Paper>
        </Stack>

        {/* Right Sidebar: Campaign Roster */}
        <Paper p="md" radius="md" className="gts-panel-card gts-tournament-elo-sidebar">
          <Stack gap="sm">
            <Group justify="space-between" align="center" wrap="nowrap">
              <Group gap="xs" wrap="nowrap">
                <IconUsers size={16} className="gts-section-icon" />
                <Text className="gts-section-heading">{labels.rosterTitle}</Text>
              </Group>
              <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                {participants.length} / {campaign.max_players}
              </Badge>
            </Group>

            <Divider className="gts-divider" />

            {participants.length === 0 ? (
              <Box className="gts-empty-state">
                <Text size="xs" className="gts-text-muted">
                  {labels.noPlayersYet}
                </Text>
              </Box>
            ) : (
              <Stack gap={6}>
                {participants.map((p) => {
                  const initials = (p.display_name || '?').slice(0, 2).toUpperCase();
                  return (
                    <Box key={p.id} className="gts-tournament-elo-row">
                      <Group gap="xs" wrap="wrap" justify="space-between" className="gts-full-width">
                        <Group gap="xs" wrap="nowrap" className="gts-grow">
                          <Avatar
                            src={p.avatar_url || undefined}
                            alt={p.display_name}
                            size={28}
                            radius="sm"
                            className={p.avatar_url ? 'gts-logo-frame' : 'gts-logo-fallback'}
                          >
                            {initials}
                          </Avatar>
                          <Stack gap={0} className="gts-grow">
                            <Text size="sm" fw={600} className="gts-text-heading">
                              {p.display_name}
                            </Text>
                            {p.faction_or_character && (
                              <Text size="xs" className="gts-text-muted">
                                {p.faction_or_character}
                              </Text>
                            )}
                          </Stack>
                        </Group>

                        <Badge variant="outline" size="xs" className="gts-game-meta-tag gts-shrink-0">
                          {p.role}
                        </Badge>
                      </Group>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Stack>
        </Paper>
      </Box>

      {/* Campaign Archetype Command Board (All 5 Archetypes: League Standings, Strategic Hex Map, Mission Tree, Party Quests, Threat Clock) */}
      <CampaignArchetypePanel
        category={campaign.category}
        system={campaign.system}
        archetype={campaign.archetype}
        archetypeState={campaign.archetype_state}
        participants={participants}
        canManage={canEdit}
        onSaveArchetypeState={onSaveArchetypeState}
        labels={archetypeLabels}
      />

      {/* RPG GM Screen, Party Vitals & Encounter Tracker */}
      {campaign.category === 'rpg' && (
        <RpgGmScreenPanel
          campaignSystem={campaign.system}
          participants={participants}
          canManage={canEdit}
          isParticipant={isParticipant}
          myCharacters={myRpgCharacters}
          myLinkedCharacterId={myLinkedCharacterId}
          onLinkMyCharacter={onLinkMyCharacter}
          labels={gmScreenLabels}
        />
      )}

      {/* Universal Wargaming Campaign Forces (Necromunda Gangs, 40K Crusade, AoS Path to Glory, Blood Bowl, Kill Team, etc.) */}
      {(campaign.category === 'wargaming' ||
        (campaign.system || '').toLowerCase().includes('necromunda') ||
        participants.some((p) => Boolean(p.force_summary || p.gang_summary))) && (
        <WargamingCampaignRosterPanel
          system={campaign.system}
          participants={participants}
          isParticipant={isParticipant}
          myForces={
            myWargamingForces ||
            myNecromundaGangs.map((g) => ({
              id: g.id,
              name: g.name,
              subtitle: `${g.house} • ${g.rating}`,
            }))
          }
          myLinkedForceId={myLinkedCharacterId}
          onLinkMyForce={onLinkMyCharacter}
          labels={{
            heading: wargamingRosterLabels?.heading || necromundaRosterLabels?.heading || '',
            linkForcePlaceholder:
              wargamingRosterLabels?.linkForcePlaceholder ||
              necromundaRosterLabels?.linkGangPlaceholder ||
              '',
            noForceLinked:
              wargamingRosterLabels?.noForceLinked ||
              necromundaRosterLabels?.noGangLinked ||
              '',
            xpLabel: wargamingRosterLabels?.xpLabel || necromundaRosterLabels?.xpLabel || 'XP',
            scarsLabel:
              wargamingRosterLabels?.scarsLabel || necromundaRosterLabels?.scarsLabel || '',
            ratingUnit: wargamingRosterLabels?.ratingUnit,
            treasuryUnit: wargamingRosterLabels?.treasuryUnit,
            reputationShort: wargamingRosterLabels?.reputationShort,
          }}
        />
      )}

      {/* Campaign Journal & Chronicle (GM Lore + Images + Player Mission Logs + Storybook View) */}
      <CampaignJournalPanel
        campaignName={campaign.name}
        currentChapter={campaign.current_chapter || 1}
        entries={campaign.journal_entries || []}
        canManage={canEdit}
        isParticipant={isParticipant}
        currentUserId={currentUserId}
        onCreateEntry={onCreateJournalEntry}
        onDeleteEntry={onDeleteJournalEntry}
        labels={journalLabels}
      />
    </Stack>
  );
}
