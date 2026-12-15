'use client';

import React, { useState } from 'react';
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Group,
  NumberInput,
  Paper,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core';
import {
  IconBrandDiscord,
  IconBuildingStore,
  IconCalendarClock,
  IconCheck,
  IconDeviceFloppy,
  IconPlayerPlay,
  IconRefresh,
  IconSend,
  IconSpeakerphone,
  IconSwords,
} from '@tabler/icons-react';

export interface AdminBlogScheduleItem {
  post_key: string;
  sort_order: number;
  audience_tone: 'b2b' | 'b2c' | string;
  publish_at: string | null;
  is_enabled: boolean;
  is_live: boolean;
  announcement_id: string | null;
  announced_at: string | null;
  announced_guild_count: number;
  locales: Record<string, { slug?: string; title?: string; summary?: string }>;
}

export interface AdminBlogScheduleSummary {
  total: number;
  live: number;
  scheduled: number;
  announced: number;
}

export interface AdminBlogScheduleLabels {
  headerTitle: string;
  headerSubtitle: string;
  refreshTooltip: string;
  statTotal: string;
  statLive: string;
  statScheduled: string;
  statAnnounced: string;
  cadenceTitle: string;
  cadenceSubtitle: string;
  liveCountLabel: string;
  intervalDaysLabel: string;
  applyCadenceBtn: string;
  processDueBtn: string;
  colOrder: string;
  colArticle: string;
  colStatus: string;
  colPublishAt: string;
  colEnabled: string;
  colBroadcast: string;
  colActions: string;
  statusLive: string;
  statusScheduled: string;
  statusPaused: string;
  announcedBadge: string;
  pendingBroadcastBadge: string;
  saveDateTooltip: string;
  publishNowTooltip: string;
  reannounceTooltip: string;
}

export interface AdminBlogScheduleManagerProps {
  locale: string;
  items: AdminBlogScheduleItem[];
  summary: AdminBlogScheduleSummary;
  busyKey?: string | null;
  statusNotice?: { tone: 'success' | 'danger' | 'info'; text: string } | null;
  onDismissNotice?: () => void;
  onRefresh: () => void;
  onUpdateItem: (
    postKey: string,
    patch: { publish_at?: string; is_enabled?: boolean }
  ) => Promise<void> | void;
  onPublishNow: (postKey: string) => Promise<void> | void;
  onAnnounceNow: (postKey: string) => Promise<void> | void;
  onApplyCadence: (opts: { live_count: number; interval_days: number }) => Promise<void> | void;
  onProcessDue: () => Promise<void> | void;
  labels: AdminBlogScheduleLabels;
}

