'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import {
  Paper,
  Title,
  Text,
  Group,
  Stack,
  Badge,
  Button,
  Table,
  TextInput,
  Textarea,
  Select,
  Switch,
  SimpleGrid,
  Divider,
  NumberInput,
  Alert,
  ActionIcon,
  Box,
  Tabs,
  FileButton,
  Avatar,
} from '@mantine/core';
import {
  IconPlus,
  IconTrash,
  IconDeviceFloppy,
  IconLock,
  IconBrandDiscord,
  IconCheck,
  IconAlertTriangle,
  IconLayoutGrid,
  IconCalendarEvent,
  IconSettings,
  IconChevronLeft,
  IconChevronRight,
  IconBan,
  IconUsers,
  IconExternalLink,
  IconUpload,
  IconDeviceDesktop,
  IconQrcode,
} from '@tabler/icons-react';
import {
  BugReportSource,
  ClubOfferingFields,
  QRCodeModal,
  TacticalTableGrid,
  resolveClubTableStatus,
  type TacticalTableLabels,
  type TacticalTableProps,
} from '@gts/ui';
import {
  useClubManagement,
  getClubAuthHeaders,
  type ClubTableDto,
} from '../../../context/ClubManagementContext';
import { BugReportSection } from '../../../components/BugReportSection';
import { getAuthToken } from '../../../lib/apiClient';
import type { GameCategory } from '../../../lib/gameCategory';


interface TableReservationItem {
  id: string;
  source: 'reservation' | 'game';
  club_id: string;
  table_id: string | null;
  table_name: string;
  user_id: string;
  user_name: string;
  system: string;
  start_time: string;
  end_time: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  is_approved: boolean;
  note: string | null;
}

interface ClubMemberItem {
  id: string;
  user_id: string;
  display_name: string;
  email: string | null;
  discord_account: string | null;
  status: 'Pending' | 'Approved';
  created_at: string | null;
}

const WEEKDAY_HEADERS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

const WEEKDAY_ROWS = [
  { key: '0', label: 'Montag' },
  { key: '1', label: 'Dienstag' },
  { key: '2', label: 'Mittwoch' },
  { key: '3', label: 'Donnerstag' },
  { key: '4', label: 'Freitag' },
  { key: '5', label: 'Samstag' },
  { key: '6', label: 'Sonntag' },
];

const DEFAULT_OPENING_HOURS: Record<
  string,
  { is_open: boolean; open: string; close: string }
> = {
  '0': { is_open: true, open: '14:00', close: '22:00' },
  '1': { is_open: true, open: '14:00', close: '22:00' },
  '2': { is_open: true, open: '14:00', close: '22:00' },
  '3': { is_open: true, open: '14:00', close: '22:00' },
  '4': { is_open: true, open: '14:00', close: '23:00' },
  '5': { is_open: true, open: '10:00', close: '22:00' },
  '6': { is_open: false, open: '12:00', close: '18:00' },
};

