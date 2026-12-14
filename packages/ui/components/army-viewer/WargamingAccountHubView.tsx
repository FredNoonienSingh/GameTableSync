'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  Loader,
  Modal,
  Notification,
  Paper,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
  Title,
  Tooltip,
} from '@mantine/core';
import {
  IconAward,
  IconBook2,
  IconCheck,
  IconCoins,
  IconFileUpload,
  IconPlus,
  IconShield,
  IconSwords,
  IconTrash,
  IconUsers,
  IconX,
} from '@tabler/icons-react';
import type { SavedNecromundaGangSummary } from '../necromunda/types';
import type { SavedWargamingForceSummary } from '../wargaming-campaign/types';
import { ArmyListView } from './ArmyListView';
import type { ArmyMetadata } from './armyParser';

export interface WargamingRosterDetailPayload {
  metadata: ArmyMetadata;
  roster_data: unknown;
}

export interface SavedWargamingRosterSummary {
  id: string;
  name: string;
  system: string;
  faction?: string | null;
  detachment?: string | null;
  points: number;
  points_limit?: number | null;
  created_at?: string | null;
}

export interface WargamingAccountHubLabels {
  eyebrow: string;
  title: string;
  subtitle: string;
  allSystemsTab: string;
  otherSystemsTab: string;
  uploadTileTitle: string;
  uploadTileSubtitle: string;
  uploadingLabel: string;
  uploadSuccessToast: string;
  uploadErrorToast: string;
  deleteRosterBtn: string;
  deletedToast: string;
  pointsUnit: string;
  emptyHint: string;
  viewerModalTitle: string;
  viewerLoadingLabel: string;
  necromundaNewTileTitle?: string;
  necromundaNewTileSubtitle?: string;
  campaignForceNewTileTitle?: string;
  campaignForceNewTileSubtitle?: string;
  catalogBtnLabel?: string;
}

export interface WargamingAccountHubViewProps {
  rosters: SavedWargamingRosterSummary[];
  necromundaGangs?: SavedNecromundaGangSummary[];
  necromundaBasePath?: string;
  onDeleteNecromundaGang?: (gangId: string) => Promise<boolean>;
  campaignForces?: SavedWargamingForceSummary[];
  campaignStudioBasePath?: string;
  catalogHref?: string;
  onDeleteCampaignForce?: (forceId: string) => Promise<boolean>;
  onUploadRoster?: (file: File) => Promise<{ ok: boolean; msg?: string }>;
  onDeleteRoster?: (rosterId: string) => Promise<boolean>;
  onLoadRosterDetail?: (rosterId: string) => Promise<WargamingRosterDetailPayload | null>;
  initialSystem?: string;
  docsHref?: string;
  docsLabel?: string;
  labels: WargamingAccountHubLabels;
}

const PRIMARY_WARGAMING_TABS = [
  'Warhammer 40k',
  'Age of Sigmar',
  'Horus Heresy (30k)',
  'Kill Team',
  'The Old World',
  'Necromunda',
  'Blood Bowl',
  'Bolt Action',
  'Star Wars: Legion',
  'Marvel Crisis Protocol',
] as const;

function matchesSystemTab(system: string, tab: string): boolean {
  const s = (system || '').toLowerCase();
  if (tab === 'Warhammer 40k') return s.includes('40k') || s.includes('40,000') || s.includes('40000');
  if (tab === 'Necromunda') return s.includes('necromunda');
  if (tab === 'Age of Sigmar') return s.includes('sigmar') || s.includes('aos');
  if (tab === 'Horus Heresy (30k)') return s.includes('heresy') || s.includes('30k');
  if (tab === 'Kill Team') return s.includes('kill team');
  if (tab === 'The Old World') return s.includes('old world');
  if (tab === 'Blood Bowl') return s.includes('blood bowl');
  if (tab === 'Bolt Action') return s.includes('bolt action');
  if (tab === 'Star Wars: Legion') return s.includes('legion');
  if (tab === 'Marvel Crisis Protocol') return s.includes('crisis') || s.includes('marvel');
  return !PRIMARY_WARGAMING_TABS.some((known) => matchesSystemTab(system, known));
}

