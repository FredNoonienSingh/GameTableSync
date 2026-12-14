'use client';

import React, { useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  MultiSelect,
  Paper,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core';
import {
  IconBan,
  IconBuildingStore,
  IconCalendarOff,
  IconCheck,
  IconDeviceDesktop,
  IconLock,
  IconMapPin,
  IconPlus,
  IconShieldCheck,
  IconUserCheck,
  IconWorld,
  IconX,
} from '@tabler/icons-react';
import {
  TacticalTableGrid,
  type TableCategory,
  type TacticalTableProps,
} from '../animations/TacticalTableGraphic';

/* ==========================================================================
   1. STORE BASICS & OPENING HOURS SANDBOX (Step 1 & 2 of Store Setup)
   ========================================================================== */
export interface DocsStoreBasicsLabels {
  slotSectionTitle: string;
  storeNameLabel: string;
  storeNamePlaceholder: string;
  cityLabel: string;
  cityPlaceholder: string;
  virtualToggleLabel: string;
  virtualToggleHint: string;
  privateToggleLabel: string;
  privateOnNotice: string;
  privateOffNotice: string;
  systemsLabel: string;
  hoursTitle: string;
  openLabel: string;
  closedLabel: string;
  saveBtn: string;
  savedBanner: string;
  urlPreviewLabel: string;
  weekdayLabels: [string, string, string, string, string, string, string];
}

export interface DocsStoreBasicsSandboxProps {
  locale: string;
  labels: DocsStoreBasicsLabels;
}

const SAMPLE_SYSTEM_OPTIONS = [
  'Warhammer 40k',
  'Age of Sigmar',
  'Kill Team',
  'Necromunda',
  'Magic: The Gathering',
  'Pokémon TCG',
  'Yu-Gi-Oh!',
  'One Piece Card Game',
  'Disney Lorcana',
  'Dungeons & Dragons 5e',
  'Pathfinder 2e',
];

function slugifyDemo(name: string): string {
  const s = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return s || 'my-game-store';
}

export function DocsStoreBasicsSandbox({ locale, labels }: DocsStoreBasicsSandboxProps) {
  const [storeName, setStoreName] = useState('Iron Bastion Tabletop');
  const [city, setCity] = useState('München');
  const [isVirtual, setIsVirtual] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const [systems, setSystems] = useState<string[]>([
    'Warhammer 40k',
    'Magic: The Gathering',
    'Kill Team',
  ]);
  const [openDays, setOpenDays] = useState<boolean[]>([false, true, true, true, true, true, false]);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const slug = slugifyDemo(storeName);

  return (
    <Stack gap="md">
      {savedMsg && (
        <Alert
          className="gts-alert"
          data-tone="success"
          icon={<IconCheck size={16} />}
          withCloseButton
          onClose={() => setSavedMsg(null)}
        >
          {savedMsg}
        </Alert>
      )}

      <Paper p="md" radius="md" className="gts-panel-card">
        <Stack gap="md">
          <Group justify="space-between" align="center" wrap="wrap" gap="xs">
            <Text className="gts-section-heading">{labels.slotSectionTitle}</Text>
            <Badge
              variant="outline"
              size="sm"
              className="gts-status-badge"
              data-tone={isVirtual ? 'discord' : 'success'}
              leftSection={
                isVirtual ? <IconDeviceDesktop size={12} /> : <IconBuildingStore size={12} />
              }
            >
              {labels.urlPreviewLabel}: /s/{slug}
            </Badge>
          </Group>

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <TextInput
              label={labels.storeNameLabel}
              placeholder={labels.storeNamePlaceholder}
              value={storeName}
              onChange={(e) => setStoreName(e.currentTarget.value)}
              className="gts-input"
            />
            <TextInput
              label={labels.cityLabel}
              placeholder={labels.cityPlaceholder}
              value={city}
              onChange={(e) => setCity(e.currentTarget.value)}
              disabled={isVirtual}
              leftSection={<IconMapPin size={15} />}
              className="gts-input"
            />
          </SimpleGrid>

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <Paper p="sm" radius="md" className="gts-panel-summary">
              <Switch
                checked={isVirtual}
                onChange={(e) => setIsVirtual(e.currentTarget.checked)}
                label={labels.virtualToggleLabel}
                description={labels.virtualToggleHint}
              />
            </Paper>

            <Paper p="sm" radius="md" className="gts-panel-summary">
              <Switch
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.currentTarget.checked)}
                label={labels.privateToggleLabel}
                description={isPrivate ? labels.privateOnNotice : labels.privateOffNotice}
              />
            </Paper>
          </SimpleGrid>

          <MultiSelect
            label={labels.systemsLabel}
            data={SAMPLE_SYSTEM_OPTIONS}
            value={systems}
            onChange={setSystems}
            searchable
            className="gts-input"
          />

          <Divider className="gts-divider" />

          <Stack gap="xs">
            <Text size="xs" className="gts-eyebrow">
              {labels.hoursTitle}
            </Text>
            <SimpleGrid cols={{ base: 2, sm: 4, md: 7 }} spacing="xs">
              {labels.weekdayLabels.map((day, idx) => {
                const isOpen = openDays[idx];
                return (
                  <Button
                    key={day}
                    size="xs"
                    variant="default"
                    className={isOpen ? 'gts-btn-primary' : 'gts-btn-ghost'}
                    onClick={() =>
                      setOpenDays((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                    }
                  >
                    {day}: {isOpen ? labels.openLabel : labels.closedLabel}
                  </Button>
                );
              })}
            </SimpleGrid>
          </Stack>

          <Group justify="flex-end">
            <Button
              size="sm"
              variant="default"
              className="brand-logo gts-btn-primary"
              leftSection={<IconCheck size={16} />}
              onClick={() =>
                setSavedMsg(
                  labels.savedBanner
                    .replace('{name}', storeName.trim() || 'Store')
                    .replace('{url}', `app.gametablesync.com/${locale}/s/${slug}`)
                )
              }
            >
              {labels.saveBtn}
            </Button>
          </Group>
        </Stack>
      </Paper>
    </Stack>
  );
}

/* ==========================================================================
   2. TABLES & TABLE BLOCKERS SANDBOX (Step 2 Page)
   ========================================================================== */
export interface DocsTableAndBlockerLabels {
  addTableTitle: string;
  tableNameLabel: string;
  tableNamePlaceholder: string;
  categoryLabel: string;
  catWargaming: string;
  catCardBoard: string;
  dimensionsLabel: string;
  dimensionsPlaceholder: string;
  addTableBtn: string;
  blockerTitle: string;
  blockerTargetLabel: string;
  blockerAllOption: string;
  blockerReasonLabel: string;
  blockerReasonPlaceholder: string;
  blockBtn: string;
  unblockAllBtn: string;
  tableAddedMsg: string;
  blockedMsg: string;
  unblockedMsg: string;
  tableToggledMsg: string;
  statusFree: string;
  statusOccupied: string;
}

export interface DocsTableAndBlockerSandboxProps {
  labels: DocsTableAndBlockerLabels;
}

export function DocsTableAndBlockerSandbox({ labels }: DocsTableAndBlockerSandboxProps) {
  const [tables, setTables] = useState<TacticalTableProps[]>(() => [
    {
      id: 'sandbox-t1',
      name: 'TABLE 01 // 40K WTC',
      category: 'wargaming',
      status: 'free',
      dimensionsLabel: '60" × 44" WTC',
    },
    {
      id: 'sandbox-t2',
      name: 'TABLE 02 // KILL TEAM',
      category: 'wargaming',
      status: 'occupied',
      occupiedUntil: null,
      dimensionsLabel: '30" × 22" SKIRMISH',
    },
    {
      id: 'sandbox-t3',
      name: 'COMMANDER POD A',
      category: 'card_board',
      status: 'free',
      dimensionsLabel: '4-PLAYER TCG POD',
    },
  ]);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<TableCategory>('wargaming');
  const [newDims, setNewDims] = useState('60" × 44" WTC');
  const [blockerTarget, setBlockerTarget] = useState<string>('ALL');
  const [blockerReason, setBlockerReason] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const inTwoHours = new Date(Date.now() + 2 * 60 * 60 * 1000);
    setTables((prev) =>
      prev.map((tb) => (tb.id === 'sandbox-t2' ? { ...tb, occupiedUntil: inTwoHours } : tb))
    );
  }, []);

  const handleAddTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created: TacticalTableProps = {
      id: `sandbox-${Date.now()}`,
      name: newName.trim().toUpperCase(),
      category: newCategory,
      status: 'free',
      dimensionsLabel: newDims.trim() || (newCategory === 'wargaming' ? '60" × 44"' : '4-PLAYER POD'),
    };
    setTables((prev) => [...prev, created]);
    setFeedback(labels.tableAddedMsg.replace('{name}', created.name));
    setNewName('');
  };

  const handleApplyBlocker = (e: React.FormEvent) => {
    e.preventDefault();
    const until = new Date(Date.now() + 3 * 60 * 60 * 1000);
    setTables((prev) =>
      prev.map((tb) =>
        blockerTarget === 'ALL' || tb.id === blockerTarget
          ? { ...tb, status: 'occupied', occupiedUntil: until }
          : tb
      )
    );
    const targetName =
      blockerTarget === 'ALL'
        ? labels.blockerAllOption
        : tables.find((t) => t.id === blockerTarget)?.name || blockerTarget;
    setFeedback(
      labels.blockedMsg
        .replace('{target}', targetName)
        .replace('{reason}', blockerReason.trim() || 'Store Event')
    );
  };

  const handleUnblockAll = () => {
    setTables((prev) => prev.map((tb) => ({ ...tb, status: 'free', occupiedUntil: null })));
    setFeedback(labels.unblockedMsg);
  };

  const handleToggleTable = (tableId: string) => {
    let toggledName = tableId;
    let nextStatusLabel = labels.statusOccupied;
    setTables((prev) =>
      prev.map((tb) => {
        if (tb.id !== tableId) return tb;
        toggledName = tb.name;
        const nextStatus = tb.status === 'free' ? 'occupied' : 'free';
        nextStatusLabel = nextStatus === 'free' ? labels.statusFree : labels.statusOccupied;
        return {
          ...tb,
          status: nextStatus,
          occupiedUntil:
            nextStatus === 'occupied' ? new Date(Date.now() + 2 * 60 * 60 * 1000) : null,
        };
      })
    );
    setFeedback(
      labels.tableToggledMsg
        .replace('{table}', toggledName)
        .replace('{status}', nextStatusLabel)
    );
  };

  return (
    <Stack gap="md">
      {feedback && (
        <Alert
          className="gts-alert"
          data-tone="success"
          icon={<IconCheck size={16} />}
          withCloseButton
          onClose={() => setFeedback(null)}
        >
          {feedback}
        </Alert>
      )}

      <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="md">
        {/* Form A: Add Table */}
        <Paper p="md" radius="md" className="gts-panel-card">
          <form onSubmit={handleAddTable}>
            <Stack gap="sm">
              <Text className="gts-section-heading">{labels.addTableTitle}</Text>
              <TextInput
                label={labels.tableNameLabel}
                placeholder={labels.tableNamePlaceholder}
                value={newName}
                onChange={(e) => setNewName(e.currentTarget.value)}
                required
                className="gts-input"
              />
              <Box>
                <Text className="gts-input-label" mb={4}>
                  {labels.categoryLabel}
                </Text>
                <SegmentedControl
                  fullWidth
                  size="xs"
                  value={newCategory}
                  onChange={(v) => setNewCategory(v as TableCategory)}
                  data={[
                    { value: 'wargaming', label: labels.catWargaming },
                    { value: 'card_board', label: labels.catCardBoard },
                  ]}
                />
              </Box>
              <TextInput
                label={labels.dimensionsLabel}
                placeholder={labels.dimensionsPlaceholder}
                value={newDims}
                onChange={(e) => setNewDims(e.currentTarget.value)}
                className="gts-input"
              />
              <Button
                type="submit"
                size="xs"
                variant="default"
                className="brand-logo gts-btn-primary"
                leftSection={<IconPlus size={14} />}
              >
                {labels.addTableBtn}
              </Button>
            </Stack>
          </form>
        </Paper>

        {/* Form B: Block Table / Block ALL */}
        <Paper p="md" radius="md" className="gts-panel-card">
          <form onSubmit={handleApplyBlocker}>
            <Stack gap="sm">
              <Text className="gts-section-heading">{labels.blockerTitle}</Text>
              <Select
                label={labels.blockerTargetLabel}
                value={blockerTarget}
                onChange={(v) => setBlockerTarget(v || 'ALL')}
                data={[
                  { value: 'ALL', label: labels.blockerAllOption },
                  ...tables.map((tb) => ({ value: tb.id, label: tb.name })),
                ]}
                className="gts-input"
              />
              <TextInput
                label={labels.blockerReasonLabel}
                placeholder={labels.blockerReasonPlaceholder}
                value={blockerReason}
                onChange={(e) => setBlockerReason(e.currentTarget.value)}
                className="gts-input"
              />
              <Group gap="xs" wrap="wrap">
                <Button
                  type="submit"
                  size="xs"
                  variant="default"
                  className="brand-logo gts-btn-danger"
                  leftSection={<IconCalendarOff size={14} />}
                >
                  {labels.blockBtn}
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="default"
                  className="gts-btn-ghost"
                  onClick={handleUnblockAll}
                >
                  {labels.unblockAllBtn}
                </Button>
              </Group>
            </Stack>
          </form>
        </Paper>
      </SimpleGrid>

      <TacticalTableGrid tables={tables} onSelectTable={handleToggleTable} />
    </Stack>
  );
}