export default function ClubOverviewPage() {
  const locale = useLocale();
  const tMgr = useTranslations('ClubManager');
  const tSf = useTranslations('Storefront');
  const tQr = useTranslations('QRCode');
  const [qrOpen, setQrOpen] = useState(false);
  const {
    clubDetail,
    selectedClubId,
    licenses,
    isOwner,
    isKeymaster,
    refreshClubData,
    refreshSession,
  } = useClubManagement();

  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    msg: string;
  } | null>(null);

  // Create Club Form (when user has an available license slot)
  const [newClubName, setNewClubName] = useState('');
  const [newClubCity, setNewClubCity] = useState('');
  const [newClubIsVirtual, setNewClubIsVirtual] = useState(false);
  const [newClubCategories, setNewClubCategories] = useState<GameCategory[]>([]);
  const [newClubSystems, setNewClubSystems] = useState<string[]>([]);
  const [selectedLicenseId, setSelectedLicenseId] = useState<string | null>(null);
  const [creatingClub, setCreatingClub] = useState(false);

  // Settings, Global Opening Hours, Privacy & Theme Form
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCategories, setEditCategories] = useState<GameCategory[]>([]);
  const [editSystems, setEditSystems] = useState<string[]>([]);
  const [editIsPrivate, setEditIsPrivate] = useState(false);
  const [editIsVirtual, setEditIsVirtual] = useState(false);
  const [editOnRequest, setEditOnRequest] = useState(false);
  const [editAllowVirtualGames, setEditAllowVirtualGames] = useState(false);
  const [editStreet, setEditStreet] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editZip, setEditZip] = useState('');
  const [editCountry, setEditCountry] = useState('DE');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editWebsite, setEditWebsite] = useState('');
  const [editStoreUrl, setEditStoreUrl] = useState('');
  const [openingHours, setOpeningHours] = useState<
    Record<string, { is_open: boolean; open: string; close: string }>
  >(DEFAULT_OPENING_HOURS);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Table Creation State
  const [tableName, setTableName] = useState('');
  const [tableDims, setTableDims] = useState('60" x 44"');
  const [tableMaxPlayers, setTableMaxPlayers] = useState<number>(4);
  const [tableSupportsWargaming, setTableSupportsWargaming] = useState(true);
  const [tableSupportsTCG, setTableSupportsTCG] = useState(false);
  const [tableSupportsRPG, setTableSupportsRPG] = useState(false);

  // Table Planner Calendar & Blocker State
  const [plannerMonth, setPlannerMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const now = new Date();
    return now.toISOString().slice(0, 10);
  });
  const [blockerTarget, setBlockerTarget] = useState<string>('ALL');
  const [blockerStart, setBlockerStart] = useState('14:00');
  const [blockerEnd, setBlockerEnd] = useState('22:00');
  const [blockerNote, setBlockerNote] = useState('');
  const [addingBlocker, setAddingBlocker] = useState(false);

  const [reservations, setReservations] = useState<TableReservationItem[]>([]);
  const [members, setMembers] = useState<ClubMemberItem[]>([]);

  useEffect(() => {
    if (clubDetail) {
      setEditName(clubDetail.name || '');
      setEditDesc(clubDetail.description || '');
      setEditCategories((clubDetail.categories as GameCategory[]) || []);
      setEditSystems(clubDetail.game_systems || []);
      setEditIsPrivate(Boolean(clubDetail.is_private));
      setEditIsVirtual(Boolean(clubDetail.is_virtual));
      setEditOnRequest(Boolean(clubDetail.opening_hours_on_request));
      setEditAllowVirtualGames(Boolean(clubDetail.allow_virtual_games));
      setEditStreet(clubDetail.address?.street || '');
      setEditCity(clubDetail.address?.city || '');
      setEditZip(clubDetail.address?.postal_code || '');
      setEditCountry(clubDetail.address?.country || 'DE');
      setEditEmail(clubDetail.contact?.email || '');
      setEditPhone(clubDetail.contact?.phone || '');
      setEditWebsite(clubDetail.contact?.website_url || '');
      setEditStoreUrl(clubDetail.contact?.online_store_url || '');
      setOpeningHours({
        ...DEFAULT_OPENING_HOURS,
        ...(clubDetail.opening_hours || {}),
      });
    }
  }, [clubDetail]);

  const loadReservationsAndMembers = useCallback(async () => {
    if (!selectedClubId) return;
    const headers = getClubAuthHeaders();
    try {
      const [resResp, memResp] = await Promise.all([
        fetch(`/api/clubs/${selectedClubId}/reservations`, { headers }),
        fetch(`/api/clubs/${selectedClubId}/members`, { headers }),
      ]);
      if (resResp.ok) {
        setReservations(await resResp.json());
      }
      if (memResp.ok) {
        setMembers(await memResp.json());
      }
    } catch {
      // ignore
    }
  }, [selectedClubId]);

  useEffect(() => {
    loadReservationsAndMembers();
  }, [loadReservationsAndMembers]);

  const availableLicenses = useMemo(
    () =>
      licenses.filter(
        (l) =>
          l.status === 'active' &&
          (l.can_create_additional_store ??
            (typeof l.remaining_store_slots === 'number'
              ? l.remaining_store_slots > 0
              : !l.club_id))
      ),
    [licenses]
  );

  const handleCreateClub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClubName.trim()) return;
    setCreatingClub(true);
    setStatusBanner(null);
    try {
      const res = await fetch('/api/clubs', {
        method: 'POST',
        headers: getClubAuthHeaders(),
        body: JSON.stringify({
          name: newClubName.trim(),
          is_virtual: newClubIsVirtual,
          address_city: newClubIsVirtual ? null : newClubCity.trim() || null,
          categories: newClubCategories,
          game_systems: newClubSystems,
          license_id: selectedLicenseId || availableLicenses[0]?.id || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusBanner({ type: 'error', msg: data.msg || tMgr('overview.createError') });
        return;
      }
      setStatusBanner({ type: 'success', msg: data.msg });
      setNewClubName('');
      setNewClubCity('');
      setNewClubIsVirtual(false);
      await refreshSession();
    } finally {
      setCreatingClub(false);
    }
  };

  const handleUploadLogo = async (file: File | null) => {
    if (!file || !selectedClubId) return;
    setUploadingLogo(true);
    setStatusBanner(null);

    const token = getAuthToken();

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(`/api/clubs/${selectedClubId}/logo`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setStatusBanner({ type: 'success', msg: data.msg });
        await refreshClubData();
      } else {
        setStatusBanner({ type: 'error', msg: data.msg || tMgr('overview.logoUploadError') });
      }
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSaveClubSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClubId) return;
    setSavingSettings(true);
    setStatusBanner(null);

    try {
      const res = await fetch(`/api/clubs/${selectedClubId}`, {
        method: 'PUT',
        headers: getClubAuthHeaders(),
        body: JSON.stringify({
          name: editName.trim(),
          description: editDesc.trim(),
          categories: editCategories,
          game_systems: editSystems,
          is_private: editIsPrivate,
          is_virtual: editIsVirtual,
          opening_hours_on_request: editIsVirtual ? false : editOnRequest,
          allow_virtual_games: editIsVirtual ? true : editAllowVirtualGames,
          address_street: editIsVirtual ? null : editStreet.trim(),
          address_city: editIsVirtual ? null : editCity.trim(),
          address_postal_code: editIsVirtual ? null : editZip.trim(),
          address_country: editIsVirtual ? null : editCountry.trim(),
          contact_email: editEmail.trim(),
          contact_phone: editPhone.trim(),
          website_url: editWebsite.trim(),
          online_store_url: editStoreUrl.trim(),
          opening_hours: editIsVirtual ? null : openingHours,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatusBanner({ type: 'success', msg: data.msg });
        await refreshClubData();
      } else {
        setStatusBanner({ type: 'error', msg: data.msg || tMgr('common.saveError') });
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClubId || !tableName.trim()) return;
    setStatusBanner(null);

    const res = await fetch(`/api/clubs/${selectedClubId}/tables`, {
      method: 'POST',
      headers: getClubAuthHeaders(),
      body: JSON.stringify({
        name: tableName.trim(),
        dimensions: tableDims.trim(),
        max_players: tableMaxPlayers,
        supports_wargaming: tableSupportsWargaming,
        supports_tcg: tableSupportsTCG,
        supports_rpg: tableSupportsRPG,
        is_active: true,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setStatusBanner({ type: 'success', msg: data.msg });
      setTableName('');
      await refreshClubData();
    } else {
      setStatusBanner({ type: 'error', msg: data.msg || tMgr('overview.tableCreateError') });
    }
  };

  const handleToggleTableActive = async (table: ClubTableDto) => {
    if (!selectedClubId) return;
    const res = await fetch(`/api/clubs/${selectedClubId}/tables/${table.id}`, {
      method: 'PUT',
      headers: getClubAuthHeaders(),
      body: JSON.stringify({ is_active: !table.is_active }),
    });
    if (res.ok) {
      await refreshClubData();
    }
  };

  const handleDeleteTable = async (tableId: string) => {
    if (!selectedClubId) return;
    const res = await fetch(`/api/clubs/${selectedClubId}/tables/${tableId}`, {
      method: 'DELETE',
      headers: getClubAuthHeaders(),
    });
    if (res.ok) {
      await refreshClubData();
    }
  };

  const handleAddBlocker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clubDetail || !selectedDate || !blockerStart || !blockerEnd) return;
    setAddingBlocker(true);
    setStatusBanner(null);

    try {
      const targetTables =
        blockerTarget === 'ALL'
          ? clubDetail.tables
          : clubDetail.tables.filter((t) => t.id === blockerTarget);

      await Promise.all(
        targetTables.map((t) =>
          fetch(`/api/clubs/tables/${t.id}/schedules`, {
            method: 'POST',
            headers: getClubAuthHeaders(),
            body: JSON.stringify({
              specific_date: selectedDate,
              open_time: blockerStart,
              close_time: blockerEnd,
              is_blocked: true,
              note: blockerNote.trim() || 'Blocker',
            }),
          })
        )
      );

      setStatusBanner({ type: 'success', msg: tMgr('overview.blockerAddedSuccess') });
      setBlockerNote('');
      await refreshClubData();
    } finally {
      setAddingBlocker(false);
    }
  };

  const handleDeleteBlocker = async (tableId: string, scheduleId: string) => {
    const res = await fetch(`/api/clubs/tables/${tableId}/schedules/${scheduleId}`, {
      method: 'DELETE',
      headers: getClubAuthHeaders(),
    });
    if (res.ok) {
      await refreshClubData();
    }
  };

  const handleUpdateReservationStatus = async (
    item: TableReservationItem,
    newStatus: 'Approved' | 'Rejected' | 'Pending' | 'Deleted'
  ) => {
    if (!selectedClubId) return;
    const res = await fetch(`/api/clubs/${selectedClubId}/reservations/${item.id}/status`, {
      method: 'PUT',
      headers: getClubAuthHeaders(),
      body: JSON.stringify({ status: newStatus, source: item.source }),
    });
    const data = await res.json();
    if (res.ok) {
      setStatusBanner({ type: 'success', msg: data.msg });
      await loadReservationsAndMembers();
    } else {
      setStatusBanner({ type: 'error', msg: data.msg });
    }
  };

  const handleUpdateMemberStatus = async (memberId: string, newStatus: 'Approved' | 'Deleted') => {
    if (!selectedClubId) return;
    const res = await fetch(`/api/clubs/${selectedClubId}/members/${memberId}`, {
      method: newStatus === 'Deleted' ? 'DELETE' : 'PUT',
      headers: getClubAuthHeaders(),
      body: newStatus === 'Deleted' ? undefined : JSON.stringify({ status: newStatus }),
    });
    const data = await res.json();
    if (res.ok) {
      setStatusBanner({ type: 'success', msg: data.msg });
      await loadReservationsAndMembers();
    }
  };

  // Monthly Calendar Cells for Table Planner
  const calendarDays = useMemo(() => {
    const year = plannerMonth.getFullYear();
    const month = plannerMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = lastDay.getDate();

    const cells: { dateStr: string; dayNum: number; weekdayKey: string }[] = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ dateStr: '', dayNum: 0, weekdayKey: '0' });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d);
      const wk = String((dt.getDay() + 6) % 7);
      const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ dateStr: ds, dayNum: d, weekdayKey: wk });
    }
    return cells;
  }, [plannerMonth]);

  const allBlockers = useMemo(() => {
    if (!clubDetail?.tables) return [];
    return clubDetail.tables.flatMap((t) =>
      (t.schedules || [])
        .filter((s) => s.is_blocked && s.specific_date)
        .map((s) => ({
          ...s,
          table_id: t.id,
          table_name: t.name,
        }))
    );
  }, [clubDetail?.tables]);

  if (!clubDetail) {
    return (
      <Stack gap="lg" className="gts-full-width">
        <Paper p="xl" radius="md" withBorder className="gts-panel-header gts-form">
          <Badge variant="outline" className="gts-tier-badge" mb="xs">
            {tMgr('overview.onboardingBadge')}
          </Badge>
          <Title order={2} className="brand-logo gts-army-title" mb="md">
            {tMgr('overview.onboardingTitle')}
          </Title>

          {statusBanner && (
            <Alert
              className="gts-alert"
              data-tone={statusBanner.type === 'success' ? 'success' : 'danger'}
              mb="md"
            >
              {statusBanner.msg}
            </Alert>
          )}

          <form onSubmit={handleCreateClub}>
            <Group mb="sm">
              <Switch
                size="sm"
                label={tMgr('overview.virtualSwitchLabel')}
                description={tMgr('overview.virtualSwitchDesc')}
                checked={newClubIsVirtual}
                onChange={(e) => setNewClubIsVirtual(e.currentTarget.checked)}
              />
            </Group>
            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md" mb="md" className="gts-align-end">
              <TextInput
                label={tMgr('overview.nameLabel')}
                placeholder={tMgr('overview.namePlaceholder')}
                required
                value={newClubName}
                onChange={(e) => setNewClubName(e.currentTarget.value)}
              />
              {!newClubIsVirtual && (
                <TextInput
                  label={tMgr('overview.cityLabel')}
                  placeholder={tMgr('overview.cityPlaceholder')}
                  value={newClubCity}
                  onChange={(e) => setNewClubCity(e.currentTarget.value)}
                />
              )}
              {availableLicenses.length > 0 && (
                <Select
                  label={tMgr('overview.licenseLabel')}
                  value={selectedLicenseId || availableLicenses[0]?.id}
                  onChange={setSelectedLicenseId}
                  data={availableLicenses.map((l) => {
                    const isMulti =
                      l.license_type === 'multi_store_host' ||
                      l.license_type === 'combined' ||
                      l.tier === 'tier_4';
                    const slotInfo =
                      typeof l.remaining_store_slots === 'number'
                        ? tMgr('overview.licenseSlotsFree', { count: l.remaining_store_slots })
                        : '';
                    return {
                      value: l.id,
                      label: `${l.tier_details?.name || l.tier} (${
                        isMulti ? tMgr('overview.licenseMulti') : tMgr('overview.licenseSingle')
                      }${slotInfo})`,
                    };
                  })}
                />
              )}
            </SimpleGrid>
            <Box mb="md">
              <ClubOfferingFields
                compact
                categories={newClubCategories}
                onCategoriesChange={setNewClubCategories}
                systems={newClubSystems}
                onSystemsChange={setNewClubSystems}
              />
            </Box>
            <Button
              type="submit"
              variant="default"
              className="gts-btn-primary"
              loading={creatingClub}
              leftSection={<IconPlus size={16} />}
            >
              {tMgr('overview.createClubBtn')}
            </Button>
          </form>
        </Paper>
      </Stack>
    );
  }

  const tierLimits = clubDetail.tier_limits;
  const currentTablesCount = clubDetail.tables?.length || 0;
  const maxTables = tierLimits?.max_tables ?? 4;
  const isAtTableLimit = currentTablesCount >= maxTables;
  const isCitadelOrAbove =
    clubDetail.tier === 'tier_3' ||
    clubDetail.tier === 'tier_4' ||
    Boolean((tierLimits as any)?.can_edit_logo_and_description);

  const tableStatusLabels: TacticalTableLabels = {
    badgeOpen: tSf('tableHud.badgeOpen'),
    badgeEngaged: tSf('tableHud.badgeEngaged'),
    badgeOnRequest: tSf('tableHud.badgeOnRequest'),
    badgeOffline: tSf('tableHud.badgeOffline'),
    footerReady: tSf('tableHud.footerReady'),
    footerAvailableNow: tSf('tableHud.footerAvailableNow'),
    footerOnRequest: tSf('tableHud.footerOnRequest'),
    footerRequestSlot: tSf('tableHud.footerRequestSlot'),
    footerOffline: tSf('tableHud.footerOffline'),
    footerUnavailable: tSf('tableHud.footerUnavailable'),
    footerInSession: tSf('tableHud.footerInSession'),
    footerUntil: String(tSf.raw('tableHud.footerUntil')),
  };

  const tacticalTableItems: TacticalTableProps[] = (clubDetail.tables || []).map((t) => {
    const now = new Date();
    const resolved = resolveClubTableStatus({
      tableId: t.id,
      isActive: t.is_active !== false,
      mode: 'live',
      checkStart: now,
      checkEnd: now,
      openingHours: editOnRequest ? null : openingHours,
      openingHoursOnRequest: Boolean(editOnRequest),
      bookings: reservations,
      blockers: (t.schedules || []).filter((s) => s.is_blocked),
      approvedOnly: true,
    });
    const supportsWargaming = Boolean(t.supports_wargaming ?? t.supports_tabletop);
    return {
      id: t.id,
      name: t.name,
      category: supportsWargaming ? 'wargaming' : 'card_board',
      status: resolved.status,
      occupiedUntil: resolved.occupiedUntil,
      dimensionsLabel: t.dimensions || (supportsWargaming ? '60" × 44"' : 'TCG / RPG Pod'),
    };
  });

  const selectedDayReservations = reservations.filter((r) =>
    r.start_time.startsWith(selectedDate)
  );
  const selectedDayBlockers = allBlockers.filter(
    (b) => b.specific_date === selectedDate
  );
  const pendingReservationsCount = reservations.filter((r) => !r.is_approved).length;
  const pendingMembersCount = members.filter((m) => m.status === 'Pending').length;
  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <Stack gap="lg" className="gts-full-width">
      <Paper p="lg" radius="md" withBorder className="gts-panel-header">
        <Group justify="space-between" align="center" wrap="wrap">
          <Group gap="sm">
            <Title order={2} className="brand-logo gts-army-title">
              {clubDetail.name.toUpperCase()}
            </Title>
            <Badge variant="outline" size="sm" className="brand-logo gts-tier-badge">
              {tierLimits?.display_label || clubDetail.tier}
            </Badge>
            {clubDetail.is_virtual ? (
              <Badge
                variant="outline"
                size="sm"
                className="gts-status-badge"
                data-tone="accent"
                leftSection={<IconDeviceDesktop size={12} />}
              >
                {tMgr('overview.virtualBadge')}
              </Badge>
            ) : (
              <Badge
                variant="outline"
                size="sm"
                className="gts-status-badge"
                data-tone={isAtTableLimit ? 'danger' : 'success'}
              >
                {tMgr('overview.tablesCountBadge', {
                  current: currentTablesCount,
                  max: maxTables,
                })}
              </Badge>
            )}
            {clubDetail.is_private && (
              <Badge variant="outline" className="gts-status-badge" data-tone="muted">
                {tMgr('overview.privateBadge')}
              </Badge>
            )}
          </Group>

          <Group gap="xs">
            {pendingMembersCount > 0 && (
              <Badge variant="outline" className="gts-status-badge" data-tone="warning">
                {tMgr('overview.pendingMembersBadge', { count: pendingMembersCount })}
              </Badge>
            )}
            <Button
              component={Link}
              href={`/${locale}/club/public-page`}
              size="xs"
              variant="default"
              className="gts-btn-ghost"
              leftSection={<IconSettings size={14} />}
            >
              {tMgr('overview.setupPreviewBtn')}
            </Button>
            <Button
              size="xs"
              variant="default"
              className="gts-btn-ghost"
              leftSection={<IconQrcode size={14} />}
              onClick={() => setQrOpen(true)}
            >
              {tQr('storeBtn')}
            </Button>
            <Button
              component={Link}
              href={`/${locale}/s/${clubDetail.slug}`}
              size="xs"
              variant="default"
              className="gts-btn-secondary"
              rightSection={<IconExternalLink size={14} />}
            >
              {tMgr('overview.publicPageBtn')}
            </Button>
          </Group>
        </Group>
      </Paper>

      {statusBanner && (
        <Alert
          className="gts-alert"
          data-tone={statusBanner.type === 'success' ? 'success' : 'danger'}
          icon={
            statusBanner.type === 'success' ? (
              <IconCheck size={18} />
            ) : (
              <IconAlertTriangle size={18} />
            )
          }
          withCloseButton
          onClose={() => setStatusBanner(null)}
        >
          {statusBanner.msg}
        </Alert>
      )}

      <Tabs
        key={`${clubDetail.id}-${clubDetail.is_virtual ? 'virtual' : 'physical'}`}
        defaultValue={
          clubDetail.is_virtual
            ? isKeymaster
              ? 'members'
              : 'settings'
            : 'planner'
        }
        variant="pills"
        className="gts-pill-tabs"
        radius="md"
      >
        <Tabs.List mb="md">
          {!clubDetail.is_virtual && (
            <Tabs.Tab value="planner" leftSection={<IconCalendarEvent size={16} />}>
              {tMgr('overview.tabPlanner')}
            </Tabs.Tab>
          )}
          {!clubDetail.is_virtual && (
            <Tabs.Tab value="tables" leftSection={<IconLayoutGrid size={16} />}>
              {tMgr('overview.tabTables', { current: currentTablesCount, max: maxTables })}
            </Tabs.Tab>
          )}
          {isKeymaster && (
            <Tabs.Tab value="members" leftSection={<IconUsers size={16} />}>
              {tMgr('overview.tabMembers', { count: members.length })}
            </Tabs.Tab>
          )}
          {isOwner && (
            <Tabs.Tab value="settings" leftSection={<IconSettings size={16} />}>
              {tMgr('overview.tabSettings')}
            </Tabs.Tab>
          )}
        </Tabs.List>

        {/* =========================================================
            TAB 1: CALENDAR VIEW IN THE TABLE PLANNER (BLOCKERS + LFG APPROVALS)
           ========================================================= */}
        <Tabs.Panel value="planner">
          <Stack gap="lg">
            <Paper p="lg" radius="md" withBorder className="gts-panel-card gts-form">
              <Group justify="space-between" mb="md" wrap="wrap">
                <Group gap="xs">
                  <IconCalendarEvent size={18} className="gts-section-icon" />
                  <Text className="gts-section-heading">{tMgr('overview.calendarTitle')}</Text>
                </Group>

                <Group gap="xs">
                  <ActionIcon
                    variant="default"
                    className="gts-icon-btn"
                    onClick={() =>
                      setPlannerMonth(
                        (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                      )
                    }
                  >
                    <IconChevronLeft size={16} />
                  </ActionIcon>
                  <Badge size="md" variant="outline" className="brand-logo gts-tier-badge">
                    {plannerMonth.toLocaleDateString(locale, {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </Badge>
                  <ActionIcon
                    variant="default"
                    className="gts-icon-btn"
                    onClick={() =>
                      setPlannerMonth(
                        (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                      )
                    }
                  >
                    <IconChevronRight size={16} />
                  </ActionIcon>
                </Group>
              </Group>

              {isKeymaster && clubDetail.tables.length > 0 && (
                <form onSubmit={handleAddBlocker}>
                  <SimpleGrid cols={{ base: 1, sm: 6 }} spacing="sm" mb="md" className="gts-align-end">
                    <Select
                      label={tMgr('overview.blockerTableLabel')}
                      size="xs"
                      value={blockerTarget}
                      onChange={(v) => setBlockerTarget(v || 'ALL')}
                      data={[
                        { value: 'ALL', label: tMgr('overview.blockerAllTables') },
                        ...clubDetail.tables.map((t) => ({ value: t.id, label: t.name })),
                      ]}
                    />
                    <TextInput
                      label={tMgr('overview.blockerDateLabel')}
                      type="date"
                      size="xs"
                      required
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.currentTarget.value)}
                    />
                    <TextInput
                      label={tMgr('overview.blockerFromLabel')}
                      type="time"
                      size="xs"
                      required
                      value={blockerStart}
                      onChange={(e) => setBlockerStart(e.currentTarget.value)}
                    />
                    <TextInput
                      label={tMgr('overview.blockerToLabel')}
                      type="time"
                      size="xs"
                      required
                      value={blockerEnd}
                      onChange={(e) => setBlockerEnd(e.currentTarget.value)}
                    />
                    <TextInput
                      label={tMgr('overview.blockerReasonLabel')}
                      placeholder={tMgr('overview.blockerReasonPlaceholder')}
                      size="xs"
                      value={blockerNote}
                      onChange={(e) => setBlockerNote(e.currentTarget.value)}
                    />
                    <Button
                      type="submit"
                      size="xs"
                      variant="default"
                      className="gts-btn-danger"
                      loading={addingBlocker}
                      leftSection={<IconBan size={14} />}
                    >
                      {tMgr('overview.addBlockerBtn')}
                    </Button>
                  </SimpleGrid>
                </form>
              )}

              <Box>
                <div className="gts-calendar-grid">
                  {(['0', '1', '2', '3', '4', '5', '6'] as const).map((dKey) => (
                    <div key={dKey} className="gts-calendar-weekday">
                      {tMgr(`weekdaysShort.${dKey}`)}
                    </div>
                  ))}
                </div>

                <div className="gts-calendar-grid">
                  {calendarDays.map((cell, idx) => {
                    if (!cell.dateStr) {
                      return (
                        <div key={`empty-${idx}`} className="gts-calendar-cell" data-empty="true" />
                      );
                    }

                    const dayHourCfg = openingHours[cell.weekdayKey] || {
                      is_open: true,
                      open: '14:00',
                      close: '22:00',
                    };
                    const dayBlockers = allBlockers.filter(
                      (b) => b.specific_date === cell.dateStr
                    );
                    const dayRes = reservations.filter((r) =>
                      r.start_time.startsWith(cell.dateStr)
                    );
                    const isSelected = selectedDate === cell.dateStr;

                    return (
                      <div
                        key={cell.dateStr}
                        className="gts-calendar-cell"
                        data-closed={!editOnRequest && !dayHourCfg.is_open}
                        data-selected={isSelected}
                        data-today={cell.dateStr === todayStr}
                        data-has-blocker={dayBlockers.length > 0}
                        data-has-pending={dayRes.some((r) => !r.is_approved)}
                        onClick={() => setSelectedDate(cell.dateStr)}
                      >
                        <div className="gts-calendar-cell-head">
                          <span className="gts-calendar-daynum">{cell.dayNum}</span>
                          <span className="gts-calendar-hours">
                            {editOnRequest
                              ? tMgr('common.onRequestShort')
                              : dayHourCfg.is_open
                                ? `${dayHourCfg.open}–${dayHourCfg.close}`
                                : tMgr('common.closedShort')}
                          </span>
                        </div>

                        <div className="gts-calendar-entries">
                          {dayBlockers.map((b) => (
                            <span key={b.id} className="gts-calendar-dot" data-kind="blocker">
                              🔒 {b.table_name}: {b.open_time}–{b.close_time}
                            </span>
                          ))}

                          {dayRes.map((r) => (
                            <span
                              key={`${r.source}-${r.id}`}
                              className="gts-calendar-dot"
                              data-kind={r.is_approved ? 'approved' : 'pending'}
                            >
                              {r.table_name}: {r.user_name}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Box>
            </Paper>

            <Paper p="lg" radius="md" withBorder className="gts-panel-card">
              <Group justify="space-between" mb="md" wrap="wrap">
                <Text className="gts-section-heading">
                  {tMgr('overview.dailyOverviewTitle', {
                    date: new Date(selectedDate).toLocaleDateString(locale),
                  })}
                </Text>
                <Badge variant="outline" className="gts-game-meta-tag">
                  {tMgr('overview.dailyOverviewBadge', {
                    blockers: selectedDayBlockers.length,
                    reservations: selectedDayReservations.length,
                  })}
                </Badge>
              </Group>

              {selectedDayBlockers.length > 0 && (
                <Stack gap="xs" mb="md">
                  {selectedDayBlockers.map((b) => (
                    <Group
                      key={b.id}
                      justify="space-between"
                      p="xs"
                      className="gts-subcard-accent"
                      data-tone="danger"
                    >
                      <Group gap="sm">
                        <Badge size="xs" variant="outline" className="gts-status-badge" data-tone="danger">
                          {tMgr('overview.blockerBadge')}
                        </Badge>
                        <Text size="xs" fw={700} className="gts-text-heading">
                          {b.table_name}
                        </Text>
                        <Text size="xs" className="gts-text-muted">
                          {b.open_time} – {b.close_time} {b.note ? `• ${b.note}` : ''}
                        </Text>
                      </Group>
                      {isKeymaster && (
                        <ActionIcon
                          size="sm"
                          variant="default"
                          className="gts-icon-btn-danger"
                          onClick={() => handleDeleteBlocker(b.table_id, b.id)}
                        >
                          <IconTrash size={14} />
                        </ActionIcon>
                      )}
                    </Group>
                  ))}
                </Stack>
              )}

              {selectedDayReservations.length === 0 ? (
                <div className="gts-empty-state">{tMgr('overview.noReservationsDay')}</div>
              ) : (
                <Table striped highlightOnHover className="gts-data-table">
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>{tMgr('overview.colTable')}</Table.Th>
                      <Table.Th>{tMgr('overview.colTime')}</Table.Th>
                      <Table.Th>{tMgr('common.player')}</Table.Th>
                      <Table.Th>{tMgr('common.system')}</Table.Th>
                      <Table.Th>{tMgr('common.status')}</Table.Th>
                      {isKeymaster && <Table.Th>{tMgr('overview.colApproval')}</Table.Th>}
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {selectedDayReservations.map((r) => (
                      <Table.Tr key={`${r.source}-${r.id}`}>
                        <Table.Td fw={700}>{r.table_name}</Table.Td>
                        <Table.Td>
                          {new Date(r.start_time).toLocaleTimeString(locale, {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          –{' '}
                          {new Date(r.end_time).toLocaleTimeString(locale, {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Table.Td>
                        <Table.Td>{r.user_name}</Table.Td>
                        <Table.Td>{r.system}</Table.Td>
                        <Table.Td>
                          <Badge
                            size="xs"
                            variant="outline"
                            className="gts-status-badge"
                            data-tone={r.is_approved ? 'success' : 'warning'}
                          >
                            {r.is_approved
                              ? tMgr('overview.statusApproved')
                              : tMgr('overview.statusPending')}
                          </Badge>
                        </Table.Td>
                        {isKeymaster && (
                          <Table.Td>
                            <Group gap={6} wrap="nowrap">
                              {!r.is_approved ? (
                                <Button
                                  size="xs"
                                  variant="default"
                                  className="gts-btn-success"
                                  onClick={() => handleUpdateReservationStatus(r, 'Approved')}
                                >
                                  {tMgr('overview.approveBtn')}
                                </Button>
                              ) : (
                                <Button
                                  size="xs"
                                  variant="default"
                                  className="gts-btn-ghost"
                                  onClick={() => handleUpdateReservationStatus(r, 'Pending')}
                                >
                                  {tMgr('overview.pauseBtn')}
                                </Button>
                              )}
                              {r.source === 'reservation' && (
                                <ActionIcon
                                  variant="default"
                                  className="gts-icon-btn-danger"
                                  size="sm"
                                  onClick={() => handleUpdateReservationStatus(r, 'Deleted')}
                                >
                                  <IconTrash size={14} />
                                </ActionIcon>
                              )}
                            </Group>
                          </Table.Td>
                        )}
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              )}
            </Paper>
          </Stack>
        </Tabs.Panel>

        {/* =========================================================
            TAB 2: TABLES & LIVE FLOOR PLAN
           ========================================================= */}
        <Tabs.Panel value="tables">
          <Stack gap="lg">
            <Paper p="lg" radius="md" withBorder className="gts-panel-card gts-form">
              <Group gap="xs" mb="md">
                <IconLayoutGrid size={18} className="gts-section-icon" />
                <Text className="gts-section-heading">
                  {tMgr('overview.tablesSectionTitle', {
                    current: currentTablesCount,
                    max: maxTables,
                  })}
                </Text>
              </Group>

              {isOwner && (
                <form onSubmit={handleCreateTable}>
                  <SimpleGrid cols={{ base: 1, sm: 4 }} spacing="md" mb="md" className="gts-align-end">
                    <TextInput
                      label={tMgr('overview.tableNameLabel')}
                      placeholder={tMgr('overview.tableNamePlaceholder')}
                      required
                      disabled={isAtTableLimit}
                      value={tableName}
                      onChange={(e) => setTableName(e.currentTarget.value)}
                    />
                    <TextInput
                      label={tMgr('overview.dimensionsLabel')}
                      placeholder='60" x 44"'
                      disabled={isAtTableLimit}
                      value={tableDims}
                      onChange={(e) => setTableDims(e.currentTarget.value)}
                    />
                    <NumberInput
                      label={tMgr('overview.maxPlayersLabel')}
                      min={2}
                      max={16}
                      disabled={isAtTableLimit}
                      value={tableMaxPlayers}
                      onChange={(v) => setTableMaxPlayers(Number(v) || 4)}
                    />
                    <Button
                      type="submit"
                      variant="default"
                      className="gts-btn-primary"
                      disabled={isAtTableLimit}
                      leftSection={<IconPlus size={14} />}
                    >
                      {isAtTableLimit
                        ? tMgr('overview.tierLimitReached')
                        : tMgr('overview.createTableBtn')}
                    </Button>
                  </SimpleGrid>

                  <Group gap="lg" mb="md">
                    <Switch
                      size="xs"
                      label={tMgr('overview.wargamingTabletopLabel')}
                      disabled={isAtTableLimit}
                      checked={tableSupportsWargaming}
                      onChange={(e) => setTableSupportsWargaming(e.currentTarget.checked)}
                    />
                    <Switch
                      size="xs"
                      label="TCG"
                      disabled={isAtTableLimit}
                      checked={tableSupportsTCG}
                      onChange={(e) => setTableSupportsTCG(e.currentTarget.checked)}
                    />
                    <Switch
                      size="xs"
                      label="RPG"
                      disabled={isAtTableLimit}
                      checked={tableSupportsRPG}
                      onChange={(e) => setTableSupportsRPG(e.currentTarget.checked)}
                    />
                  </Group>
                </form>
              )}

              {tacticalTableItems.length > 0 && (
                <Box my="md" data-gts-theme={clubDetail.theme_config?.preset || 'gts'}>
                  <TacticalTableGrid tables={tacticalTableItems} labels={tableStatusLabels} />
                </Box>
              )}

              {clubDetail.tables.length > 0 && (
                <Table striped highlightOnHover className="gts-data-table">
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>{tMgr('overview.colTable')}</Table.Th>
                      <Table.Th>{tMgr('overview.colCategories')}</Table.Th>
                      <Table.Th>{tMgr('overview.colDimensions')}</Table.Th>
                      <Table.Th>{tMgr('common.status')}</Table.Th>
                      {isOwner && <Table.Th>{tMgr('common.delete')}</Table.Th>}
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {clubDetail.tables.map((t) => {
                      const supportsWargaming = Boolean(
                        t.supports_wargaming ?? t.supports_tabletop
                      );
                      return (
                        <Table.Tr key={t.id}>
                          <Table.Td fw={700}>{t.name}</Table.Td>
                          <Table.Td>
                            <Group gap={4}>
                              {supportsWargaming && (
                                <Badge size="xs" variant="outline" className="gts-status-badge">
                                  Wargaming
                                </Badge>
                              )}
                              {t.supports_tcg && (
                                <Badge
                                  size="xs"
                                  variant="outline"
                                  className="gts-status-badge"
                                  data-tone="accent"
                                >
                                  TCG
                                </Badge>
                              )}
                              {t.supports_rpg && (
                                <Badge
                                  size="xs"
                                  variant="outline"
                                  className="gts-status-badge"
                                  data-tone="gold"
                                >
                                  RPG
                                </Badge>
                              )}
                            </Group>
                          </Table.Td>
                          <Table.Td>
                            {t.dimensions || 'Standard'} ({tMgr('overview.playersUnit', { count: t.max_players })})
                          </Table.Td>
                          <Table.Td>
                            <Switch
                              size="xs"
                              checked={t.is_active}
                              disabled={!isOwner}
                              onChange={() => handleToggleTableActive(t)}
                              label={
                                t.is_active
                                  ? tMgr('overview.tableActive')
                                  : tMgr('overview.tablePaused')
                              }
                            />
                          </Table.Td>
                          {isOwner && (
                            <Table.Td>
                              <ActionIcon
                                variant="default"
                                className="gts-icon-btn-danger"
                                onClick={() => handleDeleteTable(t.id)}
                              >
                                <IconTrash size={16} />
                              </ActionIcon>
                            </Table.Td>
                          )}
                        </Table.Tr>
                      );
                    })}
                  </Table.Tbody>
                </Table>
              )}
            </Paper>
          </Stack>
        </Tabs.Panel>

        {/* =========================================================
            TAB 3: MEMBERS & JOIN REQUEST APPROVALS (OUTPOST / PRIVATE)
           ========================================================= */}
        {isKeymaster && (
          <Tabs.Panel value="members">
            <Paper p="lg" radius="md" withBorder className="gts-panel-card">
              <Group gap="xs" mb="md">
                <IconUsers size={18} className="gts-section-icon" />
                <Text className="gts-section-heading">
                  {tMgr('overview.membersSectionTitle', { count: members.length })}
                </Text>
              </Group>

              {members.length === 0 ? (
                <div className="gts-empty-state">{tMgr('overview.noMembers')}</div>
              ) : (
                <Table striped highlightOnHover className="gts-data-table">
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>{tMgr('common.player')}</Table.Th>
                      <Table.Th>Discord</Table.Th>
                      <Table.Th>{tMgr('common.status')}</Table.Th>
                      <Table.Th>{tMgr('common.action')}</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {members.map((m) => (
                      <Table.Tr key={m.id}>
                        <Table.Td fw={700}>{m.display_name}</Table.Td>
                        <Table.Td>{m.discord_account || '—'}</Table.Td>
                        <Table.Td>
                          <Badge
                            size="xs"
                            variant="outline"
                            className="gts-status-badge"
                            data-tone={m.status === 'Approved' ? 'success' : 'warning'}
                          >
                            {m.status === 'Approved'
                              ? tMgr('overview.statusMember')
                              : tMgr('overview.statusRequestOpen')}
                          </Badge>
                        </Table.Td>
                        <Table.Td>
                          <Group gap="xs">
                            {m.status === 'Pending' && (
                              <Button
                                size="xs"
                                variant="default"
                                className="gts-btn-success"
                                onClick={() => handleUpdateMemberStatus(m.id, 'Approved')}
                              >
                                {tMgr('overview.confirmBtn')}
                              </Button>
                            )}
                            <ActionIcon
                              variant="default"
                              className="gts-icon-btn-danger"
                              size="sm"
                              onClick={() => handleUpdateMemberStatus(m.id, 'Deleted')}
                            >
                              <IconTrash size={14} />
                            </ActionIcon>
                          </Group>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              )}
            </Paper>
          </Tabs.Panel>
        )}

        {/* =========================================================
            TAB 4: STORE SETTINGS, PRIVACY, CITADEL LOGO, GLOBAL OPENING HOURS & DISCORD
           ========================================================= */}
        {isOwner && (
          <Tabs.Panel value="settings">
            <Stack gap="lg">
              <Paper
                component="form"
                onSubmit={handleSaveClubSettings}
                p="lg"
                radius="md"
                withBorder
                className="gts-panel-card gts-form"
              >
              <Stack gap="md">
                {/* Privacy & Virtual Club Toggles + Public Subdomain / URL */}
                <Group justify="space-between" align="center" wrap="wrap">
                  <Group gap="md" wrap="wrap">
                    <Switch
                      size="sm"
                      label={tMgr('overview.privateSwitchLabel')}
                      checked={editIsPrivate}
                      onChange={(e) => setEditIsPrivate(e.currentTarget.checked)}
                    />
                    <Switch
                      size="sm"
                      label={tMgr('overview.virtualSwitchLabel')}
                      checked={editIsVirtual}
                      onChange={(e) => setEditIsVirtual(e.currentTarget.checked)}
                    />
                    {!editIsVirtual && (
                      <Switch
                        size="sm"
                        label={tMgr('overview.allowVirtualGamesLabel')}
                        description={tMgr('overview.allowVirtualGamesDesc')}
                        checked={editAllowVirtualGames}
                        onChange={(e) => setEditAllowVirtualGames(e.currentTarget.checked)}
                      />
                    )}
                  </Group>
                  <Badge
                    variant="outline"
                    className="gts-status-badge"
                    data-tone={isCitadelOrAbove ? 'accent' : 'muted'}
                  >
                    {isCitadelOrAbove
                      ? `${clubDetail.slug}.gametablesync.com`
                      : `gametablesync.com/${locale}/s/${clubDetail.slug}`}
                  </Badge>
                </Group>

                <Divider
                  className="gts-divider"
                  label={tMgr('overview.logoDescDivider')}
                  labelPosition="left"
                />

                {/* Citadel+ Logo Upload & Description */}
                <Group gap="lg" align="center" wrap="wrap">
                  <Avatar
                    src={clubDetail.logo_url || null}
                    size={64}
                    radius="md"
                    className={clubDetail.logo_url ? 'gts-logo-frame' : 'gts-logo-fallback'}
                  >
                    {clubDetail.name.slice(0, 2).toUpperCase()}
                  </Avatar>

                  {isCitadelOrAbove ? (
                    <FileButton
                      onChange={handleUploadLogo}
                      accept="image/png,image/jpeg,image/webp,image/gif"
                    >
                      {(props) => (
                        <Button
                          {...props}
                          size="xs"
                          variant="default"
                          className="gts-btn-secondary"
                          loading={uploadingLogo}
                          leftSection={<IconUpload size={14} />}
                        >
                          {tMgr('overview.uploadLogoBtn')}
                        </Button>
                      )}
                    </FileButton>
                  ) : (
                    <Badge
                      variant="outline"
                      className="gts-status-badge"
                      data-tone="muted"
                      leftSection={<IconLock size={12} />}
                    >
                      {tMgr('overview.logoLockedBadge')}
                    </Badge>
                  )}
                </Group>

                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                  <TextInput
                    label={tMgr('overview.nameLabel')}
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.currentTarget.value)}
                  />
                  <TextInput label={tMgr('overview.slugLabel')} value={clubDetail.slug} disabled />
                </SimpleGrid>

                <Textarea
                  label={tMgr('overview.descriptionLabel')}
                  minRows={2}
                  disabled={!isCitadelOrAbove && clubDetail.tier !== 'tier_1'}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.currentTarget.value)}
                />

                <Divider
                  className="gts-divider"
                  label={tMgr('overview.offeringDivider')}
                  labelPosition="left"
                />

                <ClubOfferingFields
                  categories={editCategories}
                  onCategoriesChange={setEditCategories}
                  systems={editSystems}
                  onSystemsChange={setEditSystems}
                />

                {!editIsVirtual && (
                  <>
                    <Divider
                      className="gts-divider"
                      label={tMgr('overview.openingHoursDivider')}
                      labelPosition="left"
                    />

                    <Switch
                      size="sm"
                      label={tMgr('overview.onRequestSwitchLabel')}
                      description={tMgr('overview.onRequestSwitchDesc')}
                      checked={editOnRequest}
                      onChange={(e) => setEditOnRequest(e.currentTarget.checked)}
                    />

                    {editOnRequest ? (
                      <Alert className="gts-alert" data-tone="info">
                        {tMgr('overview.onRequestInfoBanner')}
                      </Alert>
                    ) : (
                    <Stack gap="xs">
                      {(['0', '1', '2', '3', '4', '5', '6'] as const).map((dayKey) => {
                        const cfg = openingHours[dayKey] || {
                          is_open: true,
                          open: '14:00',
                          close: '22:00',
                        };
                        return (
                          <SimpleGrid
                            key={dayKey}
                            cols={{ base: 1, sm: 4 }}
                            spacing="sm"
                            className="gts-subcard gts-hours-row gts-align-center"
                            data-closed={!cfg.is_open}
                          >
                            <Text size="xs" fw={700} className="gts-text-heading">
                              {tMgr(`weekdaysLong.${dayKey}`)}
                            </Text>
                            <Switch
                              size="xs"
                              label={cfg.is_open ? tMgr('common.open') : tMgr('common.closed')}
                              checked={cfg.is_open}
                              onChange={(e) => {
                                const checked = e.currentTarget.checked;
                                setOpeningHours((prev) => ({
                                  ...prev,
                                  [dayKey]: { ...cfg, is_open: checked },
                                }));
                              }}
                            />
                            <TextInput
                              size="xs"
                              type="time"
                              disabled={!cfg.is_open}
                              value={cfg.open}
                              onChange={(e) => {
                                const val = e.currentTarget.value;
                                setOpeningHours((prev) => ({
                                  ...prev,
                                  [dayKey]: { ...cfg, open: val },
                                }));
                              }}
                            />
                            <TextInput
                              size="xs"
                              type="time"
                              disabled={!cfg.is_open}
                              value={cfg.close}
                              onChange={(e) => {
                                const val = e.currentTarget.value;
                                setOpeningHours((prev) => ({
                                  ...prev,
                                  [dayKey]: { ...cfg, close: val },
                                }));
                              }}
                            />
                          </SimpleGrid>
                        );
                      })}
                    </Stack>
                    )}
                  </>
                )}

                <Divider
                  className="gts-divider"
                  label={
                    editIsVirtual
                      ? tMgr('overview.onlineContactDivider')
                      : tMgr('overview.addressContactDivider')
                  }
                  labelPosition="left"
                />

                {!editIsVirtual && (
                  <SimpleGrid cols={{ base: 1, sm: 4 }} spacing="md">
                    <TextInput
                      label={tMgr('overview.streetLabel')}
                      value={editStreet}
                      onChange={(e) => setEditStreet(e.currentTarget.value)}
                    />
                    <TextInput
                      label={tMgr('overview.zipLabel')}
                      value={editZip}
                      onChange={(e) => setEditZip(e.currentTarget.value)}
                    />
                    <TextInput
                      label={tMgr('overview.cityLabel')}
                      value={editCity}
                      onChange={(e) => setEditCity(e.currentTarget.value)}
                    />
                    <TextInput
                      label={tMgr('overview.countryLabel')}
                      value={editCountry}
                      onChange={(e) => setEditCountry(e.currentTarget.value)}
                    />
                  </SimpleGrid>
                )}

                <SimpleGrid cols={{ base: 1, sm: 4 }} spacing="md">
                  <TextInput
                    label={tMgr('overview.emailLabel')}
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.currentTarget.value)}
                  />
                  <TextInput
                    label={tMgr('overview.phoneLabel')}
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.currentTarget.value)}
                  />
                  <TextInput
                    label={tMgr('overview.websiteLabel')}
                    value={editWebsite}
                    onChange={(e) => setEditWebsite(e.currentTarget.value)}
                  />
                  <TextInput
                    label={tMgr('overview.onlineShopLabel')}
                    value={editStoreUrl}
                    onChange={(e) => setEditStoreUrl(e.currentTarget.value)}
                  />
                </SimpleGrid>

                <Divider
                  className="gts-divider"
                  label={tMgr('discord.pageTitle')}
                  labelPosition="left"
                />

                <Group justify="space-between" align="center" wrap="wrap" className="gts-subcard">
                  <Group gap="xs">
                    <IconBrandDiscord size={18} className="gts-section-icon" />
                    <Text size="xs" className="gts-text-secondary">
                      {tMgr('overview.discordSettingsMovedDesc')}
                    </Text>
                  </Group>
                  <Button
                    component={Link}
                    href={`/${locale}/club/discord`}
                    size="xs"
                    variant="default"
                    className="gts-btn-secondary"
                    rightSection={<IconExternalLink size={14} />}
                  >
                    {tMgr('overview.openDiscordSettingsBtn')}
                  </Button>
                </Group>

                <Group justify="flex-end">
                  <Button
                    type="submit"
                    variant="default"
                    className="gts-btn-primary"
                    loading={savingSettings}
                    leftSection={<IconDeviceFloppy size={18} />}
                  >
                    {tMgr('common.save')}
                  </Button>
                </Group>
              </Stack>
            </Paper>

            <BugReportSection
              source={BugReportSource.STORE_SETTINGS}
              clubId={clubDetail.id}
              clubName={clubDetail.name}
            />
          </Stack>
        </Tabs.Panel>
        )}
      </Tabs>

      <QRCodeModal
        opened={qrOpen}
        onClose={() => setQrOpen(false)}
        kind="store"
        target={clubDetail.slug}
        title={clubDetail.name}
        subtitle={clubDetail.address?.city || null}
        locale={locale}
        labels={{
          modalTitle: tQr('modalTitle'),
          kindStore: tQr('kindStore'),
          kindTournament: tQr('kindTournament'),
          kindCampaign: tQr('kindCampaign'),
          scanHint: tQr('scanHint'),
          copyLinkBtn: tQr('copyLinkBtn'),
          copiedLabel: tQr('copiedLabel'),
          downloadPngBtn: tQr('downloadPngBtn'),
          downloadSvgBtn: tQr('downloadSvgBtn'),
          loadError: tQr('loadError'),
          modeQr: tQr('modeQr'),
          modePoster: tQr('modePoster'),
          posterThemeDark: tQr('posterThemeDark'),
          posterThemeLight: tQr('posterThemeLight'),
          posterHint: tQr('posterHint'),
          openPrintHtmlBtn: tQr('openPrintHtmlBtn'),
          downloadPosterSvgBtn: tQr('downloadPosterSvgBtn'),
        }}
      />
    </Stack>
  );
}