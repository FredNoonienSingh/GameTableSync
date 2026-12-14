'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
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
  IconBook2,
  IconBrandDiscord,
  IconCheck,
  IconRefresh,
  IconAlertCircle,
  IconExternalLink,
  IconLink,
  IconUnlink,
  IconWand,
  IconLock,
  IconX,
} from '@tabler/icons-react';
import { useClubManagement } from '../../../../context/ClubManagementContext';
import { getBearerHeader } from '../../../../lib/apiClient';
import { getDocsPageUrl } from '../../../../lib/legalUrl';

interface DiscordChannel {
  id: string;
  name: string;
  type: string;
}

interface DiscordRole {
  id: string;
  name: string;
}

interface AvailableGuild {
  id: string;
  name: string;
  is_community?: boolean;
  member_count?: number;
}

interface ProvisionCheck {
  key: string;
  status: string;
  detail?: string;
  channel_id?: string;
}

interface ProvisionResult {
  ok: boolean;
  guild_name?: string;
  is_community?: boolean;
  missing_permissions?: string[];
  checks?: ProvisionCheck[];
}

interface DiscordConfigState {
  gts_channel_id: string | null;
  gamefinder_forum_id: string | null;
  announcements_channel_id: string | null;
  events_channel_id: string | null;
  tournaments_forum_id: string | null;
  campaigns_forum_id: string | null;
  staff_channel_id: string | null;
  linked_role_id: string | null;
  member_role_id: string | null;
  custom_bot_name: string;
  locale: string;
  allow_unlinked_chat: boolean;
}

