'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  Alert,
  Badge,
  Button,
  Divider,
  Group,
  Loader,
  Paper,
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import {
  IconBrandDiscord,
  IconCheck,
  IconRefresh,
  IconAlertCircle,
} from '@tabler/icons-react';
import { useClubManagement } from '../../../../context/ClubManagementContext';
import { getBearerHeader } from '../../../../lib/apiClient';

interface DiscordChannel {
  id: string;
  name: string;
  type: string;
}

interface DiscordRole {
  id: string;
  name: string;
}

interface DiscordConfigState {
  gamefinder_forum_id: string | null;
  announcements_channel_id: string | null;
  events_channel_id: string | null;
  forum_channel_id: string | null;
  campaigns_forum_id: string | null;
  staff_channel_id: string | null;
  linked_role_id: string | null;
  member_role_id: string | null;
  locale: string;
  allow_unlinked_chat: boolean;
}

export default function ClubDiscordSettingsPage() {
  const t = useTranslations('ClubManager.discord');
  const { selectedClubId, clubDetail } = useClubManagement();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [guildId, setGuildId] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState('');
  const [channels, setChannels] = useState<DiscordChannel[]>([]);
  const [roles, setRoles] = useState<DiscordRole[]>([]);
  const [config, setConfig] = useState<DiscordConfigState>({
    gamefinder_forum_id: null,
    announcements_channel_id: null,
    events_channel_id: null,
    forum_channel_id: null,
    campaigns_forum_id: null,
    staff_channel_id: null,
    linked_role_id: null,
    member_role_id: null,
    locale: 'de',
    allow_unlinked_chat: true,
  });
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const loadDiscordSettings = useCallback(async () => {
    if (!selectedClubId) return;
    setLoading(true);
    setBanner(null);
    try {
      const cfgRes = await fetch(`/api/clubs/${selectedClubId}/discord/config`, {
        headers: getBearerHeader(),
      });
      if (!cfgRes.ok) return;
      const cfgData = await cfgRes.json();
      setGuildId(cfgData.discord_guild_id || null);
      setInviteUrl(cfgData.discord_invite_url || '');
      const dc = cfgData.discord_config || {};
      setConfig({
        gamefinder_forum_id: dc.gamefinder_forum_id || dc.gamefinder_channel_id || null,
        announcements_channel_id: dc.announcements_channel_id || null,
        events_channel_id: dc.events_channel_id || null,
        forum_channel_id: dc.forum_channel_id || null,
        campaigns_forum_id: dc.campaigns_forum_id || null,
        staff_channel_id: dc.staff_channel_id || null,
        linked_role_id: dc.linked_role_id || null,
        member_role_id: dc.member_role_id || null,
        locale: dc.locale || 'de',
        allow_unlinked_chat: dc.allow_unlinked_chat !== false,
      });

      if (cfgData.discord_guild_id) {
        const [chRes, roleRes] = await Promise.all([
          fetch(`/api/clubs/${selectedClubId}/discord/channels`, { headers: getBearerHeader() }),
          fetch(`/api/clubs/${selectedClubId}/discord/roles`, { headers: getBearerHeader() }),
        ]);
        if (chRes.ok) {
          const chJson = await chRes.json();
          setChannels(Array.isArray(chJson.channels) ? chJson.channels : []);
        }
        if (roleRes.ok) {
          const rJson = await roleRes.json();
          setRoles(Array.isArray(rJson.roles) ? rJson.roles : []);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [selectedClubId]);

  useEffect(() => {
    loadDiscordSettings();
  }, [loadDiscordSettings]);

  const handleSave = async () => {
    if (!selectedClubId) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/clubs/${selectedClubId}/discord/config`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getBearerHeader(),
        },
        body: JSON.stringify({
          ...config,
          discord_invite_url: inviteUrl,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({ type: 'error', msg: data.msg || t('saveError') });
        return;
      }
      setBanner({ type: 'success', msg: data.msg || t('saveSuccess') });
    } finally {
      setSaving(false);
    }
  };

  const textAndForumOptions = channels
    .filter((c) => ['text', 'forum', 'news'].includes(c.type))
    .map((c) => ({ value: c.id, label: `#${c.name} (${c.type})` }));

  const roleOptions = roles
    .filter((r) => r.name !== '@everyone')
    .map((r) => ({ value: r.id, label: `@${r.name}` }));

  if (!selectedClubId) {
    return (
      <Paper withBorder p="lg" radius="md">
        <Text c="dimmed">{t('selectClubPrompt')}</Text>
      </Paper>
    );
  }

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center">
        <Group gap="xs">
          <IconBrandDiscord size={24} />
          <Title order={3}>
            {t('pageTitle')} — {clubDetail?.name || 'Club'}
          </Title>
        </Group>
        <Group gap="xs">
          <Badge color={guildId ? 'green' : 'gray'} variant="light">
            {guildId ? t('serverConnected', { guildId }) : t('noServerLinked')}
          </Badge>
          <Button
            size="xs"
            variant="light"
            leftSection={<IconRefresh size={14} />}
            onClick={loadDiscordSettings}
            loading={loading}
          >
            {t('reloadBtn')}
          </Button>
        </Group>
      </Group>

      {banner && (
        <Alert
          color={banner.type === 'success' ? 'green' : 'red'}
          icon={banner.type === 'success' ? <IconCheck size={16} /> : <IconAlertCircle size={16} />}
        >
          {banner.msg}
        </Alert>
      )}

      {!guildId && !loading && (
        <Alert color="indigo" icon={<IconBrandDiscord size={16} />} title={t('connectTitle')}>
          {t('connectDescription', { slug: clubDetail?.slug || '<club-slug>' })}
        </Alert>
      )}

      <Paper withBorder p="lg" radius="md">
        {loading ? (
          <Group justify="center" py="lg">
            <Loader />
          </Group>
        ) : (
          <Stack gap="md">
            <Select
              label={t('botLanguageLabel')}
              data={[
                { value: 'de', label: '🇩🇪 Deutsch (de)' },
                { value: 'en', label: '🇬🇧 English (en)' },
                { value: 'fr', label: '🇫🇷 Français (fr)' },
                { value: 'pl', label: '🇵🇱 Polski (pl)' },
              ]}
              value={config.locale}
              onChange={(v) => setConfig((prev) => ({ ...prev, locale: v || 'de' }))}
            />

            <TextInput
              label={t('inviteUrlLabel')}
              placeholder="https://discord.gg/..."
              value={inviteUrl}
              onChange={(e) => setInviteUrl(e.currentTarget.value)}
            />

            <Divider label={t('channelsDivider')} labelPosition="left" />

            <Select
              label={t('gamefinderChannelLabel')}
              placeholder={t('channelPlaceholder')}
              clearable
              searchable
              data={textAndForumOptions}
              value={config.gamefinder_forum_id}
              onChange={(v) => setConfig((prev) => ({ ...prev, gamefinder_forum_id: v }))}
            />

            <Select
              label={t('announcementsChannelLabel')}
              placeholder={t('channelPlaceholder')}
              clearable
              searchable
              data={textAndForumOptions}
              value={config.announcements_channel_id}
              onChange={(v) => setConfig((prev) => ({ ...prev, announcements_channel_id: v }))}
            />

            <Select
              label={t('eventsChannelLabel')}
              placeholder={t('channelPlaceholder')}
              clearable
              searchable
              data={textAndForumOptions}
              value={config.events_channel_id}
              onChange={(v) => setConfig((prev) => ({ ...prev, events_channel_id: v }))}
            />

            <Select
              label={t('tournamentsChannelLabel')}
              placeholder={t('channelPlaceholder')}
              clearable
              searchable
              data={textAndForumOptions}
              value={config.forum_channel_id}
              onChange={(v) => setConfig((prev) => ({ ...prev, forum_channel_id: v }))}
            />

            <Select
              label={t('campaignsChannelLabel')}
              placeholder={t('channelPlaceholder')}
              clearable
              searchable
              data={textAndForumOptions}
              value={config.campaigns_forum_id}
              onChange={(v) => setConfig((prev) => ({ ...prev, campaigns_forum_id: v }))}
            />

            <Select
              label={t('staffChannelLabel')}
              placeholder={t('channelPlaceholder')}
              clearable
              searchable
              data={textAndForumOptions}
              value={config.staff_channel_id}
              onChange={(v) => setConfig((prev) => ({ ...prev, staff_channel_id: v }))}
            />

            <Divider label={t('rolesDivider')} labelPosition="left" />

            <Select
              label={t('linkedRoleLabel')}
              placeholder={t('rolePlaceholder')}
              clearable
              searchable
              data={roleOptions}
              value={config.linked_role_id}
              onChange={(v) => setConfig((prev) => ({ ...prev, linked_role_id: v }))}
            />

            <Select
              label={t('memberRoleLabel')}
              placeholder={t('rolePlaceholder')}
              clearable
              searchable
              data={roleOptions}
              value={config.member_role_id}
              onChange={(v) => setConfig((prev) => ({ ...prev, member_role_id: v }))}
            />

            <Switch
              label={t('allowUnlinkedChatLabel')}
              description={t('allowUnlinkedChatDesc')}
              checked={config.allow_unlinked_chat}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, allow_unlinked_chat: e.currentTarget.checked }))
              }
            />

            <Group justify="flex-end" mt="sm">
              <Button onClick={handleSave} loading={saving} leftSection={<IconCheck size={16} />}>
                {t('saveBtn')}
              </Button>
            </Group>
          </Stack>
        )}
      </Paper>
    </Stack>
  );
}