/* ==========================================================================
   3. LIVE SPLIT-VIEW STOREFRONT THEME SANDBOX (Step 3 Page)
   ========================================================================== */
export interface DocsStorefrontThemeLabels {
  editorTitle: string;
  previewTitle: string;
  nameLabel: string;
  taglineLabel: string;
  themeLabel: string;
  privateLabel: string;
  publicBadge: string;
  privateBadge: string;
  openTodayBadge: string;
  previewHint: string;
}

export interface DocsStorefrontThemeSandboxProps {
  locale: string;
  labels: DocsStorefrontThemeLabels;
}

const THEME_PRESETS = [
  { key: 'gts', label: 'GTS Blue' },
  { key: 'ember', label: 'Ember' },
  { key: 'gold', label: 'Gold' },
  { key: 'crimson', label: 'Crimson' },
  { key: 'emerald', label: 'Emerald' },
  { key: 'violet', label: 'Violet' },
  { key: 'steel', label: 'Steel' },
] as const;

export function DocsStorefrontThemeSandbox({
  locale,
  labels,
}: DocsStorefrontThemeSandboxProps) {
  const [name, setName] = useState('Iron Bastion Tabletop');
  const [tagline, setTagline] = useState(
    '12 WTC Wargaming Tables, Friday Night Magic, Weekly Commander Pods & Full Paint Bar.'
  );
  const [preset, setPreset] = useState<string>('gts');
  const [isPrivate, setIsPrivate] = useState(false);

  const slug = slugifyDemo(name);

  return (
    <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="md">
      {/* Left: Editor */}
      <Paper p="md" radius="md" className="gts-panel-card">
        <Stack gap="sm">
          <Text className="gts-section-heading">{labels.editorTitle}</Text>
          <TextInput
            label={labels.nameLabel}
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
            className="gts-input"
          />
          <Textarea
            label={labels.taglineLabel}
            minRows={2}
            value={tagline}
            onChange={(e) => setTagline(e.currentTarget.value)}
            className="gts-input"
          />
          <Box>
            <Text className="gts-input-label" mb={6}>
              {labels.themeLabel}
            </Text>
            <Group gap={6} wrap="wrap">
              {THEME_PRESETS.map((p) => (
                <Button
                  key={p.key}
                  size="compact-xs"
                  variant="default"
                  className={preset === p.key ? 'gts-btn-primary' : 'gts-btn-ghost'}
                  onClick={() => setPreset(p.key)}
                >
                  {p.label}
                </Button>
              ))}
            </Group>
          </Box>
          <Switch
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.currentTarget.checked)}
            label={labels.privateLabel}
          />
        </Stack>
      </Paper>

      {/* Right: Live Storefront Preview */}
      <Paper
        p="lg"
        radius="md"
        className="gts-panel-card gts-docs-storefront-preview"
        data-theme-preset={preset}
      >
        <Stack gap="sm">
          <Group justify="space-between" align="center" wrap="wrap" gap="xs">
            <Badge
              size="xs"
              variant="outline"
              className="gts-status-badge"
              data-tone={isPrivate ? 'warning' : 'success'}
              leftSection={isPrivate ? <IconLock size={11} /> : <IconWorld size={11} />}
            >
              {isPrivate ? labels.privateBadge : labels.publicBadge}
            </Badge>
            <Badge size="xs" variant="outline" className="gts-tier-badge">
              {labels.openTodayBadge}
            </Badge>
          </Group>

          <Title order={3} className="brand-logo gts-docs-storefront-preview-title">
            {name.trim() || 'GameTableSync Store'}
          </Title>

          <Text size="xs" className="gts-docs-cmd-code">
            app.gametablesync.com/{locale}/s/{slug}
          </Text>

          <Text size="sm" className="gts-text-secondary">
            {tagline}
          </Text>

          <Divider className="gts-divider" />

          <Text size="xs" className="gts-text-muted">
            {labels.previewHint}
          </Text>
        </Stack>
      </Paper>
    </SimpleGrid>
  );
}

