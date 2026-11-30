'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ActionIcon,
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Loader,
  Paper,
  Stack,
  Text,
  Textarea,
} from '@mantine/core';
import {
  IconBrandDiscord,
  IconMessageCircle,
  IconSend,
  IconTrash,
} from '@tabler/icons-react';

export type CommentEntityType = 'game' | 'announcement' | 'event' | 'tournament' | 'campaign';

export interface MirroredCommentItem {
  id: string;
  entity_type: CommentEntityType;
  entity_id: string;
  user_id: string | null;
  author_name: string;
  author_avatar: string | null;
  source: 'gts' | 'discord';
  content: string;
  attachments?: Array<{ url: string; filename?: string; content_type?: string }>;
  discord_message_id?: string | null;
  created_at: string | null;
  edited_at?: string | null;
}

export interface MirroredCommentsPanelProps {
  entityType: CommentEntityType;
  entityId: string;
  defaultOpen?: boolean;
  pollIntervalMs?: number;
  labels?: {
    toggleLabel?: string;
    discordSyncedBadge?: string;
    emptyState?: string;
    placeholder?: string;
    sendLabel?: string;
    loginHint?: string;
  };
}

function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return (
    localStorage.getItem('token') ||
    localStorage.getItem('access_token') ||
    localStorage.getItem('gts_token')
  );
}

function getCurrentUserId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('gts_user');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.id ? String(parsed.id) : null;
  } catch {
    return null;
  }
}

export const MirroredCommentsPanel: React.FC<MirroredCommentsPanelProps> = ({
  entityType,
  entityId,
  defaultOpen = false,
  pollIntervalMs = 8000,
  labels,
}) => {
  const [opened, setOpened] = useState(defaultOpen);
  const [comments, setComments] = useState<MirroredCommentItem[]>([]);
  const [discordLinked, setDiscordLinked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const token = getAuthToken();
  const currentUserId = getCurrentUserId();

  const fetchComments = useCallback(
    async (silent = false) => {
      if (!entityId) return;
      if (!silent) setLoading(true);
      try {
        const res = await fetch(`/api/comments/${entityType}/${entityId}`);
        if (res.ok) {
          const data = await res.json();
          setComments(Array.isArray(data.comments) ? data.comments : []);
          setDiscordLinked(Boolean(data.discord_linked));
        }
      } catch {
        // Ignore transient network failures during background poll
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [entityType, entityId]
  );

  useEffect(() => {
    if (!opened) return;
    fetchComments(false);
    const timer = setInterval(() => fetchComments(true), pollIntervalMs);
    return () => clearInterval(timer);
  }, [opened, fetchComments, pollIntervalMs]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || !token) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/comments/${entityType}/${entityId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.msg || 'Kommentar konnte nicht gesendet werden.');
        return;
      }
      if (data.comment) {
        setComments((prev) => [...prev, data.comment]);
      }
      setDraft('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!token) return;
    const res = await fetch(`/api/comments/${commentId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    }
  };

  return (
    <Box mt="xs">
      <Group justify="space-between" align="center" gap="xs">
        <Button
          variant="subtle"
          size="xs"
          leftSection={<IconMessageCircle size={14} />}
          onClick={() => setOpened((v) => !v)}
        >
          {labels?.toggleLabel || 'Kommentare'}
          {comments.length > 0 ? ` (${comments.length})` : ''}
        </Button>

        {opened && discordLinked && (
          <Badge
            size="xs"
            variant="light"
            color="indigo"
            leftSection={<IconBrandDiscord size={12} />}
          >
            {labels?.discordSyncedBadge || 'Mit Discord synchronisiert'}
          </Badge>
        )}
      </Group>

      {opened && (
        <Paper withBorder p="sm" mt="xs" radius="md" style={{ background: 'var(--gts-bg-subcard)' }}>
          <Stack gap="xs">
            {loading && comments.length === 0 ? (
              <Group justify="center" py="xs">
                <Loader size="xs" />
              </Group>
            ) : comments.length === 0 ? (
              <Text size="xs" c="dimmed">
                {labels?.emptyState || 'Noch keine Kommentare — starte die Diskussion!'}
              </Text>
            ) : (
              <Stack gap="xs" style={{ maxHeight: 260, overflowY: 'auto' }}>
                {comments.map((c) => (
                  <Group key={c.id} align="flex-start" justify="space-between" wrap="nowrap" gap="xs">
                    <Group align="flex-start" wrap="nowrap" gap="xs" style={{ flex: 1, minWidth: 0 }}>
                      <Avatar src={c.author_avatar || undefined} size="sm" radius="xl">
                        {(c.author_name || '?').slice(0, 2).toUpperCase()}
                      </Avatar>
                      <Box style={{ flex: 1, minWidth: 0 }}>
                        <Group gap={6} align="center" wrap="wrap">
                          <Text size="xs" fw={600}>
                            {c.author_name}
                          </Text>
                          {c.source === 'discord' && (
                            <Badge
                              size="xs"
                              variant="light"
                              color="indigo"
                              leftSection={<IconBrandDiscord size={10} />}
                            >
                              Discord
                            </Badge>
                          )}
                          {c.created_at && (
                            <Text size="xs" c="dimmed">
                              {new Date(c.created_at).toLocaleString([], {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </Text>
                          )}
                        </Group>
                        <Text size="xs" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                          {c.content}
                        </Text>
                      </Box>
                    </Group>

                    {currentUserId && c.user_id === currentUserId && (
                      <ActionIcon
                        size="xs"
                        variant="subtle"
                        color="red"
                        onClick={() => handleDelete(c.id)}
                        aria-label="Delete comment"
                      >
                        <IconTrash size={12} />
                      </ActionIcon>
                    )}
                  </Group>
                ))}
              </Stack>
            )}

            <Divider opacity={0.3} />

            {token ? (
              <form onSubmit={handleSubmit}>
                <Group align="flex-end" gap="xs" wrap="nowrap">
                  <Textarea
                    value={draft}
                    onChange={(e) => setDraft(e.currentTarget.value)}
                    placeholder={
                      labels?.placeholder ||
                      (discordLinked
                        ? 'Antwort schreiben (wird nach Discord gespiegelt)...'
                        : 'Kommentar schreiben...')
                    }
                    autosize
                    minRows={1}
                    maxRows={4}
                    size="xs"
                    style={{ flex: 1 }}
                  />
                  <Button
                    type="submit"
                    size="xs"
                    loading={submitting}
                    disabled={!draft.trim()}
                    leftSection={<IconSend size={13} />}
                  >
                    {labels?.sendLabel || 'Senden'}
                  </Button>
                </Group>
                {errorMsg && (
                  <Text size="xs" c="red" mt={4}>
                    {errorMsg}
                  </Text>
                )}
              </form>
            ) : (
              <Text size="xs" c="dimmed">
                {labels?.loginHint || 'Melde dich an, um zu kommentieren.'}
              </Text>
            )}
          </Stack>
        </Paper>
      )}
    </Box>
  );
};
