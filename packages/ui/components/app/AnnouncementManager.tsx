'use client';

import React, { useEffect, useState } from 'react';
import {
  ActionIcon,
  Alert,
  Badge,
  Box,
  Button,
  FileInput,
  Group,
  Paper,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconCheck,
  IconPhoto,
  IconPinFilled,
  IconSend,
  IconSpeakerphone,
  IconTrash,
  IconX,
} from '@tabler/icons-react';

export interface AnnouncementItem {
  id: string;
  club_id?: string | null;
  is_global?: boolean;
  title: string;
  body: string;
  image_url?: string | null;
  is_pinned?: boolean;
  created_at?: string | null;
  author_name?: string | null;
}

export interface AnnouncementManagerLabels {
  sectionTitle: string;
  sectionSubtitle: string;
  titleLabel: string;
  titlePlaceholder: string;
  bodyLabel: string;
  bodyPlaceholder: string;
  imageLabel: string;
  imagePlaceholder: string;
  clearImage: string;
  pinLabel: string;
  publishButton: string;
  listTitle: string;
  emptyList: string;
  pinnedBadge: string;
  deleteTooltip: string;
}

export interface AnnouncementManagerProps {
  announcements: AnnouncementItem[];
  locale?: string;
  canCreate?: boolean;
  isSubmitting?: boolean;
  statusBanner?: { type: 'success' | 'error'; msg: string } | null;
  onDismissBanner?: () => void;
  onCreate: (payload: {
    title: string;
    body: string;
    is_pinned: boolean;
    imageFile: File | null;
  }) => Promise<boolean> | boolean;
  onDelete?: (id: string) => Promise<void> | void;
  labels: AnnouncementManagerLabels;
}

function formatDate(iso: string | null | undefined, locale: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(d);
}

export function AnnouncementManager({
  announcements,
  locale = 'de',
  canCreate = true,
  isSubmitting = false,
  statusBanner,
  onDismissBanner,
  onCreate,
  onDelete,
  labels,
}: AnnouncementManagerProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const ok = await onCreate({
      title: title.trim(),
      body: body.trim(),
      is_pinned: isPinned,
      imageFile,
    });
    if (ok) {
      setTitle('');
      setBody('');
      setIsPinned(false);
      setImageFile(null);
    }
  };

  return (
    <Stack gap="lg">
      {statusBanner && (
        <Alert
          color={statusBanner.type === 'success' ? 'teal' : 'red'}
          variant="light"
          icon={statusBanner.type === 'success' ? <IconCheck size={16} /> : <IconAlertTriangle size={16} />}
          withCloseButton={Boolean(onDismissBanner)}
          onClose={onDismissBanner}
        >
          {statusBanner.msg}
        </Alert>
      )}

      {canCreate && (
        <Paper p="lg" radius="md" className="gts-panel-card gts-form">
          <form onSubmit={handleSubmit}>
            <Stack gap="md">
              <Group gap="xs">
                <IconSpeakerphone size={18} className="gts-section-icon" />
                <Stack gap={2}>
                  <Text className="gts-section-heading">{labels.sectionTitle}</Text>
                  <Text size="xs" className="gts-text-muted">
                    {labels.sectionSubtitle}
                  </Text>
                </Stack>
              </Group>

              <TextInput
                label={labels.titleLabel}
                placeholder={labels.titlePlaceholder}
                value={title}
                onChange={(e) => setTitle(e.currentTarget.value)}
                required
                maxLength={160}
              />

              <Textarea
                label={labels.bodyLabel}
                placeholder={labels.bodyPlaceholder}
                value={body}
                onChange={(e) => setBody(e.currentTarget.value)}
                required
                minRows={3}
                autosize
              />

              <Group align="flex-end" wrap="wrap" gap="md">
                <Box className="gts-grow-240">
                  <FileInput
                    label={labels.imageLabel}
                    placeholder={labels.imagePlaceholder}
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    leftSection={<IconPhoto size={16} />}
                    value={imageFile}
                    onChange={setImageFile}
                    clearable
                  />
                </Box>
                <Switch
                  label={labels.pinLabel}
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.currentTarget.checked)}
                />
              </Group>

              {previewUrl && (
                <Box className="gts-announcement-preview-wrap">
                  <img src={previewUrl} alt={title || labels.imageLabel} className="gts-feed-image" />
                  <ActionIcon
                    variant="filled"
                    color="dark"
                    size="sm"
                    className="gts-announcement-preview-clear"
                    onClick={() => setImageFile(null)}
                    aria-label={labels.clearImage}
                    title={labels.clearImage}
                  >
                    <IconX size={14} />
                  </ActionIcon>
                </Box>
              )}

              <Group justify="flex-end">
                <Button
                  type="submit"
                  variant="default"
                  className="gts-btn-primary"
                  loading={isSubmitting}
                  leftSection={<IconSend size={15} />}
                >
                  {labels.publishButton}
                </Button>
              </Group>
            </Stack>
          </form>
        </Paper>
      )}

      {/* Existing Announcements */}
      <Paper p="lg" radius="md" className="gts-panel-card">
        <Stack gap="md">
          <Text className="gts-section-heading">
            {labels.listTitle} ({announcements.length})
          </Text>

          {announcements.length === 0 ? (
            <Box className="gts-empty-state">
              <Text size="sm" className="gts-text-muted">
                {labels.emptyList}
              </Text>
            </Box>
          ) : (
            <Stack gap="sm">
              {announcements.map((ann) => (
                <Paper key={ann.id} p="md" radius="md" className="gts-subcard">
                  <Stack gap="xs">
                    <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
                      <Stack gap={4} className="gts-grow">
                        <Group gap="xs" wrap="wrap">
                          <Title order={4} className="gts-feed-item-title">
                            {ann.title}
                          </Title>
                          {ann.is_pinned && (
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
                        <Text size="xs" className="gts-text-muted" suppressHydrationWarning>
                          {[ann.author_name, formatDate(ann.created_at, locale)]
                            .filter(Boolean)
                            .join(' • ')}
                        </Text>
                      </Stack>

                      {onDelete && (
                        <ActionIcon
                          variant="default"
                          size="sm"
                          className="gts-icon-btn-danger"
                          onClick={() => onDelete(ann.id)}
                          aria-label={labels.deleteTooltip}
                          title={labels.deleteTooltip}
                        >
                          <IconTrash size={14} />
                        </ActionIcon>
                      )}
                    </Group>

                    <Text size="sm" className="gts-feed-item-body">
                      {ann.body}
                    </Text>

                    {ann.image_url && (
                      <Box className="gts-feed-image-wrap">
                        <img src={ann.image_url} alt={ann.title} className="gts-feed-image" />
                      </Box>
                    )}
                  </Stack>
                </Paper>
              ))}
            </Stack>
          )}
        </Stack>
      </Paper>
    </Stack>
  );
}
