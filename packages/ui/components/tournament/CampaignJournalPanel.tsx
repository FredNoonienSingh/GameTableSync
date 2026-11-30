'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionIcon,
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Modal,
  NumberInput,
  Paper,
  SegmentedControl,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core';
import {
  IconBook2,
  IconCamera,
  IconDownload,
  IconFeather,
  IconPlus,
  IconTrash,
  IconX,
} from '@tabler/icons-react';
import { triggerFileDownload } from '../deckbuilder/deckExport';
import { compressImageToDataUrl } from '../../utils/image';

export interface UICampaignJournalEntry {
  id: string;
  author_id?: string | null;
  author_name: string;
  author_avatar_url?: string | null;
  entry_type: 'gm_chronicle' | 'mission_log' | string;
  chapter_number: number;
  title: string;
  body: string;
  image_url?: string | null;
  created_at?: string | null;
}

export interface CampaignJournalLabels {
  heading: string;
  readBookBtn: string;
  exportChronicleBtn: string;
  gmChronicleBadge: string;
  missionLogBadge: string;
  chapterPrefix: string;
  writeHeading: string;
  titlePlaceholder: string;
  bodyPlaceholder: string;
  uploadImageBtn: string;
  publishBtn: string;
  emptyHint: string;
  bookModalTitle: string;
}

export interface CampaignJournalPanelProps {
  campaignName: string;
  currentChapter: number;
  entries: UICampaignJournalEntry[];
  canManage: boolean;
  isParticipant: boolean;
  currentUserId?: string | null;
  onCreateEntry?: (payload: {
    entry_type: 'gm_chronicle' | 'mission_log';
    chapter_number: number;
    title: string;
    body: string;
    image_url?: string | null;
  }) => Promise<boolean>;
  onDeleteEntry?: (entryId: string) => Promise<void> | void;
  labels?: Partial<CampaignJournalLabels>;
}