export default function ClubDiscordSettingsPage() {
  const t = useTranslations('ClubManager.discord');
  const locale = useLocale();
  const { selectedClubId, clubDetail } = useClubManagement();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [linking, setLinking] = useState(false);
  const [unlinking, setUnlinking] = useState(false);
  const [runningSetup, setRunningSetup] = useState(false);
  const [loadingGuilds, setLoadingGuilds] = useState(false);

  const [subscriptionActive, setSubscriptionActive] = useState(false);
  const [botInviteUrl, setBotInviteUrl] = useState<string | null>(null);
  const [guildId, setGuildId] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState('');
  const [availableGuilds, setAvailableGuilds] = useState<AvailableGuild[]>([]);
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [manualGuildId, setManualGuildId] = useState('');
  const [provisionResult, setProvisionResult] = useState<ProvisionResult | null>(null);

  const [channels, setChannels] = useState<DiscordChannel[]>([]);
  const [roles, setRoles] = useState<DiscordRole[]>([]);
  const [config, setConfig] = useState<DiscordConfigState>({
    gts_channel_id: null,
    gamefinder_forum_id: null,
    announcements_channel_id: null,
    events_channel_id: null,
    tournaments_forum_id: null,
    campaigns_forum_id: null,
    staff_channel_id: null,
    linked_role_id: null,
    member_role_id: null,
    custom_bot_name: '',
    locale: 'de',
    allow_unlinked_chat: true,
  });
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const loadAvailableGuilds = useCallback(async () => {
    if (!selectedClubId) return;
    setLoadingGuilds(true);
    try {
      const res = await fetch(`/api/clubs/${selectedClubId}/discord/available-guilds`, {
        headers: getBearerHeader(),
      });
      if (!res.ok) return;
      const data = await res.json();
      setAvailableGuilds(Array.isArray(data.guilds) ? data.guilds : []);
      if (data.bot_invite_url) {
        setBotInviteUrl(data.bot_invite_url);
      }
    } finally {
      setLoadingGuilds(false);
    }
  }, [selectedClubId]);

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
      const isSubActive = Boolean(cfgData.subscription_active);
      setSubscriptionActive(isSubActive);
      setBotInviteUrl(cfgData.bot_invite_url || null);
      setGuildId(cfgData.discord_guild_id || null);
      setInviteUrl(cfgData.discord_invite_url || '');
      const dc = cfgData.discord_config || {};
      setConfig({
        gts_channel_id: dc.gts_channel_id || dc.gamefinder_panel_channel_id || null,
        gamefinder_forum_id: dc.gamefinder_forum_id || dc.gamefinder_channel_id || null,
        announcements_channel_id: dc.announcements_channel_id || null,
        events_channel_id: dc.events_channel_id || null,
        tournaments_forum_id: dc.tournaments_forum_id || dc.forum_channel_id || null,
        campaigns_forum_id: dc.campaigns_forum_id || null,
        staff_channel_id: dc.staff_channel_id || null,
        linked_role_id: dc.linked_role_id || null,
        member_role_id: dc.member_role_id || null,
        custom_bot_name: dc.custom_bot_name || '',
        locale: dc.locale || 'de',
        allow_unlinked_chat: dc.allow_unlinked_chat !== false,
      });

      if (isSubActive && cfgData.discord_guild_id) {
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
      } else {
        setChannels([]);
        setRoles([]);
        if (isSubActive) {
          await loadAvailableGuilds();
        }
      }
    } finally {
      setLoading(false);
    }
  }, [selectedClubId, loadAvailableGuilds]);

  useEffect(() => {
    loadDiscordSettings();
  }, [loadDiscordSettings]);

  const handleLinkGuild = async () => {
    if (!selectedClubId) return;
    const targetId = (selectedGuildId || manualGuildId).trim();
    if (!targetId) {
      setBanner({ type: 'error', msg: t('selectServerError') });
      return;
    }
    setLinking(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/clubs/${selectedClubId}/discord/link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getBearerHeader(),
        },
        body: JSON.stringify({
          discord_guild_id: targetId,
          auto_setup: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({ type: 'error', msg: data.msg || t('linkError') });
        return;
      }
      if (data.provision) {
        setProvisionResult(data.provision);
      }
      setManualGuildId('');
      setSelectedGuildId(null);
      await loadDiscordSettings();
      setBanner({ type: 'success', msg: data.msg || t('linkSuccess') });
    } finally {
      setLinking(false);
    }
  };

  const handleUnlinkGuild = async () => {
    if (!selectedClubId) return;
    setUnlinking(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/clubs/${selectedClubId}/discord/link`, {
        method: 'DELETE',
        headers: getBearerHeader(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({ type: 'error', msg: data.msg || t('unlinkError') });
        return;
      }
      setProvisionResult(null);
      await loadDiscordSettings();
      setBanner({ type: 'success', msg: data.msg || t('unlinkSuccess') });
    } finally {
      setUnlinking(false);
    }
  };

  const handleRunSetup = async () => {
    if (!selectedClubId) return;
    setRunningSetup(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/clubs/${selectedClubId}/discord/setup`, {
        method: 'POST',
        headers: getBearerHeader(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({ type: 'error', msg: data.msg || t('setupError') });
        return;
      }
      if (data.provision) {
        setProvisionResult(data.provision);
      }
      await loadDiscordSettings();
      setBanner({ type: 'success', msg: data.msg || t('setupSuccess') });
    } finally {
      setRunningSetup(false);
    }
  };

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
          forum_channel_id: config.tournaments_forum_id,
          gamefinder_panel_channel_id: config.gts_channel_id,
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

  const forumPreferredOptions = channels
    .filter((c) => ['forum', 'text'].includes(c.type))
    .sort((a, b) => (a.type === 'forum' ? -1 : 1) - (b.type === 'forum' ? -1 : 1))
    .map((c) => ({ value: c.id, label: `#${c.name} (${c.type})` }));

  const roleOptions = roles
    .filter((r) => r.name !== '@everyone')
    .map((r) => ({ value: r.id, label: `@${r.name}` }));

  const guildOptions = availableGuilds.map((g) => ({
    value: g.id,
    label: `${g.name} (${g.id})`,
  }));

  const getCheckLabel = (key: string): string => {
    switch (key) {
      case 'community':
      case 'community_mode':
        return t('checkCommunity');
      case 'permissions':
        return t('checkPermissions');
      case 'category':
        return t('checkCategory');
      case 'announcements_channel':
        return t('checkAnnouncementsChannel');
      case 'hub_channel':
      case 'gts_channel':
        return t('checkGtsChannel');
      case 'linked_role':
        return t('checkLinkedRole');
      case 'pickup_forum':
      case 'pickup_games_forum':
        return t('checkPickupForum');
      case 'tournaments_forum':
        return t('checkTournamentsForum');
      case 'campaigns_forum':
        return t('checkCampaignsForum');
      default:
        return key;
    }
  };

  const getCheckColor = (status: string): string => {
    if (status === 'ok' || status === 'created') return 'green';
    if (status === 'missing_community') return 'yellow';
    return 'red';
  };

  if (!selectedClubId) {
    return (
      <Paper withBorder p="lg" radius="md">
        <Text c="dimmed">{t('selectClubPrompt')}</Text>
      </Paper>
    );
  }

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center" wrap="wrap">
        <Group gap="xs">
          <IconBrandDiscord size={24} />
          <Title order={3}>
            {t('pageTitle')} — {clubDetail?.name || t('fallbackClubName')}
          </Title>
        </Group>
        <Group gap="xs">
          <Badge color={subscriptionActive ? 'green' : 'red'} variant="light">
            {subscriptionActive ? t('subscriptionActiveBadge') : t('subscriptionInactiveBadge')}
          </Badge>
          <Badge color={guildId ? 'green' : 'gray'} variant="light">
            {guildId ? t('serverConnected', { guildId }) : t('noServerLinked')}
          </Badge>
          <Button
            component="a"
            href={getDocsPageUrl(locale, 'discord-bot')}
            target="_blank"
            rel="noopener noreferrer"
            size="xs"
            variant="default"
            className="gts-btn-ghost"
            leftSection={<IconBook2 size={14} />}
          >
            {t('docsGuide')}
          </Button>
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

      {!loading && !subscriptionActive && (
        <Alert
          color="red"
          icon={<IconLock size={18} />}
          title={t('subscriptionRequiredTitle')}
        >
          <Stack gap="sm">
            <Text size="sm">{t('subscriptionRequiredDesc')}</Text>
            <Group>
              <Button
                component="a"
                href={`/${locale}/club/licenses`}
                size="xs"
                variant="filled"
              >
                {t('manageSubscriptionBtn')}
              </Button>
            </Group>
          </Stack>
        </Alert>
      )}

      {!loading && subscriptionActive && (
        <Paper withBorder p="lg" radius="md">
          <Stack gap="md">
            <Group justify="space-between" align="center" wrap="wrap">
              <div>
                <Title order={4}>{t('connectionSectionTitle')}</Title>
                <Text size="sm" c="dimmed">
                  {guildId ? t('connectionConnectedDesc') : t('connectDescription')}
                </Text>
              </div>
              {botInviteUrl && (
                <Button
                  component="a"
                  href={botInviteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="light"
                  leftSection={<IconBrandDiscord size={16} />}
                  rightSection={<IconExternalLink size={14} />}
                >
                  {t('inviteBotBtn')}
                </Button>
              )}
            </Group>

            {!guildId ? (
              <Stack gap="sm">
                <Group align="flex-end" wrap="wrap">
                  <Select
                    className="gts-flex-1"
                    label={t('selectServerLabel')}
                    placeholder={
                      guildOptions.length > 0
                        ? t('selectServerPlaceholder')
                        : t('noAvailableServersPlaceholder')
                    }
                    data={guildOptions}
                    value={selectedGuildId}
                    onChange={setSelectedGuildId}
                    searchable
                    clearable
                  />
                  <Button
                    variant="subtle"
                    leftSection={<IconRefresh size={14} />}
                    onClick={loadAvailableGuilds}
                    loading={loadingGuilds}
                  >
                    {t('refreshServersBtn')}
                  </Button>
                </Group>

                <TextInput
                  label={t('manualGuildIdLabel')}
                  placeholder={t('manualGuildIdPlaceholder')}
                  description={t('manualGuildIdDesc')}
                  value={manualGuildId}
                  onChange={(e) => setManualGuildId(e.currentTarget.value)}
                />

                <Group justify="flex-end">
                  <Button
                    leftSection={<IconLink size={16} />}
                    onClick={handleLinkGuild}
                    loading={linking}
                    disabled={!selectedGuildId && !manualGuildId.trim()}
                  >
                    {t('linkAndSetupBtn')}
                  </Button>
                </Group>
              </Stack>
            ) : (
              <Group justify="space-between" align="center" wrap="wrap">
                <Text size="sm" c="dimmed">
                  {t('updateSlashHint')}
                </Text>
                <Group gap="xs">
                  <Button
                    variant="filled"
                    leftSection={<IconWand size={16} />}
                    onClick={handleRunSetup}
                    loading={runningSetup}
                  >
                    {t('runSetupBtn')}
                  </Button>
                  <Button
                    variant="light"
                    color="red"
                    leftSection={<IconUnlink size={16} />}
                    onClick={handleUnlinkGuild}
                    loading={unlinking}
                  >
                    {t('unlinkServerBtn')}
                  </Button>
                </Group>
              </Group>
            )}

            {provisionResult && Array.isArray(provisionResult.checks) && provisionResult.checks.length > 0 && (
              <Stack gap="xs">
                <Divider label={t('setupChecklistTitle')} labelPosition="left" />
                {provisionResult.checks.map((chk) => {
                  const color = getCheckColor(chk.status);
                  const isGood = color === 'green';
                  return (
                    <Group key={chk.key} justify="space-between" wrap="nowrap">
                      <Group gap="xs" wrap="nowrap">
                        <Badge
                          color={color}
                          variant="light"
                          leftSection={isGood ? <IconCheck size={12} /> : <IconX size={12} />}
                        >
                          {chk.status}
                        </Badge>
                        <Text size="sm" fw={500}>
                          {getCheckLabel(chk.key)}
                        </Text>
                      </Group>
                      {chk.detail && (
                        <Text size="xs" c="dimmed">
                          {chk.detail}
                        </Text>
                      )}
                    </Group>
                  );
                })}
              </Stack>
            )}
          </Stack>
        </Paper>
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
              disabled={!subscriptionActive}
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
              label={t('customBotNameLabel')}
              description={t('customBotNameDesc')}
              placeholder={t('customBotNamePlaceholder')}
              maxLength={32}
              disabled={!subscriptionActive || !guildId}
              value={config.custom_bot_name}
              onChange={(e) => {
                const val = e.currentTarget.value;
                setConfig((prev) => ({ ...prev, custom_bot_name: val }));
              }}
            />

            <TextInput
              label={t('inviteUrlLabel')}
              placeholder="https://discord.gg/..."
              disabled={!subscriptionActive}
              value={inviteUrl}
              onChange={(e) => setInviteUrl(e.currentTarget.value)}
            />

            <Divider label={t('channelsDivider')} labelPosition="left" />

            <Select
              label={t('gtsHubChannelLabel')}
              description={t('gtsHubChannelDesc')}
              placeholder={t('channelPlaceholder')}
              disabled={!subscriptionActive || !guildId}
              clearable
              searchable
              data={textAndForumOptions}
              value={config.gts_channel_id}
              onChange={(v) => setConfig((prev) => ({ ...prev, gts_channel_id: v }))}
            />

            <Select
              label={t('gamefinderChannelLabel')}
              description={t('gamefinderChannelDesc')}
              placeholder={t('channelPlaceholder')}
              disabled={!subscriptionActive || !guildId}
              clearable
              searchable
              data={forumPreferredOptions}
              value={config.gamefinder_forum_id}
              onChange={(v) => setConfig((prev) => ({ ...prev, gamefinder_forum_id: v }))}
            />

            <Select
              label={t('tournamentsChannelLabel')}
              description={t('tournamentsChannelDesc')}
              placeholder={t('channelPlaceholder')}
              disabled={!subscriptionActive || !guildId}
              clearable
              searchable
              data={forumPreferredOptions}
              value={config.tournaments_forum_id}
              onChange={(v) => setConfig((prev) => ({ ...prev, tournaments_forum_id: v }))}
            />

            <Select
              label={t('campaignsChannelLabel')}
              description={t('campaignsChannelDesc')}
              placeholder={t('channelPlaceholder')}
              disabled={!subscriptionActive || !guildId}
              clearable
              searchable
              data={forumPreferredOptions}
              value={config.campaigns_forum_id}
              onChange={(v) => setConfig((prev) => ({ ...prev, campaigns_forum_id: v }))}
            />

            <Select
              label={t('announcementsChannelLabel')}
              placeholder={t('channelPlaceholder')}
              disabled={!subscriptionActive || !guildId}
              clearable
              searchable
              data={textAndForumOptions}
              value={config.announcements_channel_id}
              onChange={(v) => setConfig((prev) => ({ ...prev, announcements_channel_id: v }))}
            />

            <Select
              label={t('eventsChannelLabel')}
              placeholder={t('channelPlaceholder')}
              disabled={!subscriptionActive || !guildId}
              clearable
              searchable
              data={textAndForumOptions}
              value={config.events_channel_id}
              onChange={(v) => setConfig((prev) => ({ ...prev, events_channel_id: v }))}
            />

            <Select
              label={t('staffChannelLabel')}
              placeholder={t('channelPlaceholder')}
              disabled={!subscriptionActive || !guildId}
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
              disabled={!subscriptionActive || !guildId}
              clearable
              searchable
              data={roleOptions}
              value={config.linked_role_id}
              onChange={(v) => setConfig((prev) => ({ ...prev, linked_role_id: v }))}
            />

            <Select
              label={t('memberRoleLabel')}
              placeholder={t('rolePlaceholder')}
              disabled={!subscriptionActive || !guildId}
              clearable
              searchable
              data={roleOptions}
              value={config.member_role_id}
              onChange={(v) => setConfig((prev) => ({ ...prev, member_role_id: v }))}
            />

            <Switch
              label={t('allowUnlinkedChatLabel')}
              description={t('allowUnlinkedChatDesc')}
              disabled={!subscriptionActive}
              checked={config.allow_unlinked_chat}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, allow_unlinked_chat: e.currentTarget.checked }))
              }
            />

            <Group justify="flex-end" mt="sm">
              <Button
                onClick={handleSave}
                loading={saving}
                disabled={!subscriptionActive}
                leftSection={<IconCheck size={16} />}
              >
                {t('saveBtn')}
              </Button>
            </Group>
          </Stack>
        )}
      </Paper>
    </Stack>
  );
}