export function WargamingAccountHubView({
  rosters,
  necromundaGangs = [],
  necromundaBasePath,
  onDeleteNecromundaGang,
  campaignForces = [],
  campaignStudioBasePath,
  catalogHref,
  onDeleteCampaignForce,
  onUploadRoster,
  onDeleteRoster,
  onLoadRosterDetail,
  initialSystem = 'Warhammer 40k',
  docsHref,
  docsLabel,
  labels,
}: WargamingAccountHubViewProps) {
  const defaultTab = PRIMARY_WARGAMING_TABS.includes(
    initialSystem as (typeof PRIMARY_WARGAMING_TABS)[number]
  )
    ? initialSystem
    : 'Warhammer 40k';

  const [activeTab, setActiveTab] = useState<string>(defaultTab);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );
  const [viewingRoster, setViewingRoster] = useState<SavedWargamingRosterSummary | null>(null);
  const [viewerData, setViewerData] = useState<WargamingRosterDetailPayload | null>(null);
  const [viewerLoading, setViewerLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const nonNecroForces = useMemo(
    () => campaignForces.filter((f) => f.kind !== 'necromunda_gang'),
    [campaignForces]
  );

  const hasOtherItems = useMemo(
    () =>
      rosters.some((r) => matchesSystemTab(r.system, 'other')) ||
      nonNecroForces.some((f) => matchesSystemTab(f.system, 'other')),
    [rosters, nonNecroForces]
  );

  const visibleTabs = useMemo(
    () => (hasOtherItems ? [...PRIMARY_WARGAMING_TABS, 'other'] : [...PRIMARY_WARGAMING_TABS]),
    [hasOtherItems]
  );

  const isNecromunda = activeTab === 'Necromunda';

  const filteredRosters = useMemo(
    () => (isNecromunda ? [] : rosters.filter((r) => matchesSystemTab(r.system, activeTab))),
    [rosters, activeTab, isNecromunda]
  );

  const filteredForces = useMemo(
    () => (isNecromunda ? [] : nonNecroForces.filter((f) => matchesSystemTab(f.system, activeTab))),
    [nonNecroForces, activeTab, isNecromunda]
  );

  const activeItemsCount = isNecromunda
    ? necromundaGangs.length
    : filteredForces.length + filteredRosters.length;

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    if (!file || !onUploadRoster) return;
    setUploading(true);
    setFeedback(null);
    try {
      const res = await onUploadRoster(file);
      if (res.ok) {
        setFeedback({ kind: 'success', text: res.msg || labels.uploadSuccessToast });
      } else {
        setFeedback({ kind: 'error', text: res.msg || labels.uploadErrorToast });
      }
    } catch {
      setFeedback({ kind: 'error', text: labels.uploadErrorToast });
    } finally {
      setUploading(false);
      e.currentTarget.value = '';
    }
  };

  const handleOpenViewer = async (roster: SavedWargamingRosterSummary) => {
    if (!onLoadRosterDetail) return;
    setViewingRoster(roster);
    setViewerData(null);
    setViewerLoading(true);
    try {
      const detail = await onLoadRosterDetail(roster.id);
      setViewerData(detail || null);
    } catch {
      setViewerData(null);
    } finally {
      setViewerLoading(false);
    }
  };

  const handleDelete = async (rosterId: string) => {
    if (!onDeleteRoster) return;
    const ok = await onDeleteRoster(rosterId);
    if (ok) {
      setFeedback({ kind: 'success', text: labels.deletedToast });
    }
  };

  const getTabLabel = (tab: string) => (tab === 'other' ? labels.otherSystemsTab : tab);

  const targetStudioSystem = activeTab !== 'other' ? activeTab : 'Warhammer 40k';

  return (
    <Stack gap="md">
      <Paper p="lg" radius="md" className="gts-panel-card">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
          <Stack gap="xs">
            <Badge variant="outline" size="xs" className="gts-tier-badge">
              {labels.eyebrow}
            </Badge>
            <Title order={2}>{labels.title}</Title>
            <Text size="sm" c="dimmed">
              {labels.subtitle}
            </Text>
          </Stack>
          {docsHref && docsLabel && (
            <Button
              component="a"
              href={docsHref}
              target="_blank"
              rel="noopener noreferrer"
              size="xs"
              variant="default"
              className="gts-btn-ghost"
              leftSection={<IconBook2 size={14} />}
            >
              {docsLabel}
            </Button>
          )}
        </Group>
      </Paper>

      {feedback && (
        <Notification
          color={feedback.kind === 'success' ? 'teal' : 'red'}
          icon={feedback.kind === 'success' ? <IconCheck size={16} /> : <IconX size={16} />}
          onClose={() => setFeedback(null)}
          withBorder
        >
          {feedback.text}
        </Notification>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileSelected}
        hidden
      />

      <Tabs
        value={activeTab}
        onChange={(val) => val && setActiveTab(val)}
        variant="pills"
        radius="md"
        className="gts-scroll-tabs"
      >
        <Paper p="sm" radius="md" className="gts-panel-card" mb="md">
          <Tabs.List>
            {visibleTabs.map((tab) => {
              const count =
                tab === 'Necromunda'
                  ? necromundaGangs.length
                  : rosters.filter((r) => matchesSystemTab(r.system, tab)).length +
                    nonNecroForces.filter((f) => matchesSystemTab(f.system, tab)).length;
              return (
                <Tabs.Tab key={tab} value={tab} leftSection={<IconSwords size={14} />}>
                  <Group gap={6} wrap="nowrap">
                    <Text size="xs" fw={700}>
                      {getTabLabel(tab)}
                    </Text>
                    {count > 0 && (
                      <Badge size="xs" variant="light" color="brandBlue">
                        {count}
                      </Badge>
                    )}
                  </Group>
                </Tabs.Tab>
              );
            })}
          </Tabs.List>
        </Paper>

        {/* Focused Selected-Game Action Bar */}
        <Paper p="sm" radius="md" className="gts-panel-card" mb="md">
          <Group justify="space-between" align="center" wrap="wrap" gap="sm">
            <Group gap="xs">
              <Title order={4}>{getTabLabel(activeTab)}</Title>
              <Badge size="sm" variant="light" color="brandBlue" ff="monospace">
                {activeItemsCount}
              </Badge>
            </Group>

            <Group gap="xs" wrap="wrap">
              {isNecromunda && necromundaBasePath && (
                <Button
                  component="a"
                  href={necromundaBasePath}
                  size="xs"
                  color="brandBlue"
                  leftSection={<IconPlus size={14} />}
                >
                  {labels.necromundaNewTileTitle || ''}
                </Button>
              )}

              {!isNecromunda && campaignStudioBasePath && (
                <Button
                  component="a"
                  href={`${campaignStudioBasePath}?system=${encodeURIComponent(targetStudioSystem)}`}
                  size="xs"
                  color="brandBlue"
                  leftSection={<IconAward size={14} />}
                >
                  {labels.campaignForceNewTileTitle || ''}
                </Button>
              )}

              {!isNecromunda && onUploadRoster && (
                <Button
                  size="xs"
                  variant="default"
                  loading={uploading}
                  leftSection={<IconFileUpload size={14} />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploading ? labels.uploadingLabel : labels.uploadTileTitle}
                </Button>
              )}

              {catalogHref && labels.catalogBtnLabel && (
                <Button
                  component="a"
                  href={catalogHref}
                  size="xs"
                  variant="subtle"
                  leftSection={<IconShield size={14} />}
                >
                  {labels.catalogBtnLabel}
                </Button>
              )}
            </Group>
          </Group>
        </Paper>

        {/* Selected-Game Cards Only */}
        {activeItemsCount === 0 ? (
          <Paper p="lg" radius="md" className="gts-panel-card">
            <Text size="sm" c="dimmed">
              {labels.emptyHint}
            </Text>
          </Paper>
        ) : (
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
            {/* Necromunda Gangs (ONLY when Necromunda tab is active) */}
            {isNecromunda &&
              necromundaBasePath &&
              necromundaGangs.map((g) => (
                <Paper key={g.id} p="md" radius="md" className="gts-panel-card gts-deck-tile">
                  {onDeleteNecromundaGang && (
                    <Tooltip label={labels.deleteRosterBtn}>
                      <ActionIcon
                        size="sm"
                        variant="subtle"
                        color="red"
                        className="gts-deck-tile-delete"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onDeleteNecromundaGang(g.id);
                        }}
                        aria-label={labels.deleteRosterBtn}
                      >
                        <IconTrash size={14} />
                      </ActionIcon>
                    </Tooltip>
                  )}

                  <Box
                    component="a"
                    href={`${necromundaBasePath}?gangId=${encodeURIComponent(g.id)}`}
                    className="gts-deck-tile-link"
                  >
                    <Stack gap="sm" justify="space-between" className="gts-deck-tile-inner">
                      <Stack gap={6}>
                        <Group gap="xs" wrap="nowrap">
                          <IconUsers size={18} className="gts-text-accent" />
                          <Text fw={800} size="md" lineClamp={1}>
                            {g.name}
                          </Text>
                        </Group>
                        <Badge size="xs" variant="outline" color="cyan">
                          {g.house}
                        </Badge>
                      </Stack>

                      <Group gap="xs" wrap="wrap">
                        <Badge size="sm" variant="light" color="brandBlue" ff="monospace">
                          {g.rating} Cr
                        </Badge>
                        <Badge
                          size="sm"
                          variant="light"
                          color="yellow"
                          leftSection={<IconCoins size={12} />}
                          ff="monospace"
                        >
                          {g.credits} Cr
                        </Badge>
                      </Group>
                    </Stack>
                  </Box>
                </Paper>
              ))}

            {/* Campaign Forces for the Currently Selected System */}
            {!isNecromunda &&
              campaignStudioBasePath &&
              filteredForces.map((f) => (
                <Paper key={f.id} p="md" radius="md" className="gts-panel-card gts-deck-tile">
                  {onDeleteCampaignForce && (
                    <Tooltip label={labels.deleteRosterBtn}>
                      <ActionIcon
                        size="sm"
                        variant="subtle"
                        color="red"
                        className="gts-deck-tile-delete"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onDeleteCampaignForce(f.id);
                        }}
                        aria-label={labels.deleteRosterBtn}
                      >
                        <IconTrash size={14} />
                      </ActionIcon>
                    </Tooltip>
                  )}

                  <Box
                    component="a"
                    href={`${campaignStudioBasePath}?forceId=${encodeURIComponent(f.id)}`}
                    className="gts-deck-tile-link"
                  >
                    <Stack gap="sm" justify="space-between" className="gts-deck-tile-inner">
                      <Stack gap={6}>
                        <Group gap="xs" wrap="nowrap">
                          <IconAward size={18} className="gts-text-accent" />
                          <Text fw={800} size="md" lineClamp={1}>
                            {f.name}
                          </Text>
                        </Group>
                        {f.faction && (
                          <Badge size="xs" variant="outline" color="cyan">
                            {f.faction}
                          </Badge>
                        )}
                      </Stack>

                      <Group gap="xs" wrap="wrap">
                        <Badge size="sm" variant="light" color="brandBlue" ff="monospace">
                          {f.rating} {labels.pointsUnit}
                        </Badge>
                        {f.treasury > 0 && (
                          <Badge
                            size="sm"
                            variant="light"
                            color="yellow"
                            leftSection={<IconCoins size={12} />}
                            ff="monospace"
                          >
                            {f.treasury}
                          </Badge>
                        )}
                      </Group>
                    </Stack>
                  </Box>
                </Paper>
              ))}

            {/* Uploaded Army Lists for the Currently Selected System */}
            {!isNecromunda &&
              filteredRosters.map((roster) => {
                const overLimit =
                  roster.points_limit != null &&
                  roster.points_limit > 0 &&
                  roster.points > roster.points_limit;
                const ptsText = roster.points_limit
                  ? `${roster.points} / ${roster.points_limit} ${labels.pointsUnit}`
                  : `${roster.points} ${labels.pointsUnit}`;

                return (
                  <Paper
                    key={roster.id}
                    p="md"
                    radius="md"
                    className="gts-panel-card gts-deck-tile gts-clickable-pill"
                    onClick={() => handleOpenViewer(roster)}
                  >
                    {onDeleteRoster && (
                      <Tooltip label={labels.deleteRosterBtn}>
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          color="red"
                          className="gts-deck-tile-delete"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(roster.id);
                          }}
                          aria-label={labels.deleteRosterBtn}
                        >
                          <IconTrash size={14} />
                        </ActionIcon>
                      </Tooltip>
                    )}

                    <Stack gap="sm" justify="space-between" className="gts-deck-tile-inner">
                      <Stack gap={6}>
                        <Group gap="xs" wrap="nowrap">
                          <IconShield size={18} className="gts-text-accent" />
                          <Text fw={800} size="md" lineClamp={1}>
                            {roster.name}
                          </Text>
                        </Group>

                        {roster.faction && (
                          <Badge size="xs" variant="outline" color="cyan">
                            {roster.faction}
                          </Badge>
                        )}

                        {roster.detachment && (
                          <Text size="xs" c="dimmed" lineClamp={1}>
                            {roster.detachment}
                          </Text>
                        )}
                      </Stack>

                      <Group gap="xs" wrap="wrap">
                        <Badge
                          size="sm"
                          variant="light"
                          color={overLimit ? 'red' : 'teal'}
                          ff="monospace"
                        >
                          {ptsText}
                        </Badge>
                      </Group>
                    </Stack>
                  </Paper>
                );
              })}
          </SimpleGrid>
        )}
      </Tabs>

      {/* Full Interactive NewRecruit JSON Army Viewer Modal */}
      <Modal
        opened={Boolean(viewingRoster)}
        onClose={() => {
          setViewingRoster(null);
          setViewerData(null);
        }}
        title={
          viewingRoster ? `${viewingRoster.name} — ${viewingRoster.system}` : labels.viewerModalTitle
        }
        size="xl"
        centered
      >
        {viewerLoading ? (
          <Stack align="center" justify="center" py="xl" gap="xs">
            <Loader size="md" color="brandBlue" />
            <Text size="xs" c="dimmed">
              {labels.viewerLoadingLabel}
            </Text>
          </Stack>
        ) : viewerData ? (
          <ArmyListView data={viewerData} />
        ) : (
          <Text size="sm" c="dimmed">
            {labels.uploadErrorToast}
          </Text>
        )}
      </Modal>
    </Stack>
  );
}
