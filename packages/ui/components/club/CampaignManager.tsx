'use client';

import React, { useState } from 'react';
import {
  ActionIcon,
  Alert,
  Autocomplete,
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
  IconAlertTriangle,
  IconBook,
  IconCheck,
  IconCompass,
  IconPlus,
  IconQrcode,
  IconTrash,
  IconUsers,
} from '@tabler/icons-react';
import type { UICampaign } from '../tournament/CampaignCard';

export interface CreateCampaignPayload {
  name: string;
  category: 'wargaming' | 'rpg';
  system: string;
  campaign_type: string;
  dm_identifier?: string;
  setting: string;
  session_cadence: string;
  max_players: number;
  total_chapters: number;
  start_date: string;
  description: string;
}

export interface AddCampaignSessionPayload {
  chapter_number: number;
  title: string;
  summary: string;
  scheduled_at: string;
}

export interface CampaignManagerLabels {
  formTitle: string;
  formSubtitle: string;
  nameLabel: string;
  namePlaceholder: string;
  categoryLabel: string;
  categoryWargaming: string;
  categoryRpg: string;
  systemLabel: string;
  systemPlaceholder: string;
  typeLabel: string;
  typePlaceholder: string;
  dmLabel?: string;
  dmPlaceholder?: string;
  settingLabel: string;
  settingPlaceholder: string;
  cadenceLabel: string;
  cadencePlaceholder: string;
  maxPlayersLabel: string;
  totalChaptersLabel: string;
  startDateLabel: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  createButton: string;
  listTitle: string;
  emptyList: string;
  statusRegistration: string;
  statusInProgress: string;
  statusCompleted: string;
  chapterProgress: string;
  advanceChapterCta: string;
  addSessionCta: string;
  cancelCta: string;
  sessionChapterLabel: string;
  sessionTitleLabel: string;
  sessionTitlePlaceholder: string;
  sessionSummaryLabel: string;
  sessionSummaryPlaceholder: string;
  sessionDateLabel: string;
  saveSessionCta: string;
  deleteTooltip: string;
  qrTooltip?: string;
}

export interface CampaignManagerProps {
  campaigns: UICampaign[];
  systemOptionsByCategory?: {
    wargaming: string[];
    rpg: string[];
  };
  dmSuggestions?: string[];
  canManage?: boolean;
  submitting?: boolean;
  statusBanner?: { type: 'success' | 'error'; msg: string } | null;
  onDismissBanner?: () => void;
  onCreate: (payload: CreateCampaignPayload) => Promise<boolean> | boolean;
  onUpdateStatus: (campaignId: string, status: string) => Promise<void> | void;
  onAdvanceChapter: (campaignId: string, nextChapter: number) => Promise<void> | void;
  onAddSession: (campaignId: string, payload: AddCampaignSessionPayload) => Promise<boolean> | boolean;
  onDelete: (campaignId: string) => Promise<void> | void;
  onOpenQr?: (campaign: UICampaign) => void;
  labels: CampaignManagerLabels;
}

