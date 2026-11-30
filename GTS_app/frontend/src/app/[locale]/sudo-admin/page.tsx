'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ActionIcon, Alert, Center, Group, Loader, Paper, Stack, Text, Title, Tooltip } from '@mantine/core';
import { IconAlertTriangle, IconRefresh } from '@tabler/icons-react';
import { AdminStatsView, type AdminPlatformStats } from '@gts/ui';

function getAuthHeaders(): HeadersInit {
  if (typeof window === 'undefined') return {};
  const token =
    localStorage.getItem('access_token') ||
    localStorage.getItem('token') ||
    localStorage.getItem('gts_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function SudoAdminStatsPage() {
  const t = useTranslations('SudoAdmin');
  const [stats, setStats] = useState<AdminPlatformStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/stats', { headers: getAuthHeaders() });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.msg || `${t('errors.sync')} (HTTP ${res.status})`);
        setStats(null);
        return;
      }
      setStats(await res.json());
    } catch {
      setErrorMsg(t('login.errorUnreachable'));
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  return (
    <Stack gap="lg" className="gts-full-width">
      <Paper p="lg" radius="md" className="gts-panel-header">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Stack gap={4}>
            <Title order={2} className="brand-logo gts-army-title">
              {t('stats.headerTitle')}
            </Title>
            <Text size="sm" className="gts-text-muted">
              {t('stats.headerSubtitle')}
            </Text>
          </Stack>
          <Tooltip label={t('header.refreshTooltip')}>
            <ActionIcon
              variant="default"
              size="lg"
              className="gts-btn-ghost"
              aria-label={t('header.refreshTooltip')}
              onClick={loadStats}
            >
              <IconRefresh size={18} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Paper>

      {loading ? (
        <Center py="xl">
          <Loader size="md" />
        </Center>
      ) : errorMsg || !stats ? (
        <Alert className="gts-alert" data-tone="danger" icon={<IconAlertTriangle size={18} />}>
          {errorMsg || t('errors.sync')}
        </Alert>
      ) : (
        <AdminStatsView
          stats={stats}
          labels={{
            usersTitle: t('stats.usersTitle'),
            adminsSub: t('stats.adminsSub'),
            clubsTitle: t('stats.clubsTitle'),
            storesClubsSub: t('stats.storesClubsSub'),
            licensesTitle: t('stats.licensesTitle'),
            trialsSub: t('stats.trialsSub'),
            gamesTitle: t('stats.gamesTitle'),
            openSub: t('stats.openSub'),
            tournamentsTitle: t('stats.tournamentsTitle'),
            activeSub: t('stats.activeSub'),
            campaignsTitle: t('stats.campaignsTitle'),
            tablesTitle: t('stats.tablesTitle'),
            eventsAnnouncementsTitle: t('stats.eventsAnnouncementsTitle'),
            growthTitle: t('stats.growthTitle'),
            last30DaysBadge: t('stats.last30DaysBadge'),
            newUsers: t('stats.newUsers'),
            newClubs: t('stats.newClubs'),
            newGames: t('stats.newGames'),
            newTournaments: t('stats.newTournaments'),
            clubsByTierTitle: t('stats.clubsByTierTitle'),
            licensesByTierTitle: t('stats.licensesByTierTitle'),
          }}
        />
      )}
    </Stack>
  );
}
