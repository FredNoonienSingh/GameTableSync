'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Center,
  Group,
  Loader,
  Paper,
  Progress,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconCheck,
  IconPlus,
  IconRefresh,
  IconSparkles,
  IconTrash,
  IconWorldDownload,
} from '@tabler/icons-react';
import { triggerOnboardingTourPreview } from '@gts/ui';

interface CatalogSystemRow {
  id: string;
  name: string;
  github_repo: string;
  last_sync_sha: string | null;
  last_synced_at: string | null;
  factions_count: number;
}

interface SyncStatusDto {
  is_running: boolean;
  phase: string;
  current_system: string | null;
  repos_completed: number;
  repos_total: number;
  files_completed: number;
  files_total: number;
  percent: number;
  message: string;
  last_error: string | null;
}

import { getAuthJsonHeaders } from '../../../../lib/apiClient';

export default function SudoAdminSystemPage() {
  const locale = useLocale();
  const t = useTranslations('SudoAdmin');

  const [systems, setSystems] = useState<CatalogSystemRow[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatusDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newRepo, setNewRepo] = useState('');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [tourEnabled, setTourEnabled] = useState<boolean>(true);
  const [savingTour, setSavingTour] = useState<boolean>(false);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const [sysRes, stRes, settingsRes] = await Promise.all([
        fetch('/api/catalog/systems'),
        fetch('/api/catalog/sync-status'),
        fetch('/api/admin/settings', { headers: getAuthJsonHeaders() }),
      ]);
      if (sysRes.ok) setSystems(await sysRes.json());
      if (stRes.ok) setSyncStatus(await stRes.json());
      if (settingsRes.ok) {
        const sData = await settingsRes.json();
        setTourEnabled(Boolean(sData.onboarding_tour_enabled));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const handleToggleOnboardingTour = async (nextValue: boolean) => {
    setSavingTour(true);
    setBanner(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: getAuthJsonHeaders(),
        body: JSON.stringify({ onboarding_tour_enabled: nextValue }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setTourEnabled(Boolean(data.onboarding_tour_enabled));
        setBanner({
          type: 'success',
          msg: nextValue ? t('onboardingTour.savedEnabled') : t('onboardingTour.savedDisabled'),
        });
      } else {
        setBanner({ type: 'error', msg: data.msg || t('onboardingTour.saveError') });
      }
    } catch {
      setBanner({ type: 'error', msg: t('onboardingTour.saveError') });
    } finally {
      setSavingTour(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const triggerSync = async (body: Record<string, boolean>) => {
    setBanner(null);
    const res = await fetch('/api/admin/catalog/sync', {
      method: 'POST',
      headers: getAuthJsonHeaders(),
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setBanner({
      type: res.ok ? 'success' : 'error',
      msg: data.msg || (res.ok ? t('catalog.syncRunning') : t('errors.sync')),
    });
    await loadCatalog();
  };

  const handleAddRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newRepo.trim()) return;
    setBanner(null);
    const res = await fetch('/api/admin/catalog/repos', {
      method: 'POST',
      headers: getAuthJsonHeaders(),
      body: JSON.stringify({ name: newName.trim(), github_repo: newRepo.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    setBanner({
      type: res.ok ? 'success' : 'error',
      msg: data.msg || (res.ok ? t('licenses.createSuccess') : t('errors.addRepo')),
    });
    if (res.ok) {
      setNewName('');
      setNewRepo('');
      await loadCatalog();
    }
  };

  const handleDeleteRepo = async (id: string) => {
    setBanner(null);
    const res = await fetch(`/api/admin/catalog/repos/${id}`, {
      method: 'DELETE',
      headers: getAuthJsonHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    setBanner({
      type: res.ok ? 'success' : 'error',
      msg: data.msg || (res.ok ? t('licenses.deleteSuccess') : t('errors.sync')),
    });
    if (res.ok) await loadCatalog();
  };

  return (
    <Stack gap="lg" className="gts-full-width">
      <Paper p="lg" radius="md" className="gts-panel-header">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Stack gap={4}>
            <Title order={2} className="brand-logo gts-army-title">
              {t('catalog.title')}
            </Title>
            <Text size="sm" className="gts-text-muted">
              {t('catalog.subtitle')}
            </Text>
          </Stack>
          <Group gap="xs" wrap="wrap">
            <Button
              size="xs"
              variant="default"
              className="gts-btn-primary"
              leftSection={<IconRefresh size={14} />}
              onClick={() => triggerSync({ force: false })}
            >
              {t('catalog.deltaSync')}
            </Button>
            <Button
              size="xs"
              variant="default"
              className="gts-btn-ghost"
              onClick={() => triggerSync({ force: true })}
            >
              {t('catalog.forceReparse')}
            </Button>
            <Button
              size="xs"
              variant="default"
              className="gts-btn-ghost"
              leftSection={<IconWorldDownload size={14} />}
              onClick={() => triggerSync({ discover_all: true })}
            >
              {t('catalog.discoverAll')}
            </Button>
          </Group>
        </Group>
      </Paper>

      {banner && (
        <Alert
          className="gts-alert"
          data-tone={banner.type === 'success' ? 'success' : 'danger'}
          icon={
            banner.type === 'success' ? <IconCheck size={18} /> : <IconAlertTriangle size={18} />
          }
          withCloseButton
          onClose={() => setBanner(null)}
        >
          {banner.msg}
        </Alert>
      )}

      {/* Platform Feature Toggle: New-Account Hint Tour */}
      <Paper p="lg" radius="md" className="gts-panel-card">
        <Group justify="space-between" align="center" wrap="wrap" gap="md">
          <Stack gap={4}>
            <Group gap="xs" wrap="wrap">
              <Title order={4} className="brand-logo gts-section-heading">
                {t('onboardingTour.title')}
              </Title>
              <Badge
                variant="outline"
                size="xs"
                className="gts-status-badge"
                data-tone={tourEnabled ? 'success' : 'neutral'}
              >
                {tourEnabled ? t('onboardingTour.statusOn') : t('onboardingTour.statusOff')}
              </Badge>
            </Group>
            <Text size="sm" className="gts-text-muted">
              {t('onboardingTour.description')}
            </Text>
          </Stack>

          <Group gap="md" wrap="wrap">
            <Button
              size="xs"
              variant="default"
              className="gts-btn-secondary"
              leftSection={<IconSparkles size={14} />}
              onClick={triggerOnboardingTourPreview}
            >
              {t('onboardingTour.previewCta')}
            </Button>
            <Switch
              checked={tourEnabled}
              disabled={savingTour}
              size="md"
              label={tourEnabled ? t('onboardingTour.switchOn') : t('onboardingTour.switchOff')}
              onChange={(event) => handleToggleOnboardingTour(event.currentTarget.checked)}
            />
          </Group>
        </Group>
      </Paper>

      {syncStatus && (
        <Paper p="md" radius="md" className="gts-panel-card">
          <Stack gap="xs">
            <Group justify="space-between" wrap="wrap">
              <Badge
                variant="outline"
                size="sm"
                className="gts-status-badge"
                data-tone={syncStatus.is_running ? 'accent' : 'success'}
              >
                {syncStatus.is_running ? t('catalog.syncRunning') : t('catalog.syncCompleted')}
              </Badge>
              <Text size="xs" className="gts-text-muted">
                {t('catalog.reposProgress', {
                  completed: syncStatus.repos_completed,
                  total: syncStatus.repos_total,
                })}
              </Text>
            </Group>
            <Progress value={syncStatus.percent || 0} size="sm" radius="xl" />
            {syncStatus.last_error && (
              <Text size="xs" className="gts-text-muted">
                {t('catalog.lastWarning', { error: syncStatus.last_error })}
              </Text>
            )}
          </Stack>
        </Paper>
      )}

      <Paper p="lg" radius="md" className="gts-panel-card">
        <form onSubmit={handleAddRepo}>
          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
            <TextInput
              label={t('catalog.newSystemLabel')}
              placeholder={t('catalog.newSystemPlaceholder')}
              value={newName}
              onChange={(e) => setNewName(e.currentTarget.value)}
              required
              className="gts-input"
            />
            <TextInput
              label={t('catalog.newRepoLabel')}
              placeholder={t('catalog.newRepoPlaceholder')}
              value={newRepo}
              onChange={(e) => setNewRepo(e.currentTarget.value)}
              required
              className="gts-input"
            />
            <Group align="flex-end">
              <Button
                type="submit"
                fullWidth
                variant="default"
                className="gts-btn-primary"
                leftSection={<IconPlus size={15} />}
              >
                {t('catalog.registerRepo')}
              </Button>
            </Group>
          </SimpleGrid>
        </form>
      </Paper>

      <Paper p="lg" radius="md" className="gts-panel-card">
        {loading ? (
          <Center py="xl">
            <Loader size="md" />
          </Center>
        ) : (
          <Table.ScrollContainer minWidth={680}>
            <Table
              withRowBorders
              classNames={{
                thead: 'gts-army-table-head',
                th: 'gts-army-table-th',
                td: 'gts-army-table-td',
              }}
            >
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t('catalog.colSystem')}</Table.Th>
                  <Table.Th>{t('catalog.colRepo')}</Table.Th>
                  <Table.Th>{t('catalog.colFactions')}</Table.Th>
                  <Table.Th>{t('catalog.colSha')}</Table.Th>
                  <Table.Th>{t('catalog.colSynced')}</Table.Th>
                  <Table.Th ta="right" />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {systems.map((sys) => (
                  <Table.Tr key={sys.id}>
                    <Table.Td fw={700}>{sys.name}</Table.Td>
                    <Table.Td>{sys.github_repo}</Table.Td>
                    <Table.Td>
                      <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                        {t('catalog.factionsCount', { count: sys.factions_count })}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" className="gts-text-muted">
                        {sys.last_sync_sha ? sys.last_sync_sha.slice(0, 8) : t('catalog.pending')}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" className="gts-text-muted">
                        {sys.last_synced_at
                          ? new Intl.DateTimeFormat(locale, {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            }).format(new Date(sys.last_synced_at))
                          : t('catalog.notLoaded')}
                      </Text>
                    </Table.Td>
                    <Table.Td ta="right">
                      <ActionIcon
                        variant="default"
                        size="md"
                        className="gts-btn-danger"
                        aria-label={sys.name}
                        onClick={() => handleDeleteRepo(sys.id)}
                      >
                        <IconTrash size={15} />
                      </ActionIcon>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}
      </Paper>
    </Stack>
  );
}
