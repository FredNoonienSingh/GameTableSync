'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  Select,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconCheck,
  IconExternalLink,
  IconRefresh,
  IconSearch,
  IconSettings,
  IconTrash,
} from '@tabler/icons-react';

interface AdminClubRow {
  id: string;
  name: string;
  slug: string;
  owner_id: string;
  owner_name: string | null;
  tier: string;
  is_virtual?: boolean;
  tables_count: number;
  employees_count: number;
  bans_count: number;
}

import { getAuthJsonHeaders } from '../../../../lib/apiClient';

export default function SudoAdminClubsPage() {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations('SudoAdmin');

  const [clubs, setClubs] = useState<AdminClubRow[]>([]);
  const [tiers, setTiers] = useState<Record<string, { name?: string; display_label?: string; label?: string }>>({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const loadClubs = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, tRes] = await Promise.all([
        fetch('/api/admin/clubs', { headers: getAuthJsonHeaders() }),
        fetch('/api/billing/tiers'),
      ]);
      if (cRes.ok) setClubs(await cRes.json());
      if (tRes.ok) {
        const td = await tRes.json();
        setTiers(td.tiers || td || {});
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClubs();
  }, [loadClubs]);

  const tierOptions = useMemo(() => {
    const entries = Object.entries(tiers);
    if (entries.length === 0) {
      return [
        { value: 'tier_1', label: 'Outpost' },
        { value: 'tier_2', label: 'Stronghold' },
        { value: 'tier_3', label: 'Citadel' },
        { value: 'tier_4', label: 'Fortress of Terra' },
      ];
    }
    return entries.map(([key, cfg]) => ({
      value: key,
      label: cfg?.name || cfg?.display_label || cfg?.label || key,
    }));
  }, [tiers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clubs;
    return clubs.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        (c.owner_name || '').toLowerCase().includes(q)
    );
  }, [clubs, search]);

  const handleTierOverride = async (clubId: string, tier: string) => {
    setBanner(null);
    const res = await fetch(`/api/admin/clubs/${clubId}/tier`, {
      method: 'PUT',
      headers: getAuthJsonHeaders(),
      body: JSON.stringify({ tier }),
    });
    const data = await res.json().catch(() => ({}));
    setBanner({
      type: res.ok ? 'success' : 'error',
      msg: data.msg || (res.ok ? t('licenses.updateSuccess') : t('errors.tierUpdate')),
    });
    if (res.ok) await loadClubs();
  };

  const handleToggleVirtual = async (club: AdminClubRow, nextVirtual: boolean) => {
    setBanner(null);
    const res = await fetch(`/api/admin/clubs/${club.id}/virtual`, {
      method: 'PUT',
      headers: getAuthJsonHeaders(),
      body: JSON.stringify({ is_virtual: nextVirtual }),
    });
    const data = await res.json().catch(() => ({}));
    setBanner({
      type: res.ok ? 'success' : 'error',
      msg: data.msg || (res.ok ? t('licenses.updateSuccess') : t('errors.tierUpdate')),
    });
    if (res.ok) await loadClubs();
  };

  const handleTakeoverClub = (club: AdminClubRow) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('gts_selected_club_id', club.id);
    }
    router.push(`/${locale}/club?club=${encodeURIComponent(club.id)}`);
  };

  const handleDeleteClub = async (club: AdminClubRow) => {
    if (!window.confirm(t('clubs.confirmDelete', { name: club.name }))) return;
    setBanner(null);
    const res = await fetch(`/api/admin/clubs/${club.id}`, {
      method: 'DELETE',
      headers: getAuthJsonHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    setBanner({
      type: res.ok ? 'success' : 'error',
      msg: data.msg || (res.ok ? t('licenses.deleteSuccess') : t('errors.deleteClub')),
    });
    if (res.ok) await loadClubs();
  };

  return (
    <Stack gap="lg" className="gts-full-width">
      <Paper p="lg" radius="md" className="gts-panel-header">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Stack gap={4}>
            <Title order={2} className="brand-logo gts-army-title">
              {t('clubs.title')}
            </Title>
            <Text size="sm" className="gts-text-muted">
              {t('clubs.subtitle')}
            </Text>
          </Stack>
          <Tooltip label={t('header.refreshTooltip')}>
            <ActionIcon
              variant="default"
              size="lg"
              className="gts-btn-ghost"
              aria-label={t('header.refreshTooltip')}
              onClick={loadClubs}
            >
              <IconRefresh size={18} />
            </ActionIcon>
          </Tooltip>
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

      <Paper p="lg" radius="md" className="gts-panel-card">
        <Stack gap="md">
          <TextInput
            placeholder={t('clubs.searchPlaceholder')}
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            className="gts-input"
          />

          {loading ? (
            <Center py="xl">
              <Loader size="md" />
            </Center>
          ) : filtered.length === 0 ? (
            <div className="gts-empty-state">{t('clubs.empty')}</div>
          ) : (
            <Table.ScrollContainer minWidth={720}>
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
                    <Table.Th>{t('clubs.colClub')}</Table.Th>
                    <Table.Th>{t('clubs.colOwner')}</Table.Th>
                    <Table.Th>{t('clubs.colStats')}</Table.Th>
                    <Table.Th>{t('clubs.colMode')}</Table.Th>
                    <Table.Th>{t('clubs.colTier')}</Table.Th>
                    <Table.Th ta="right">{t('clubs.colActions')}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {filtered.map((club) => (
                    <Table.Tr key={club.id}>
                      <Table.Td>
                        <Stack gap={2}>
                          <Text size="sm" fw={700} className="gts-text-heading">
                            {club.name}
                          </Text>
                          <Text size="xs" className="gts-text-muted">
                            /s/{club.slug}
                          </Text>
                        </Stack>
                      </Table.Td>
                      <Table.Td>
                        <Text size="sm" className="gts-text-secondary">
                          {club.owner_name || t('clubs.unknownOwner')}
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <Group gap={6} wrap="wrap">
                          <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                            {t('clubs.tablesCount', { count: club.tables_count })}
                          </Badge>
                          <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                            {t('clubs.staffCount', { count: club.employees_count })}
                          </Badge>
                          <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                            {t('clubs.bansCount', { count: club.bans_count })}
                          </Badge>
                        </Group>
                      </Table.Td>
                      <Table.Td>
                        <Switch
                          size="xs"
                          label={club.is_virtual ? t('clubs.modeVirtual') : t('clubs.modeInPerson')}
                          checked={Boolean(club.is_virtual)}
                          onChange={(e) => handleToggleVirtual(club, e.currentTarget.checked)}
                        />
                      </Table.Td>
                      <Table.Td>
                        <Select
                          size="xs"
                          value={club.tier}
                          data={tierOptions}
                          onChange={(val) => val && handleTierOverride(club.id, val)}
                          className="gts-input"
                        />
                      </Table.Td>
                      <Table.Td ta="right">
                        <Group gap={6} justify="flex-end" wrap="nowrap">
                          <Tooltip label={t('clubs.takeoverTooltip')}>
                            <Button
                              size="xs"
                              variant="default"
                              className="gts-btn-primary"
                              leftSection={<IconSettings size={14} />}
                              onClick={() => handleTakeoverClub(club)}
                            >
                              {t('clubs.takeoverBtn')}
                            </Button>
                          </Tooltip>
                          <ActionIcon
                            component={Link}
                            href={`/${locale}/s/${club.slug}`}
                            variant="default"
                            size="md"
                            className="gts-btn-ghost"
                            aria-label={club.name}
                          >
                            <IconExternalLink size={15} />
                          </ActionIcon>
                          <Tooltip label={t('clubs.deleteTooltip')}>
                            <ActionIcon
                              variant="default"
                              size="md"
                              className="gts-btn-danger"
                              aria-label={t('clubs.deleteTooltip')}
                              onClick={() => handleDeleteClub(club)}
                            >
                              <IconTrash size={15} />
                            </ActionIcon>
                          </Tooltip>
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          )}
        </Stack>
      </Paper>
    </Stack>
  );
}