export function CampaignJournalPanel({
  campaignName,
  currentChapter,
  entries,
  canManage,
  isParticipant,
  currentUserId,
  onCreateEntry,
  onDeleteEntry,
  labels,
}: CampaignJournalPanelProps) {
  const [entryType, setEntryType] = useState<'gm_chronicle' | 'mission_log'>(
    canManage ? 'gm_chronicle' : 'mission_log'
  );
  const [chapter, setChapter] = useState<number>(currentChapter || 1);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const l: CampaignJournalLabels = {
    heading: labels?.heading || 'Campaign Journal & Mission Logs',
    readBookBtn: labels?.readBookBtn || 'Read Full Chronicle',
    exportChronicleBtn: labels?.exportChronicleBtn || 'Export Chronicle (.md)',
    gmChronicleBadge: labels?.gmChronicleBadge || 'GM Chronicle',
    missionLogBadge: labels?.missionLogBadge || 'Mission Log',
    chapterPrefix: labels?.chapterPrefix || 'Chapter',
    writeHeading: labels?.writeHeading || 'Add Chronicle / Mission Log',
    titlePlaceholder: labels?.titlePlaceholder || 'Entry title (e.g. Ambush at Sump Dock 7)...',
    bodyPlaceholder:
      labels?.bodyPlaceholder ||
      'Write campaign lore, post-battle roleplay dispatch, or Underhive rumors...',
    uploadImageBtn: labels?.uploadImageBtn || 'Attach Image',
    publishBtn: labels?.publishBtn || 'Publish Entry',
    emptyHint:
      labels?.emptyHint ||
      'No journal entries yet. The GM can post campaign chronicles and players can log post-battle roleplay dispatches.',
    bookModalTitle: labels?.bookModalTitle || `${campaignName} — Campaign Chronicle`,
  };

  const canWrite = (canManage || isParticipant) && Boolean(onCreateEntry);

  const groupedByChapter = useMemo(() => {
    const map = new Map<number, UICampaignJournalEntry[]>();
    for (const e of entries) {
      const ch = e.chapter_number || 1;
      const list = map.get(ch) || [];
      list.push(e);
      map.set(ch, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [entries]);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 900, 0.78);
      setImageUrl(compressed);
    } catch {
      // ignore
    } finally {
      e.currentTarget.value = '';
    }
  };

  const handlePublish = async () => {
    if (!onCreateEntry || !title.trim() || !body.trim()) return;
    setSubmitting(true);
    try {
      const ok = await onCreateEntry({
        entry_type: canManage ? entryType : 'mission_log',
        chapter_number: chapter,
        title: title.trim(),
        body: body.trim(),
        image_url: imageUrl,
      });
      if (ok) {
        setTitle('');
        setBody('');
        setImageUrl(null);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportMarkdown = () => {
    const lines: string[] = [`# ${l.bookModalTitle}`, ''];
    for (const [chNum, list] of groupedByChapter) {
      lines.push(`## ${l.chapterPrefix} ${chNum}`, '');
      for (const e of list) {
        const tag = e.entry_type === 'gm_chronicle' ? l.gmChronicleBadge : l.missionLogBadge;
        lines.push(`### [${tag}] ${e.title}`);
        lines.push(`*${e.author_name}${e.created_at ? ` • ${e.created_at.slice(0, 10)}` : ''}*`, '');
        lines.push(e.body, '');
      }
    }
    const safe = campaignName.toLowerCase().replace(/[^a-z0-9\-_]+/g, '_');
    triggerFileDownload(`${safe || 'campaign'}_chronicle.md`, lines.join('\n'), 'text/markdown;charset=utf-8');
  };

  return (
    <Paper p="lg" radius="md" className="gts-panel-card">
      <Stack gap="md">
        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
          <Group gap="xs">
            <IconBook2 size={20} className="gts-text-accent" />
            <Title order={4}>{l.heading}</Title>
            <Badge size="xs" variant="light" color="brandBlue" ff="monospace">
              {entries.length}
            </Badge>
          </Group>

          <Group gap="xs" wrap="wrap">
            <Button
              size="xs"
              variant="light"
              color="cyan"
              leftSection={<IconBook2 size={14} />}
              disabled={entries.length === 0}
              onClick={() => setBookOpen(true)}
            >
              {l.readBookBtn}
            </Button>
            <Button
              size="xs"
              variant="default"
              leftSection={<IconDownload size={14} />}
              disabled={entries.length === 0}
              onClick={handleExportMarkdown}
            >
              {l.exportChronicleBtn}
            </Button>
          </Group>
        </Group>

        {/* Compose Form for GM & Campaign Players */}
        {canWrite && (
          <Paper p="sm" radius="sm" className="gts-rpg-vital-card">
            <Stack gap="xs">
              <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                <Group gap="xs">
                  <IconFeather size={15} className="gts-text-accent" />
                  <Text size="xs" fw={800} tt="uppercase">
                    {l.writeHeading}
                  </Text>
                </Group>

                <Group gap="xs" wrap="wrap">
                  {canManage && (
                    <SegmentedControl
                      size="xs"
                      value={entryType}
                      onChange={(v) => setEntryType(v as 'gm_chronicle' | 'mission_log')}
                      data={[
                        { value: 'gm_chronicle', label: l.gmChronicleBadge },
                        { value: 'mission_log', label: l.missionLogBadge },
                      ]}
                    />
                  )}
                  <NumberInput
                    size="xs"
                    prefix={`${l.chapterPrefix} `}
                    min={1}
                    max={99}
                    value={chapter}
                    onChange={(v) => setChapter(typeof v === 'number' ? v : 1)}
                    className="gts-rpg-level-input"
                  />
                </Group>
              </Group>

              <TextInput
                size="xs"
                placeholder={l.titlePlaceholder}
                value={title}
                onChange={(e) => setTitle(e.currentTarget.value)}
              />

              <Textarea
                size="xs"
                minRows={3}
                maxRows={8}
                autosize
                placeholder={l.bodyPlaceholder}
                value={body}
                onChange={(e) => setBody(e.currentTarget.value)}
              />

              {imageUrl && (
                <Box className="gts-journal-preview-wrap">
                  <img src={imageUrl} alt={l.uploadImageBtn} className="gts-journal-entry-img" />
                  <ActionIcon
                    size="xs"
                    color="red"
                    variant="filled"
                    className="gts-journal-preview-remove"
                    onClick={() => setImageUrl(null)}
                  >
                    <IconX size={12} />
                  </ActionIcon>
                </Box>
              )}

              <Group justify="space-between" align="center">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handleImagePick}
                />
                <Button
                  size="xs"
                  variant="default"
                  leftSection={<IconCamera size={14} />}
                  onClick={() => fileRef.current?.click()}
                >
                  {l.uploadImageBtn}
                </Button>

                <Button
                  size="xs"
                  color="brandBlue"
                  loading={submitting}
                  disabled={!title.trim() || !body.trim()}
                  leftSection={<IconPlus size={14} />}
                  onClick={handlePublish}
                >
                  {l.publishBtn}
                </Button>
              </Group>
            </Stack>
          </Paper>
        )}

        {/* Journal Feed */}
        {entries.length === 0 ? (
          <Text size="xs" c="dimmed">
            {l.emptyHint}
          </Text>
        ) : (
          <Stack gap="sm">
            {entries.map((entry) => {
              const isGm = entry.entry_type === 'gm_chronicle';
              const canDelete =
                Boolean(onDeleteEntry) &&
                (canManage || (currentUserId && String(entry.author_id) === String(currentUserId)));

              return (
                <Paper key={entry.id} p="sm" radius="sm" className="gts-rpg-vital-card">
                  <Stack gap="xs">
                    <Group justify="space-between" align="flex-start" wrap="nowrap">
                      <Group gap="xs" wrap="wrap">
                        <Badge size="xs" variant="filled" color={isGm ? 'orange' : 'brandBlue'}>
                          {isGm ? l.gmChronicleBadge : l.missionLogBadge}
                        </Badge>
                        <Badge size="xs" variant="outline" color="cyan" ff="monospace">
                          {l.chapterPrefix} {entry.chapter_number}
                        </Badge>
                        <Text size="sm" fw={800}>
                          {entry.title}
                        </Text>
                      </Group>

                      {canDelete && (
                        <ActionIcon
                          size="xs"
                          variant="subtle"
                          color="red"
                          onClick={() => onDeleteEntry?.(entry.id)}
                        >
                          <IconTrash size={13} />
                        </ActionIcon>
                      )}
                    </Group>

                    <Group gap="xs">
                      <Avatar src={entry.author_avatar_url || undefined} size={20} radius="xl">
                        {entry.author_name.slice(0, 2).toUpperCase()}
                      </Avatar>
                      <Text size="xs" c="dimmed">
                        {entry.author_name}
                        {entry.created_at ? ` • ${entry.created_at.slice(0, 10)}` : ''}
                      </Text>
                    </Group>

                    {entry.image_url && (
                      <img src={entry.image_url} alt={entry.title} className="gts-journal-entry-img" />
                    )}

                    <Text size="sm" className="gts-md-effect-text">
                      {entry.body}
                    </Text>
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        )}
      </Stack>

      {/* Full Campaign Chronicle Storybook Modal */}
      <Modal
        opened={bookOpen}
        onClose={() => setBookOpen(false)}
        title={l.bookModalTitle}
        size="xl"
        centered
      >
        <Stack gap="lg">
          {groupedByChapter.map(([chNum, list]) => (
            <Stack key={chNum} gap="sm">
              <Divider label={`${l.chapterPrefix} ${chNum}`} labelPosition="left" />
              {list.map((entry) => (
                <Paper key={entry.id} p="md" radius="md" className="gts-rpg-vital-card">
                  <Stack gap="xs">
                    <Group gap="xs">
                      <Badge
                        size="xs"
                        variant="filled"
                        color={entry.entry_type === 'gm_chronicle' ? 'orange' : 'brandBlue'}
                      >
                        {entry.entry_type === 'gm_chronicle'
                          ? l.gmChronicleBadge
                          : l.missionLogBadge}
                      </Badge>
                      <Title order={5}>{entry.title}</Title>
                    </Group>
                    <Text size="xs" c="dimmed">
                      {entry.author_name}
                      {entry.created_at ? ` • ${entry.created_at.slice(0, 10)}` : ''}
                    </Text>
                    {entry.image_url && (
                      <img src={entry.image_url} alt={entry.title} className="gts-journal-entry-img" />
                    )}
                    <Text size="sm" className="gts-md-effect-text">
                      {entry.body}
                    </Text>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          ))}
        </Stack>
      </Modal>
    </Paper>
  );
}