function toDatetimeLocalValue(isoUtc: string | null): string {
  if (!isoUtc) return '';
  const d = new Date(isoUtc);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function localValueToIsoUtc(localVal: string): string | null {
  if (!localVal) return null;
  const d = new Date(localVal);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

export function AdminBlogScheduleManager({
  locale,
  items,
  summary,
  busyKey,
  statusNotice,
  onDismissNotice,
  onRefresh,
  onUpdateItem,
  onPublishNow,
  onAnnounceNow,
  onApplyCadence,
  onProcessDue,
  labels,
}: AdminBlogScheduleManagerProps) {
  const [draftDates, setDraftDates] = useState<Record<string, string>>({});
  const [liveCount, setLiveCount] = useState<number>(3);
  const [intervalDays, setIntervalDays] = useState<number>(7);

  const getDraftDate = (item: AdminBlogScheduleItem) =>
    draftDates[item.post_key] !== undefined
      ? draftDates[item.post_key]
      : toDatetimeLocalValue(item.publish_at);

  const getLocalizedTitle = (item: AdminBlogScheduleItem) => {
    const loc = item.locales?.[locale] || item.locales?.de || item.locales?.en;
    return loc?.title || item.post_key;
  };

  return (
    <Stack gap="lg" className="gts-full-width">
      {/* Header */}
      <Paper p="lg" radius="md" className="gts-panel-header">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Stack gap={4}>
            <Title order={2} className="brand-logo gts-army-title">
              {labels.headerTitle}
            </Title>
            <Text size="sm" className="gts-text-muted">
              {labels.headerSubtitle}
            </Text>
          </Stack>
          <Group gap="xs">
            <Button
              size="xs"
              variant="default"
              className="gts-btn-secondary"
              leftSection={<IconSpeakerphone size={15} />}
              loading={busyKey === '__process_due__'}
              onClick={() => onProcessDue()}
            >
              {labels.processDueBtn}
            </Button>
            <Tooltip label={labels.refreshTooltip}>
              <ActionIcon
                variant="default"
                size="lg"
                className="gts-btn-ghost"
                aria-label={labels.refreshTooltip}
                onClick={onRefresh}
              >
                <IconRefresh size={18} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Group>
      </Paper>

      {statusNotice && (
        <Alert
          className="gts-alert"
          data-tone={statusNotice.tone}
          withCloseButton={Boolean(onDismissNotice)}
          onClose={onDismissNotice}
          icon={<IconCheck size={16} />}
        >
          {statusNotice.text}
        </Alert>
      )}

      {/* KPI Summary */}
      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        <Paper p="md" radius="md" className="gts-panel-card">
          <Text size="xs" className="gts-text-muted">
            {labels.statTotal}
          </Text>
          <Text size="xl" fw={800} className="brand-logo gts-text-heading">
            {summary.total}
          </Text>
        </Paper>
        <Paper p="md" radius="md" className="gts-panel-card">
          <Text size="xs" className="gts-text-muted">
            {labels.statLive}
          </Text>
          <Text size="xl" fw={800} c="teal" className="brand-logo">
            {summary.live}
          </Text>
        </Paper>
        <Paper p="md" radius="md" className="gts-panel-card">
          <Text size="xs" className="gts-text-muted">
            {labels.statScheduled}
          </Text>
          <Text size="xl" fw={800} c="cyan" className="brand-logo">
            {summary.scheduled}
          </Text>
        </Paper>
        <Paper p="md" radius="md" className="gts-panel-card">
          <Text size="xs" className="gts-text-muted">
            {labels.statAnnounced}
          </Text>
          <Text size="xl" fw={800} c="brandBlue" className="brand-logo">
            {summary.announced}
          </Text>
        </Paper>
      </SimpleGrid>

      {/* Auto-Cadence Quick Scheduler */}
      <Paper p="md" radius="md" className="gts-panel-card">
        <Stack gap="sm">
          <Group gap="xs">
            <IconCalendarClock size={18} className="gts-text-accent" />
            <Text size="sm" fw={700} className="brand-logo gts-text-heading">
              {labels.cadenceTitle}
            </Text>
          </Group>
          <Text size="xs" className="gts-text-muted">
            {labels.cadenceSubtitle}
          </Text>
          <Group align="flex-end" gap="md" wrap="wrap">
            <NumberInput
              size="xs"
              label={labels.liveCountLabel}
              min={0}
              max={items.length || 50}
              value={liveCount}
              onChange={(v) => setLiveCount(typeof v === 'number' ? v : 3)}
              className="gts-input"
            />
            <NumberInput
              size="xs"
              label={labels.intervalDaysLabel}
              min={1}
              max={90}
              value={intervalDays}
              onChange={(v) => setIntervalDays(typeof v === 'number' ? v : 7)}
              className="gts-input"
            />
            <Button
              size="xs"
              variant="default"
              className="gts-btn-primary"
              loading={busyKey === '__cadence__'}
              onClick={() => onApplyCadence({ live_count: liveCount, interval_days: intervalDays })}
            >
              {labels.applyCadenceBtn}
            </Button>
          </Group>
        </Stack>
      </Paper>

      {/* Editable Schedule Table */}
      <Paper p="md" radius="md" className="gts-panel-card">
        <Table.ScrollContainer minWidth={920}>
          <Table verticalSpacing="sm" horizontalSpacing="sm" withRowBorders>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{labels.colOrder}</Table.Th>
                <Table.Th>{labels.colArticle}</Table.Th>
                <Table.Th>{labels.colStatus}</Table.Th>
                <Table.Th>{labels.colPublishAt}</Table.Th>
                <Table.Th ta="center">{labels.colEnabled}</Table.Th>
                <Table.Th>{labels.colBroadcast}</Table.Th>
                <Table.Th ta="right">{labels.colActions}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {items.map((item) => {
                const draftVal = getDraftDate(item);
                const originalVal = toDatetimeLocalValue(item.publish_at);
                const isDirty = draftVal !== originalVal && draftVal.length > 0;
                const isBusy = busyKey === item.post_key;

                const statusColor = !item.is_enabled
                  ? 'gray'
                  : item.is_live
                    ? 'teal'
                    : 'cyan';
                const statusText = !item.is_enabled
                  ? labels.statusPaused
                  : item.is_live
                    ? labels.statusLive
                    : labels.statusScheduled;

                return (
                  <Table.Tr key={item.post_key}>
                    <Table.Td>
                      <Badge size="xs" variant="outline" ff="monospace">
                        #{item.sort_order}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Group gap="xs" wrap="nowrap" align="flex-start">
                        <span
                          className="gts-blog-sigil-inline"
                          data-tone={item.audience_tone}
                          aria-hidden="true"
                        >
                          {item.audience_tone === 'b2b' ? (
                            <IconBuildingStore size={13} />
                          ) : (
                            <IconSwords size={13} />
                          )}
                        </span>
                        <Stack gap={2}>
                          <Text size="sm" fw={600} className="gts-text-heading" lineClamp={1}>
                            {getLocalizedTitle(item)}
                          </Text>
                          <Text size="xs" className="gts-text-muted" ff="monospace">
                            {item.post_key}
                          </Text>
                        </Stack>
                      </Group>
                    </Table.Td>
                    <Table.Td>
                      <Badge size="xs" variant="light" color={statusColor} className="brand-logo">
                        {statusText}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Group gap={6} wrap="nowrap">
                        <TextInput
                          type="datetime-local"
                          size="xs"
                          value={draftVal}
                          onChange={(e) => {
                            const val = e.currentTarget.value;
                            setDraftDates((prev) => ({ ...prev, [item.post_key]: val }));
                          }}
                          className="gts-input"
                        />
                        <Tooltip label={labels.saveDateTooltip}>
                          <ActionIcon
                            size="sm"
                            variant={isDirty ? 'filled' : 'default'}
                            color={isDirty ? 'brandBlue' : 'gray'}
                            disabled={!isDirty || isBusy}
                            loading={isBusy}
                            aria-label={labels.saveDateTooltip}
                            onClick={async () => {
                              const iso = localValueToIsoUtc(draftVal);
                              if (!iso) return;
                              await onUpdateItem(item.post_key, { publish_at: iso });
                              setDraftDates((prev) => {
                                const next = { ...prev };
                                delete next[item.post_key];
                                return next;
                              });
                            }}
                          >
                            <IconDeviceFloppy size={14} />
                          </ActionIcon>
                        </Tooltip>
                      </Group>
                    </Table.Td>
                    <Table.Td ta="center">
                      <Switch
                        size="xs"
                        checked={item.is_enabled}
                        disabled={isBusy}
                        onChange={(e) =>
                          onUpdateItem(item.post_key, { is_enabled: e.currentTarget.checked })
                        }
                      />
                    </Table.Td>
                    <Table.Td>
                      {item.announced_at ? (
                        <Badge
                          size="xs"
                          variant="light"
                          color="indigo"
                          leftSection={<IconBrandDiscord size={12} />}
                        >
                          {labels.announcedBadge.replace(
                            '{count}',
                            String(item.announced_guild_count)
                          )}
                        </Badge>
                      ) : (
                        <Badge size="xs" variant="outline" color="gray">
                          {labels.pendingBroadcastBadge}
                        </Badge>
                      )}
                    </Table.Td>
                    <Table.Td ta="right">
                      <Group gap={6} justify="flex-end" wrap="nowrap">
                        {!item.is_live && (
                          <Tooltip label={labels.publishNowTooltip}>
                            <ActionIcon
                              size="sm"
                              variant="light"
                              color="teal"
                              disabled={isBusy}
                              loading={isBusy}
                              aria-label={labels.publishNowTooltip}
                              onClick={() => onPublishNow(item.post_key)}
                            >
                              <IconPlayerPlay size={14} />
                            </ActionIcon>
                          </Tooltip>
                        )}
                        <Tooltip label={labels.reannounceTooltip}>
                          <ActionIcon
                            size="sm"
                            variant="light"
                            color="indigo"
                            disabled={isBusy}
                            loading={isBusy}
                            aria-label={labels.reannounceTooltip}
                            onClick={() => onAnnounceNow(item.post_key)}
                          >
                            <IconSend size={14} />
                          </ActionIcon>
                        </Tooltip>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>
    </Stack>
  );
}