/* ==========================================================================
   4. MEMBER APPROVAL & BANLIST SANDBOX (Step 4 Page)
   ========================================================================== */
export interface DocsModerationLabels {
  membersTitle: string;
  approveBtn: string;
  rejectBtn: string;
  promoteKeymasterBtn: string;
  keymasterBadge: string;
  memberBadge: string;
  pendingBadge: string;
  banTitle: string;
  identifierLabel: string;
  identifierPlaceholder: string;
  reasonLabel: string;
  reasonPlaceholder: string;
  banBtn: string;
  unbanBtn: string;
  colUser: string;
  colReason: string;
  colAction: string;
  emptyBans: string;
  approvedMsg: string;
  bannedMsg: string;
  unbannedMsg: string;
}

export interface DocsModerationSandboxProps {
  labels: DocsModerationLabels;
}

interface DemoMember {
  id: string;
  name: string;
  status: 'pending' | 'member' | 'keymaster';
}

interface DemoBan {
  id: string;
  user: string;
  reason: string;
}

export function DocsModerationSandbox({ labels }: DocsModerationSandboxProps) {
  const [members, setMembers] = useState<DemoMember[]>([
    { id: 'm1', name: 'StormcastLena', status: 'pending' },
    { id: 'm2', name: 'CommanderVex', status: 'member' },
  ]);
  const [bans, setBans] = useState<DemoBan[]>([
    { id: 'b1', user: 'ToxicTroll99', reason: 'Repeated no-show & unsportsmanlike conduct' },
  ]);
  const [identifier, setIdentifier] = useState('');
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleBan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return;
    const item: DemoBan = {
      id: `ban-${Date.now()}`,
      user: identifier.trim(),
      reason: reason.trim() || 'House rules violation',
    };
    setBans((prev) => [item, ...prev]);
    setFeedback(labels.bannedMsg.replace('{user}', item.user));
    setIdentifier('');
    setReason('');
  };

  return (
    <Stack gap="md">
      {feedback && (
        <Alert
          className="gts-alert"
          data-tone="success"
          icon={<IconCheck size={16} />}
          withCloseButton
          onClose={() => setFeedback(null)}
        >
          {feedback}
        </Alert>
      )}

      <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="md">
        {/* Members & Keymaster Promotion */}
        <Paper p="md" radius="md" className="gts-panel-card">
          <Stack gap="sm">
            <Text className="gts-section-heading">{labels.membersTitle}</Text>
            {members.map((m) => (
              <Paper key={m.id} p="xs" radius="sm" className="gts-panel-summary">
                <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                  <Group gap="xs">
                    <Text size="sm" fw={700} className="gts-text-heading">
                      {m.name}
                    </Text>
                    <Badge
                      size="xs"
                      variant="outline"
                      className="gts-status-badge"
                      data-tone={
                        m.status === 'keymaster'
                          ? 'success'
                          : m.status === 'pending'
                            ? 'warning'
                            : 'info'
                      }
                    >
                      {m.status === 'keymaster'
                        ? labels.keymasterBadge
                        : m.status === 'pending'
                          ? labels.pendingBadge
                          : labels.memberBadge}
                    </Badge>
                  </Group>

                  <Group gap={6}>
                    {m.status === 'pending' && (
                      <>
                        <Button
                          size="compact-xs"
                          variant="default"
                          className="gts-btn-primary"
                          leftSection={<IconUserCheck size={12} />}
                          onClick={() => {
                            setMembers((prev) =>
                              prev.map((x) => (x.id === m.id ? { ...x, status: 'member' } : x))
                            );
                            setFeedback(labels.approvedMsg.replace('{user}', m.name));
                          }}
                        >
                          {labels.approveBtn}
                        </Button>
                        <Button
                          size="compact-xs"
                          variant="default"
                          className="gts-btn-danger"
                          leftSection={<IconX size={12} />}
                          onClick={() => setMembers((prev) => prev.filter((x) => x.id !== m.id))}
                        >
                          {labels.rejectBtn}
                        </Button>
                      </>
                    )}
                    {m.status === 'member' && (
                      <Button
                        size="compact-xs"
                        variant="default"
                        className="gts-btn-ghost"
                        leftSection={<IconShieldCheck size={12} />}
                        onClick={() => {
                          setMembers((prev) =>
                            prev.map((x) => (x.id === m.id ? { ...x, status: 'keymaster' } : x))
                          );
                          setFeedback(labels.approvedMsg.replace('{user}', m.name));
                        }}
                      >
                        {labels.promoteKeymasterBtn}
                      </Button>
                    )}
                  </Group>
                </Group>
              </Paper>
            ))}
          </Stack>
        </Paper>

        {/* Banlist */}
        <Paper p="md" radius="md" className="gts-panel-card">
          <Stack gap="sm">
            <Text className="gts-section-heading">{labels.banTitle}</Text>
            <form onSubmit={handleBan}>
              <Stack gap="xs">
                <TextInput
                  label={labels.identifierLabel}
                  placeholder={labels.identifierPlaceholder}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.currentTarget.value)}
                  required
                  className="gts-input"
                />
                <TextInput
                  label={labels.reasonLabel}
                  placeholder={labels.reasonPlaceholder}
                  value={reason}
                  onChange={(e) => setReason(e.currentTarget.value)}
                  className="gts-input"
                />
                <Button
                  type="submit"
                  size="xs"
                  variant="default"
                  className="gts-btn-danger"
                  leftSection={<IconBan size={14} />}
                >
                  {labels.banBtn}
                </Button>
              </Stack>
            </form>

            {bans.length === 0 ? (
              <Text size="xs" className="gts-text-muted">
                {labels.emptyBans}
              </Text>
            ) : (
              <Table className="gts-docs-table" verticalSpacing="xs">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>{labels.colUser}</Table.Th>
                    <Table.Th>{labels.colReason}</Table.Th>
                    <Table.Th>{labels.colAction}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {bans.map((b) => (
                    <Table.Tr key={b.id}>
                      <Table.Td>
                        <Text size="xs" fw={700} className="gts-text-heading">
                          {b.user}
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <Text size="xs" className="gts-text-secondary">
                          {b.reason}
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <Button
                          size="compact-xs"
                          variant="default"
                          className="gts-btn-ghost"
                          onClick={() => {
                            setBans((prev) => prev.filter((x) => x.id !== b.id));
                            setFeedback(labels.unbannedMsg.replace('{user}', b.user));
                          }}
                        >
                          {labels.unbanBtn}
                        </Button>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}
          </Stack>
        </Paper>
      </SimpleGrid>
    </Stack>
  );
}
