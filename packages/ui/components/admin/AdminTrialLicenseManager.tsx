'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionIcon,
  Alert,
  Badge,
  Box,
  Button,
  Group,
  NumberInput,
  Paper,
  SegmentedControl,
  Select,
  SimpleGrid,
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
  IconClockPlus,
  IconInfinity,
  IconKey,
  IconPlus,
  IconSparkles,
  IconTrash,
} from '@tabler/icons-react';

export interface AdminLicenseRow {
  id: string;
  owner_id: string;
  owner_name?: string | null;
  owner_email?: string | null;
  tier: string;
  tier_label?: string;
  status: string;
  license_type?: string;
  is_trial: boolean;
  is_unlimited?: boolean;
  trial_note?: string | null;
  is_expired?: boolean;
  days_remaining?: number | null;
  valid_until?: string | null;
  clubs?: Array<{ id: string; name: string; slug: string }>;
}

export interface CreateTrialLicensePayload {
  owner_id: string;
  tier: string;
  duration_days?: number | null;
  is_unlimited?: boolean;
  club_id?: string | null;
  trial_note?: string;
}

export interface AdminTrialLicenseManagerLabels {
  generatorTitle: string;
  generatorSubtitle: string;
  ownerLabel: string;
  ownerPlaceholder: string;
  tierLabel: string;
  durationLabel: string;
  unlimitedToggleLabel?: string;
  unlimitedPresetLabel?: string;
  unlimitedBadge?: string;
  makeUnlimitedTooltip?: string;
  filterUnlimited?: string;
  clubOptionalLabel: string;
  clubOptionalPlaceholder: string;
  noteLabel: string;
  notePlaceholder: string;
  generateButton: string;
  listTitle: string;
  filterAll: string;
  filterTrials: string;
  filterPaid: string;
  colOwner: string;
  colFeatureSet: string;
  colClubs: string;
  colValidity: string;
  colStatus: string;
  colActions: string;
  trialBadge: string;
  paidBadge: string;
  expiredBadge: string;
  daysLeftSuffix: string;
  unlimitedLabel: string;
  noClubsBound: string;
  extend14Tooltip: string;
  deleteTooltip: string;
  emptyList: string;
  statusActive: string;
  statusCanceled: string;
  statusExpired: string;
}

export interface AdminTrialLicenseManagerProps {
  locale: string;
  licenses: AdminLicenseRow[];
  userOptions: Array<{ value: string; label: string }>;
  clubOptions: Array<{ value: string; label: string }>;
  tierOptions: Array<{ value: string; label: string }>;
  canCreateUnlimited?: boolean;
  submitting?: boolean;
  statusBanner?: { type: 'success' | 'error'; msg: string } | null;
  onDismissBanner?: () => void;
  onGenerateTrial: (payload: CreateTrialLicensePayload) => Promise<boolean> | boolean;
  onUpdateStatus?: (licenseId: string, status: string) => Promise<void> | void;
  onExtendLicense: (licenseId: string, days: number) => Promise<void> | void;
  onMakeUnlimited?: (licenseId: string) => Promise<void> | void;
  onDeleteLicense: (licenseId: string) => Promise<void> | void;
  labels: AdminTrialLicenseManagerLabels;
}

const DURATION_PRESETS = [7, 14, 30, 60, 90];