export function CampaignManager({
  campaigns,
  systemOptionsByCategory,
  dmSuggestions = [],
  canManage = true,
  submitting = false,
  statusBanner = null,
  onDismissBanner,
  onCreate,
  onUpdateStatus,
  onAdvanceChapter,
  onAddSession,
  onDelete,
  onOpenQr,
  labels,
}: CampaignManagerProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<'wargaming' | 'rpg'>('wargaming');
  const [system, setSystem] = useState(
    systemOptionsByCategory?.wargaming?.[0] || 'Warhammer 40k'
  );
  const [campaignType, setCampaignType] = useState('Crusade');
  const [dmIdentifier, setDmIdentifier] = useState('');
  const [setting, setSetting] = useState('');
  const [sessionCadence, setSessionCadence] = useState('');
  const [maxPlayers, setMaxPlayers] = useState<number>(8);
  const [totalChapters, setTotalChapters] = useState<number>(6);
  const [startDate, setStartDate] = useState('');
  const [description, setDescription] = useState('');

  const availableSystems =
    category === 'rpg'
      ? systemOptionsByCategory?.rpg || ['Dungeons & Dragons 5e', 'Pathfinder 2e', 'Call of Cthulhu']
      : systemOptionsByCategory?.wargaming || ['Warhammer 40k', 'Age of Sigmar', 'Kill Team', 'Horus Heresy (30k)'];

  const handleCategoryChange = (nextCat: 'wargaming' | 'rpg') => {
    setCategory(nextCat);
    const nextList =
      nextCat === 'rpg'
        ? systemOptionsByCategory?.rpg || ['Dungeons & Dragons 5e', 'Pathfinder 2e', 'Call of Cthulhu']
        : systemOptionsByCategory?.wargaming || ['Warhammer 40k', 'Age of Sigmar', 'Kill Team', 'Horus Heresy (30k)'];
    if (!nextList.includes(system)) {
      setSystem(nextList[0] || '');
    }
    setCampaignType(nextCat === 'rpg' ? 'Story Arc' : 'Crusade');
  };

  const [sessionTargetId, setSessionTargetId] = useState<string | null>(null);
  const [sessChapter, setSessChapter] = useState<number>(1);
  const [sessTitle, setSessTitle] = useState('');
  const [sessSummary, setSessSummary] = useState('');
  const [sessDate, setSessDate] = useState('');

  const handleSubmitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !system.trim()) return;
    const ok = await onCreate({
      name: name.trim(),
      category,
      system: system.trim(),
      campaign_type: campaignType.trim() || 'Campaign',
      dm_identifier: dmIdentifier.trim() || undefined,
      setting: setting.trim(),
      session_cadence: sessionCadence.trim(),
      max_players: maxPlayers || 8,
      total_chapters: totalChapters || 6,
      start_date: startDate,
      description: description.trim(),
    });
    if (ok) {
      setName('');
      setDmIdentifier('');
      setSetting('');
      setSessionCadence('');
      setStartDate('');
      setDescription('');
    }
  };

  const openSessionComposer = (c: UICampaign) => {
    setSessionTargetId(c.id);
    setSessChapter((c.sessions?.length || 0) + 1);
    setSessTitle('');
    setSessSummary('');
    setSessDate('');
  };

  const handleSubmitSession = async (e: React.FormEvent, campaignId: string) => {
    e.preventDefault();
    if (!sessTitle.trim()) return;
    const ok = await onAddSession(campaignId, {
      chapter_number: sessChapter || 1,
      title: sessTitle.trim(),
      summary: sessSummary.trim(),
      scheduled_at: sessDate,
    });
    if (ok) {
      setSessionTargetId(null);
      setSessTitle('');
      setSessSummary('');
      setSessDate('');
    }
  };

  const statusOptions = [
    { value: 'Registration', label: labels.statusRegistration },
    { value: 'In Progress', label: labels.statusInProgress },
    { value: 'Completed', label: labels.statusCompleted },
  ];

  return (
    <Stack gap="lg">
      {statusBanner && (
        <Alert
          className="gts-alert"
          data-tone={statusBanner.type === 'success' ? 'success' : 'danger'}
          icon={statusBanner.type === 'success' ? <IconCheck size={18} /> : <IconAlertTriangle size={18} />}
          withCloseButton={Boolean(onDismissBanner)}
          onClose={onDismissBanner}
        >
          {statusBanner.msg}
        </Alert>
      )}

      {canManage && (
        <Paper p="lg" radius="md" className="gts-panel-card">
          <form onSubmit={handleSubmitCreate}>
            <Stack gap="md">
              <Stack gap={2}>
                <Group gap="xs">
                  <IconCompass size={18} className="gts-section-icon" />
                  <Title order={4} className="brand-logo gts-section-heading">
                    {labels.formTitle}
                  </Title>
                </Group>
                <Text size="xs" className="gts-text-muted">
                  {labels.formSubtitle}
                </Text>
              </Stack>

              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                <TextInput
                  label={labels.nameLabel}
                  placeholder={labels.namePlaceholder}
                  value={name}
                  onChange={(e) => setName(e.currentTarget.value)}
                  required
                  className="gts-input"
                />
                <Select
                  label={labels.categoryLabel}
                  value={category}
                  onChange={(v) => handleCategoryChange(v === 'rpg' ? 'rpg' : 'wargaming')}
                  data={[
                    { value: 'wargaming', label: labels.categoryWargaming },
                    { value: 'rpg', label: labels.categoryRpg },
                  ]}
                  className="gts-input"
                />
                <Select
                  label={labels.systemLabel}
                  placeholder={labels.systemPlaceholder}
                  data={availableSystems}
                  value={system}
                  onChange={(v) => v && setSystem(v)}
                  searchable
                  required
                  className="gts-input"
                />
                <Autocomplete
                  label={labels.dmLabel || 'DM / Campaign Master'}
                  placeholder={labels.dmPlaceholder || ''}
                  data={dmSuggestions}
                  value={dmIdentifier}
                  onChange={setDmIdentifier}
                  className="gts-input"
                />
                <TextInput
                  label={labels.typeLabel}
                  placeholder={labels.typePlaceholder}
                  value={campaignType}
                  onChange={(e) => setCampaignType(e.currentTarget.value)}
                  className="gts-input"
                />
                <TextInput
                  label={labels.settingLabel}
                  placeholder={labels.settingPlaceholder}
                  value={setting}
                  onChange={(e) => setSetting(e.currentTarget.value)}
                  className="gts-input"
                />
                <TextInput
                  label={labels.cadenceLabel}
                  placeholder={labels.cadencePlaceholder}
                  value={sessionCadence}
                  onChange={(e) => setSessionCadence(e.currentTarget.value)}
                  className="gts-input"
                />
                <NumberInput
                  label={labels.maxPlayersLabel}
                  min={2}
                  max={64}
                  value={maxPlayers}
                  onChange={(v) => setMaxPlayers(typeof v === 'number' ? v : 8)}
                  className="gts-input"
                />
                <NumberInput
                  label={labels.totalChaptersLabel}
                  min={1}
                  max={50}
                  value={totalChapters}
                  onChange={(v) => setTotalChapters(typeof v === 'number' ? v : 6)}
                  className="gts-input"
                />
                <TextInput
                  type="datetime-local"
                  label={labels.startDateLabel}
                  value={startDate}
                  onChange={(e) => setStartDate(e.currentTarget.value)}
                  className="gts-input"
                />
              </SimpleGrid>

              <Textarea
                label={labels.descriptionLabel}
                placeholder={labels.descriptionPlaceholder}
                minRows={3}
                value={description}
                onChange={(e) => setDescription(e.currentTarget.value)}
                className="gts-input"
              />

              <Group justify="flex-end">
                <Button
                  type="submit"
                  loading={submitting}
                  variant="default"
                  className="gts-btn-primary"
                  leftSection={<IconPlus size={16} />}
                >
                  {labels.createButton}
                </Button>
              </Group>
            </Stack>
          </form>
        </Paper>
      )}

      <Paper p="lg" radius="md" className="gts-panel-card">
        <Stack gap="md">
          <Group gap="xs">
            <IconBook size={18} className="gts-section-icon" />
            <Text className="gts-section-heading">
              {labels.listTitle} ({campaigns.length})
            </Text>
          </Group>

          {campaigns.length === 0 ? (
            <Box className="gts-empty-state">
              <Text size="sm" className="gts-text-muted">
                {labels.emptyList}
              </Text>
            </Box>
          ) : (
            <Stack gap="md">
              {campaigns.map((c) => {
                const total = c.total_chapters || Math.max(c.current_chapter, 1);
                const pct = Math.min(100, Math.round((c.current_chapter / total) * 100));
                const isComposingSession = sessionTargetId === c.id;

                return (
                  <Paper key={c.id} p="md" radius="md" className="gts-subcard-accent">
                    <Stack gap="sm">
                      <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
                        <Stack gap={4} className="gts-grow">
                          <Group gap="xs" wrap="wrap">
                            <Badge variant="outline" size="xs" className="brand-logo gts-game-meta-tag">
                              {c.category === 'rpg' ? labels.categoryRpg : labels.categoryWargaming}
                            </Badge>
                            <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                              {c.system}
                            </Badge>
                            <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                              {c.campaign_type}
                            </Badge>
                            {c.dm_name && (
                              <Badge variant="outline" size="xs" className="gts-tier-badge">
                                DM: {c.dm_name}
                              </Badge>
                            )}
                            <Group gap={4} ml={4}>
                              <IconUsers size={14} className="gts-text-accent" />
                              <Text size="xs" fw={600} className="gts-text-secondary">
                                {c.participants_count} / {c.max_players}
                              </Text>
                            </Group>
                          </Group>
                          <Title order={4} className="brand-logo gts-feed-item-title">
                            {c.name}
                          </Title>
                          {c.description && (
                            <Text size="xs" className="gts-text-muted">
                              {c.description}
                            </Text>
                          )}
                        </Stack>

                        {(canManage || onOpenQr) && (
                          <Group gap="xs" align="center" wrap="wrap">
                            {onOpenQr && (
                              <Tooltip label={labels.qrTooltip || 'QR-Code'}>
                                <ActionIcon
                                  variant="default"
                                  size="md"
                                  className="gts-icon-btn"
                                  aria-label={labels.qrTooltip || 'QR-Code'}
                                  onClick={() => onOpenQr(c)}
                                >
                                  <IconQrcode size={15} />
                                </ActionIcon>
                              </Tooltip>
                            )}
                            {canManage && (
                              <>
                                <Select
                                  size="xs"
                                  value={c.status}
                                  data={statusOptions}
                                  onChange={(val) => val && onUpdateStatus(c.id, val)}
                                  className="gts-input"
                                />
                                <Button
                                  size="xs"
                                  variant="default"
                                  className="gts-btn-ghost"
                                  disabled={c.current_chapter >= total}
                                  onClick={() => onAdvanceChapter(c.id, c.current_chapter + 1)}
                                >
                                  {labels.advanceChapterCta}
                                </Button>
                                <Button
                                  size="xs"
                                  variant="default"
                                  className="gts-btn-ghost"
                                  leftSection={<IconPlus size={14} />}
                                  onClick={() =>
                                    isComposingSession ? setSessionTargetId(null) : openSessionComposer(c)
                                  }
                                >
                                  {labels.addSessionCta}
                                </Button>
                                <Tooltip label={labels.deleteTooltip}>
                                  <ActionIcon
                                    variant="default"
                                    size="md"
                                    className="gts-btn-danger"
                                    aria-label={labels.deleteTooltip}
                                    onClick={() => onDelete(c.id)}
                                  >
                                    <IconTrash size={15} />
                                  </ActionIcon>
                                </Tooltip>
                              </>
                            )}
                          </Group>
                        )}
                      </Group>

                      <Stack gap={4}>
                        <Group justify="space-between">
                          <Text size="xs" className="gts-eyebrow">
                            {labels.chapterProgress
                              .replace('{current}', String(c.current_chapter))
                              .replace('{total}', String(total))}
                          </Text>
                          <Text size="xs" className="gts-text-muted">
                            {pct}%
                          </Text>
                        </Group>
                        <Progress value={pct} size="xs" radius="xl" />
                      </Stack>

                      {isComposingSession && (
                        <>
                          <Divider className="gts-divider" />
                          <form onSubmit={(e) => handleSubmitSession(e, c.id)}>
                            <Stack gap="sm">
                              <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
                                <NumberInput
                                  label={labels.sessionChapterLabel}
                                  min={1}
                                  value={sessChapter}
                                  onChange={(v) => setSessChapter(typeof v === 'number' ? v : 1)}
                                  className="gts-input"
                                />
                                <TextInput
                                  label={labels.sessionTitleLabel}
                                  placeholder={labels.sessionTitlePlaceholder}
                                  value={sessTitle}
                                  onChange={(e) => setSessTitle(e.currentTarget.value)}
                                  required
                                  className="gts-input"
                                />
                                <TextInput
                                  type="datetime-local"
                                  label={labels.sessionDateLabel}
                                  value={sessDate}
                                  onChange={(e) => setSessDate(e.currentTarget.value)}
                                  className="gts-input"
                                />
                              </SimpleGrid>
                              <Textarea
                                label={labels.sessionSummaryLabel}
                                placeholder={labels.sessionSummaryPlaceholder}
                                minRows={2}
                                value={sessSummary}
                                onChange={(e) => setSessSummary(e.currentTarget.value)}
                                className="gts-input"
                              />
                              <Group justify="flex-end" gap="xs">
                                <Button
                                  size="xs"
                                  variant="default"
                                  className="gts-btn-ghost"
                                  onClick={() => setSessionTargetId(null)}
                                >
                                  {labels.cancelCta}
                                </Button>
                                <Button
                                  type="submit"
                                  size="xs"
                                  variant="default"
                                  className="gts-btn-primary"
                                  loading={submitting}
                                >
                                  {labels.saveSessionCta}
                                </Button>
                              </Group>
                            </Stack>
                          </form>
                        </>
                      )}
                    </Stack>
                  </Paper>
                );
              })}
            </Stack>
          )}
        </Stack>
      </Paper>
    </Stack>
  );
}