export function AdminTrialLicenseManager({
  locale,
  licenses,
  userOptions,
  clubOptions,
  tierOptions,
  canCreateUnlimited = false,
  submitting = false,
  statusBanner = null,
  onDismissBanner,
  onGenerateTrial,
  onUpdateStatus,
  onExtendLicense,
  onMakeUnlimited,
  onDeleteLicense,
  labels,
}: AdminTrialLicenseManagerProps) {
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [tier, setTier] = useState<string>(tierOptions[1]?.value || tierOptions[0]?.value || 'tier_2');
  const [durationDays, setDurationDays] = useState<number>(30);
  const [isUnlimited, setIsUnlimited] = useState<boolean>(false);
  const [clubId, setClubId] = useState<string | null>(null);
  const [trialNote, setTrialNote] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'trials' | 'paid' | 'unlimited'>('all');

  const isRowUnlimited = (l: AdminLicenseRow) => Boolean(l.is_unlimited || !l.valid_until);

  const filteredLicenses = useMemo(() => {
    if (filterMode === 'trials') return licenses.filter((l) => l.is_trial && !isRowUnlimited(l));
    if (filterMode === 'unlimited') return licenses.filter((l) => isRowUnlimited(l));
    if (filterMode === 'paid') return licenses.filter((l) => !l.is_trial && !isRowUnlimited(l));
    return licenses;
  }, [licenses, filterMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerId || !tier) return;
    const unlimited = canCreateUnlimited && isUnlimited;
    const ok = await onGenerateTrial({
      owner_id: ownerId,
      tier,
      is_unlimited: unlimited,
      duration_days: unlimited ? null : durationDays || 30,
      club_id: clubId || null,
      trial_note: trialNote.trim(),
    });
    if (ok) {
      setOwnerId(null);
      setClubId(null);
      setTrialNote('');
      setIsUnlimited(false);
    }
  };

  const formatDate = (iso?: string | null) => {
    if (!iso) return labels.unlimitedLabel;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return labels.unlimitedLabel;
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(d);
  };

  const getStatusMeta = (lic: AdminLicenseRow) => {
    if (lic.is_expired || lic.status === 'expired') {
      return { label: labels.statusExpired, tone: 'danger' };
    }
    if (lic.status === 'canceled') {
      return { label: labels.statusCanceled, tone: 'warning' };
    }
    return { label: labels.statusActive, tone: 'success' };
  };

  return (
    <Stack gap="lg" className="gts-full-width">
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
          withCloseButton={Boolean(onDismissBanner)}
          onClose={onDismissBanner}
        >
          {statusBanner.msg}
        </Alert>
      )}

      {/* Trial License Generator */}
      <Paper p="lg" radius="md" className="gts-panel-card">
        <form onSubmit={handleSubmit}>
          <Stack gap="md">
            <Stack gap={2}>
              <Group gap="xs">
                <IconSparkles size={18} className="gts-section-icon" />
                <Title order={4} className="brand-logo gts-section-heading">
                  {labels.generatorTitle}
                </Title>
              </Group>
              <Text size="xs" className="gts-text-muted">
                {labels.generatorSubtitle}
              </Text>
            </Stack>

            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
              <Select
                label={labels.ownerLabel}
                placeholder={labels.ownerPlaceholder}
                data={userOptions}
                value={ownerId}
                onChange={setOwnerId}
                searchable
                required
                className="gts-input"
              />
              <Select
                label={labels.tierLabel}
                data={tierOptions}
                value={tier}
                onChange={(v) => v && setTier(v)}
                required
                className="gts-input"
              />
              <Stack gap={6}>
                <NumberInput
                  label={labels.durationLabel}
                  min={1}
                  max={3650}
                  disabled={canCreateUnlimited && isUnlimited}
                  value={durationDays}
                  onChange={(v) => setDurationDays(typeof v === 'number' ? v : 30)}
                  required={!(canCreateUnlimited && isUnlimited)}
                  className="gts-input"
                />
                <Group gap={6} mt={4} wrap="wrap">
                  {DURATION_PRESETS.map((days) => (
                    <Button
                      key={days}
                      size="xs"
                      variant="default"
                      className={
                        !isUnlimited && durationDays === days ? 'gts-btn-primary' : 'gts-btn-ghost'
                      }
                      onClick={() => {
                        setIsUnlimited(false);
                        setDurationDays(days);
                      }}
                    >
                      {days}d
                    </Button>
                  ))}
                  {canCreateUnlimited && (
                    <Button
                      size="xs"
                      variant="default"
                      className={isUnlimited ? 'gts-btn-primary' : 'gts-btn-ghost'}
                      leftSection={<IconInfinity size={14} />}
                      onClick={() => setIsUnlimited(true)}
                    >
                      {labels.unlimitedPresetLabel || labels.unlimitedLabel}
                    </Button>
                  )}
                </Group>
                {canCreateUnlimited && (
                  <Switch
                    size="xs"
                    mt={2}
                    label={labels.unlimitedToggleLabel || labels.unlimitedLabel}
                    checked={isUnlimited}
                    onChange={(e) => setIsUnlimited(e.currentTarget.checked)}
                  />
                )}
              </Stack>
              <Select
                label={labels.clubOptionalLabel}
                placeholder={labels.clubOptionalPlaceholder}
                data={clubOptions}
                value={clubId}
                onChange={setClubId}
                searchable
                clearable
                className="gts-input"
              />
            </SimpleGrid>

            <TextInput
              label={labels.noteLabel}
              placeholder={labels.notePlaceholder}
              value={trialNote}
              onChange={(e) => setTrialNote(e.currentTarget.value)}
              className="gts-input"
            />

            <Group justify="flex-end">
              <Button
                type="submit"
                loading={submitting}
                disabled={!ownerId}
                variant="default"
                className="gts-btn-primary"
                leftSection={<IconPlus size={16} />}
              >
                {labels.generateButton}
              </Button>
            </Group>
          </Stack>
        </form>
      </Paper>

      {/* Licenses Table */}
      <Paper p="lg" radius="md" className="gts-panel-card">
        <Stack gap="md">
          <Group justify="space-between" align="center" wrap="wrap" gap="sm">
            <Group gap="xs">
              <IconKey size={18} className="gts-section-icon" />
              <Text className="gts-section-heading">
                {labels.listTitle} ({filteredLicenses.length})
              </Text>
            </Group>

            <SegmentedControl
              size="xs"
              value={filterMode}
              onChange={(v) => setFilterMode(v as 'all' | 'trials' | 'paid' | 'unlimited')}
              data={[
                { value: 'all', label: labels.filterAll },
                { value: 'trials', label: labels.filterTrials },
                { value: 'paid', label: labels.filterPaid },
                { value: 'unlimited', label: labels.filterUnlimited || labels.unlimitedLabel },
              ]}
            />
          </Group>

          {filteredLicenses.length === 0 ? (
            <Box className="gts-empty-state">
              <Text size="sm" className="gts-text-muted">
                {labels.emptyList}
              </Text>
            </Box>
          ) : (
            <Table.ScrollContainer minWidth={820}>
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
                    <Table.Th>{labels.colOwner}</Table.Th>
                    <Table.Th>{labels.colFeatureSet}</Table.Th>
                    <Table.Th>{labels.colClubs}</Table.Th>
                    <Table.Th>{labels.colValidity}</Table.Th>
                    <Table.Th>{labels.colStatus}</Table.Th>
                    <Table.Th ta="right">{labels.colActions}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {filteredLicenses.map((lic) => (
                    <Table.Tr key={lic.id}>
                      <Table.Td>
                        <Stack gap={2}>
                          <Text size="sm" fw={600} className="gts-text-heading">
                            {lic.owner_name || lic.owner_id}
                          </Text>
                          {lic.owner_email && (
                            <Text size="xs" className="gts-text-muted">
                              {lic.owner_email}
                            </Text>
                          )}
                          {lic.trial_note && (
                            <Text size="xs" className="gts-text-accent">
                              {lic.trial_note}
                            </Text>
                          )}
                        </Stack>
                      </Table.Td>
                      <Table.Td>
                        <Group gap={6} wrap="wrap">
                          <Badge variant="outline" size="xs" className="gts-tier-badge">
                            {lic.tier_label || lic.tier}
                          </Badge>
                          <Badge
                            variant="outline"
                            size="xs"
                            className="gts-status-badge"
                            data-tone={
                              isRowUnlimited(lic) ? 'gold' : lic.is_trial ? 'accent' : 'success'
                            }
                            leftSection={isRowUnlimited(lic) ? <IconInfinity size={11} /> : undefined}
                          >
                            {isRowUnlimited(lic)
                              ? labels.unlimitedBadge || labels.unlimitedLabel
                              : lic.is_trial
                                ? labels.trialBadge
                                : labels.paidBadge}
                          </Badge>
                        </Group>
                      </Table.Td>
                      <Table.Td>
                        {(lic.clubs || []).length > 0 ? (
                          <Group gap={4} wrap="wrap">
                            {(lic.clubs || []).map((c) => (
                              <Badge key={c.id} variant="outline" size="xs" className="gts-game-meta-tag">
                                {c.name}
                              </Badge>
                            ))}
                          </Group>
                        ) : (
                          <Text size="xs" className="gts-text-muted">
                            {labels.noClubsBound}
                          </Text>
                        )}
                      </Table.Td>
                      <Table.Td>
                        <Stack gap={2}>
                          <Text size="xs" fw={600} className="gts-text-heading">
                            {formatDate(lic.valid_until)}
                          </Text>
                          {lic.is_expired ? (
                            <Badge variant="outline" size="xs" className="gts-status-badge" data-tone="danger">
                              {labels.expiredBadge}
                            </Badge>
                          ) : (
                            typeof lic.days_remaining === 'number' && (
                              <Text size="xs" className="gts-text-muted">
                                {lic.days_remaining} {labels.daysLeftSuffix}
                              </Text>
                            )
                          )}
                        </Stack>
                      </Table.Td>
                      <Table.Td>
                        {(() => {
                          const st = getStatusMeta(lic);
                          return (
                            <Badge
                              variant="outline"
                              size="sm"
                              w="fit-content"
                              className="gts-status-badge gts-shrink-0"
                              data-tone={st.tone}
                            >
                              {st.label}
                            </Badge>
                          );
                        })()}
                      </Table.Td>
                      <Table.Td ta="right">
                        <Group gap={6} justify="flex-end" wrap="nowrap">
                          {!isRowUnlimited(lic) && (
                            <Tooltip label={labels.extend14Tooltip}>
                              <ActionIcon
                                variant="default"
                                size="md"
                                className="gts-btn-ghost"
                                aria-label={labels.extend14Tooltip}
                                onClick={() => onExtendLicense(lic.id, 14)}
                              >
                                <IconClockPlus size={15} />
                              </ActionIcon>
                            </Tooltip>
                          )}
                          {canCreateUnlimited && onMakeUnlimited && !isRowUnlimited(lic) && (
                            <Tooltip label={labels.makeUnlimitedTooltip || labels.unlimitedLabel}>
                              <ActionIcon
                                variant="default"
                                size="md"
                                className="gts-btn-ghost"
                                aria-label={labels.makeUnlimitedTooltip || labels.unlimitedLabel}
                                onClick={() => onMakeUnlimited(lic.id)}
                              >
                                <IconInfinity size={15} />
                              </ActionIcon>
                            </Tooltip>
                          )}
                          <Tooltip label={labels.deleteTooltip}>
                            <ActionIcon
                              variant="default"
                              size="md"
                              className="gts-btn-danger"
                              aria-label={labels.deleteTooltip}
                              onClick={() => onDeleteLicense(lic.id)}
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
