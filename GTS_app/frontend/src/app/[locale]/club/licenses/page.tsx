'use client';

import React, { useState, useMemo, useEffect } from 'react';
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
  Select,
  NumberInput,
  SimpleGrid,
  Switch,
  Alert,
} from '@mantine/core';
import {
  IconPlus,
  IconArrowUpRight,
  IconExternalLink,
  IconCheck,
  IconAlertTriangle,
} from '@tabler/icons-react';
import {
  useClubManagement,
  getClubAuthHeaders,
  type ClubLicenseDto,
} from '../../../../context/ClubManagementContext';

function getLicenseSlotStats(lic: ClubLicenseDto) {
  const included = lic.included_stores ?? (lic.tier === 'tier_4' ? 3 : 1);
  const extra = lic.extra_stores ?? 0;
  const maxAllowed = lic.max_allowed_stores ?? included + extra;
  const attachedClubs = Array.isArray(lic.clubs)
    ? lic.clubs
    : lic.club_id && lic.club_name
      ? [{ id: lic.club_id, name: lic.club_name, slug: '' }]
      : [];
  const activeCount = lic.active_stores_count ?? attachedClubs.length;
  const remaining = lic.remaining_store_slots ?? Math.max(0, maxAllowed - activeCount);
  const canCreate = lic.can_create_additional_store ?? remaining > 0;

  return {
    included,
    extra,
    maxAllowed,
    attachedClubs,
    activeCount,
    remaining,
    canCreate,
  };
}

export default function ClubLicensesPage() {
  const t = useTranslations('Billing');
  const locale = useLocale();
  const {
    licenses,
    tiersMap,
    refreshSession,
    setSelectedClubId,
  } = useClubManagement();

  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    msg: string;
  } | null>(null);
  const [togglingRenewId, setTogglingRenewId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('checkout') === 'success') {
      setStatusBanner({
        type: 'success',
        msg: t('licenses.checkoutSuccessNotice'),
      });
      void refreshSession();
      const retryTimer = window.setTimeout(() => {
        void refreshSession();
      }, 2500);
      return () => window.clearTimeout(retryTimer);
    }
  }, [refreshSession, t]);

  // Fortress of Terra (tier_4) extra store slot state
  const [slotLicenseId, setSlotLicenseId] = useState<string | null>(null);
  const [extraSlotCount, setExtraSlotCount] = useState<number>(1);
  const [addingSlot, setAddingSlot] = useState(false);

  // Create store from any license with remaining slots
  const [assignLicenseId, setAssignLicenseId] = useState<string | null>(null);
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreCity, setNewStoreCity] = useState('');
  const [newStoreIsVirtual, setNewStoreIsVirtual] = useState(false);
  const [creatingStore, setCreatingStore] = useState(false);

  const activeTier4Licenses = useMemo(
    () => licenses.filter((l) => l.tier === 'tier_4' && l.status === 'active'),
    [licenses]
  );

  const hasFortressHost = activeTier4Licenses.length > 0;

  const availableSlotLicenses = useMemo(
    () =>
      licenses.filter(
        (l) => l.status === 'active' && getLicenseSlotStats(l).canCreate
      ),
    [licenses]
  );

  const totalRemainingSlots = useMemo(
    () =>
      availableSlotLicenses.reduce(
        (sum, lic) => sum + getLicenseSlotStats(lic).remaining,
        0
      ),
    [availableSlotLicenses]
  );

  const handleUpgradeLicense = async (lic: ClubLicenseDto, targetTier: string) => {
    setStatusBanner(null);
    const res = await fetch(`/api/billing/licenses/${lic.id}/upgrade`, {
      method: 'PUT',
      headers: getClubAuthHeaders(),
      body: JSON.stringify({ tier: targetTier }),
    });
    const data = await res.json();
    if (res.ok) {
      setStatusBanner({ type: 'success', msg: data.msg });
      await refreshSession();
    } else {
      setStatusBanner({
        type: 'error',
        msg: data.msg || t('licenses.errorUpgrade'),
      });
    }
  };

  const handleAddExtraStoreSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetLicenseId = slotLicenseId || activeTier4Licenses[0]?.id;
    if (!targetLicenseId) return;

    setAddingSlot(true);
    setStatusBanner(null);
    try {
      const res = await fetch('/api/billing/licenses/add-slot', {
        method: 'POST',
        headers: getClubAuthHeaders(),
        body: JSON.stringify({
          license_id: targetLicenseId,
          count: Math.max(1, extraSlotCount),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatusBanner({ type: 'success', msg: data.msg });
        setExtraSlotCount(1);
        await refreshSession();
      } else {
        setStatusBanner({
          type: 'error',
          msg: data.msg || t('licenses.errorAddSlot'),
        });
      }
    } finally {
      setAddingSlot(false);
    }
  };

  const handleCreateStoreFromSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetLicId = assignLicenseId || availableSlotLicenses[0]?.id;
    if (!targetLicId || !newStoreName.trim()) return;
    setCreatingStore(true);
    setStatusBanner(null);

    try {
      const res = await fetch('/api/clubs', {
        method: 'POST',
        headers: getClubAuthHeaders(),
        body: JSON.stringify({
          name: newStoreName.trim(),
          is_virtual: newStoreIsVirtual,
          address_city: newStoreIsVirtual ? null : newStoreCity.trim() || null,
          license_id: targetLicId,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatusBanner({ type: 'success', msg: data.msg });
        setNewStoreName('');
        setNewStoreCity('');
        setNewStoreIsVirtual(false);
        await refreshSession();
        if (data.club?.id) {
          setSelectedClubId(data.club.id);
        }
      } else {
        setStatusBanner({
          type: 'error',
          msg: data.msg || t('licenses.errorCreateStore'),
        });
      }
    } finally {
      setCreatingStore(false);
    }
  };

  const handleToggleAutoRenew = async (lic: ClubLicenseDto, enableAutoRenew: boolean) => {
    setTogglingRenewId(lic.id);
    setStatusBanner(null);
    try {
      const res = await fetch(`/api/billing/licenses/${lic.id}/auto-renew`, {
        method: 'PUT',
        headers: getClubAuthHeaders(),
        body: JSON.stringify({ auto_renew: enableAutoRenew }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatusBanner({ type: 'success', msg: data.msg });
        await refreshSession();
      } else {
        setStatusBanner({
          type: 'error',
          msg: data.msg || t('licenses.errorAutoRenew'),
        });
      }
    } finally {
      setTogglingRenewId(null);
    }
  };

  const handleOpenStripePortal = async () => {
    const res = await fetch('/api/billing/portal', {
      method: 'POST',
      headers: getClubAuthHeaders(),
      body: JSON.stringify({ return_url: window.location.href, locale }),
    });
    const data = await res.json();
    if (res.ok) {
      if (data.mock) {
        setStatusBanner({ type: 'success', msg: data.msg });
      } else if (data.portal_url) {
        window.location.href = data.portal_url;
      }
    } else {
      setStatusBanner({
        type: 'error',
        msg: data.msg || t('licenses.errorPortal'),
      });
    }
  };

  return (
    <Stack gap="lg" className="gts-full-width">
      <Paper p="lg" radius="md" className="gts-panel-header">
        <Group justify="space-between" align="center" wrap="wrap">
          <Group gap="sm">
            <Title order={2} className="brand-logo gts-army-title">
              {t('licenses.title')}
            </Title>
            <Badge variant="outline" size="sm" className="brand-logo gts-tier-badge">
              {t('licenses.activeCount', { count: licenses.length })}
            </Badge>
          </Group>

          <Button
            variant="default"
            className="gts-btn-secondary"
            size="xs"
            rightSection={<IconExternalLink size={14} />}
            onClick={handleOpenStripePortal}
          >
            {t('licenses.stripePortal')}
          </Button>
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

      {/* 1. Active Licenses Table */}
      <Paper p="lg" radius="md" className="gts-panel-card">
        <Table.ScrollContainer minWidth={720}>
        <Table striped highlightOnHover className="gts-data-table">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{t('licenses.colType')}</Table.Th>
              <Table.Th>{t('licenses.colTier')}</Table.Th>
              <Table.Th>{t('licenses.colStores')}</Table.Th>
              <Table.Th>{t('licenses.colPrice')}</Table.Th>
              <Table.Th>{t('licenses.colRenewal')}</Table.Th>
              <Table.Th>{t('licenses.colUpgrade')}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {licenses.map((lic) => {
              const stats = getLicenseSlotStats(lic);
              const isMulti =
                lic.tier === 'tier_4' ||
                lic.license_type === 'multi_store_host' ||
                lic.license_type === 'combined';
              const isNonProfit =
                lic.tier === 'tier_1' || lic.license_type === 'non_profit';
              const currentRank =
                lic.tier_rank ||
                (lic.tier === 'tier_4'
                  ? 4
                  : lic.tier === 'tier_3'
                    ? 3
                    : lic.tier === 'tier_2'
                      ? 2
                      : 1);

              const availableUpgrades = (['tier_2', 'tier_3', 'tier_4'] as const).filter(
                (tKey) => {
                  const cfg = tiersMap[tKey];
                  const fallbackRank = tKey === 'tier_4' ? 4 : tKey === 'tier_3' ? 3 : 2;
                  const targetRank = cfg?.rank || fallbackRank;
                  return targetRank > currentRank && cfg?.purchase_mode !== 'contact_only';
                }
              );

              return (
                <Table.Tr key={lic.id}>
                  <Table.Td>
                    <Group gap={6}>
                      <Badge
                        size="xs"
                        variant="outline"
                        className="gts-status-badge"
                        data-tone={isMulti ? 'gold' : undefined}
                      >
                        {isMulti
                          ? t('licenses.typeMultiHost')
                          : isNonProfit
                            ? t('licenses.typeNonProfit')
                            : t('licenses.typeSingle')}
                      </Badge>
                      {lic.discount_percent > 0 && (
                        <Badge
                          size="xs"
                          variant="outline"
                          className="gts-status-badge"
                          data-tone="success"
                        >
                          -{lic.discount_percent}%
                        </Badge>
                      )}
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Badge size="sm" variant="outline" className="gts-tier-badge">
                      {lic.tier_details?.display_label || lic.tier}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    <Group gap={6} wrap="wrap">
                      <Badge
                        size="xs"
                        variant="outline"
                        className="gts-game-meta-tag"
                      >
                        {t('licenses.slotCounter', {
                          used: stats.activeCount,
                          max: stats.maxAllowed,
                        })}
                      </Badge>
                      {stats.attachedClubs.length > 0 ? (
                        stats.attachedClubs.map((c) => (
                          <Badge
                            key={c.id}
                            variant="outline"
                            className="gts-status-badge"
                            data-tone="success"
                          >
                            {c.name}
                          </Badge>
                        ))
                      ) : (
                        <Badge
                          variant="outline"
                          className="gts-status-badge"
                          data-tone="warning"
                        >
                          {t('licenses.slotFree')}
                        </Badge>
                      )}
                      {stats.remaining > 0 && stats.attachedClubs.length > 0 && (
                        <Badge
                          size="xs"
                          variant="outline"
                          className="gts-status-badge"
                          data-tone="warning"
                        >
                          {t('licenses.slotsRemaining', { count: stats.remaining })}
                        </Badge>
                      )}
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Text size="xs" fw={700} className="gts-text-heading">
                      {t('checkout.pricePerMonth', {
                        price: (lic.price_eur ?? 0).toFixed(2),
                      })}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    {(() => {
                      const dateLocale =
                        locale === 'de'
                          ? 'de-DE'
                          : locale === 'fr'
                            ? 'fr-FR'
                            : locale === 'pl'
                              ? 'pl-PL'
                              : 'en-GB';
                      const formattedDate = lic.valid_until
                        ? new Date(lic.valid_until).toLocaleDateString(dateLocale)
                        : null;
                      const canToggleRenew = Boolean(
                        lic.status === 'active' &&
                          !lic.is_trial &&
                          lic.stripe_subscription_id
                      );

                      if (lic.status === 'past_due') {
                        return (
                          <Badge size="xs" variant="outline" className="gts-status-badge" data-tone="danger">
                            {t('licenses.statusPastDue')}
                          </Badge>
                        );
                      }
                      if (lic.status === 'canceled') {
                        return (
                          <Badge size="xs" variant="outline" className="gts-status-badge" data-tone="muted">
                            {t('licenses.statusCanceled')}
                          </Badge>
                        );
                      }
                      if (lic.is_trial) {
                        return (
                          <Stack gap={4}>
                            <Badge size="xs" variant="outline" className="gts-status-badge" data-tone="accent">
                              {t('licenses.statusTrial')}
                            </Badge>
                            {formattedDate && (
                              <Text size="xs" className="gts-text-muted">
                                {t('licenses.endsOn', { date: formattedDate })}
                              </Text>
                            )}
                          </Stack>
                        );
                      }
                      if (!lic.valid_until && !lic.stripe_subscription_id) {
                        return (
                          <Badge size="xs" variant="outline" className="gts-status-badge" data-tone="success">
                            {t('licenses.statusUnlimited')}
                          </Badge>
                        );
                      }

                      const isCanceling = Boolean(lic.cancel_at_period_end);
                      return (
                        <Stack gap={4}>
                          <Badge
                            size="xs"
                            variant="outline"
                            className="gts-status-badge"
                            data-tone={isCanceling ? 'warning' : 'success'}
                          >
                            {isCanceling
                              ? t('licenses.autoRenewOff')
                              : t('licenses.autoRenewOn')}
                          </Badge>
                          {formattedDate && (
                            <Text size="xs" className="gts-text-muted">
                              {isCanceling
                                ? t('licenses.endsOn', { date: formattedDate })
                                : t('licenses.renewsOn', { date: formattedDate })}
                            </Text>
                          )}
                          {canToggleRenew && (
                            <Button
                              size="compact-xs"
                              variant="default"
                              className={isCanceling ? 'gts-btn-primary' : 'gts-btn-ghost'}
                              loading={togglingRenewId === lic.id}
                              onClick={() => handleToggleAutoRenew(lic, isCanceling)}
                            >
                              {isCanceling
                                ? t('licenses.resumeAutoRenew')
                                : t('licenses.pauseAutoRenew')}
                            </Button>
                          )}
                        </Stack>
                      );
                    })()}
                  </Table.Td>
                  <Table.Td>
                    {availableUpgrades.length === 0 ? (
                      <Badge
                        variant="outline"
                        size="xs"
                        className="gts-status-badge"
                        data-tone="muted"
                      >
                        {t('licenses.maxTier')}
                      </Badge>
                    ) : (
                      <Group gap="xs">
                        {availableUpgrades.map((upKey) => {
                          const upCfg = tiersMap[upKey];
                          return (
                            <Button
                              key={upKey}
                              size="xs"
                              variant="default"
                              className="gts-btn-primary"
                              rightSection={<IconArrowUpRight size={14} />}
                              onClick={() => handleUpgradeLicense(lic, upKey)}
                            >
                              {upCfg?.name || upKey}
                            </Button>
                          );
                        })}
                      </Group>
                    )}
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
        </Table.ScrollContainer>
      </Paper>

      {/* 2. Available Store Slots -> Create Store */}
      {availableSlotLicenses.length > 0 && (
        <Paper
          component="form"
          onSubmit={handleCreateStoreFromSlot}
          p="lg"
          radius="md"
          className="gts-panel-card gts-form"
        >
          <Text className="gts-section-heading" mb="md">
            {t('licenses.assignSectionTitle', { count: totalRemainingSlots })}
          </Text>

          <Group mb="sm">
            <Switch
              size="xs"
              label={t('licenses.virtualClubSwitch')}
              checked={newStoreIsVirtual}
              onChange={(e) => setNewStoreIsVirtual(e.currentTarget.checked)}
            />
          </Group>

          <SimpleGrid cols={{ base: 1, sm: 4 }} spacing="sm" className="gts-align-end">
            <Select
              label={t('licenses.licenseLabel')}
              size="xs"
              value={assignLicenseId || availableSlotLicenses[0]?.id}
              onChange={setAssignLicenseId}
              data={availableSlotLicenses.map((l) => {
                const st = getLicenseSlotStats(l);
                return {
                  value: l.id,
                  label: `${l.tier_details?.name || l.tier} (${t('licenses.slotsRemaining', {
                    count: st.remaining,
                  })})`,
                };
              })}
            />
            <TextInput
              label={t('licenses.storeNameLabel')}
              placeholder={t('licenses.storeNamePlaceholder')}
              size="xs"
              required
              value={newStoreName}
              onChange={(e) => setNewStoreName(e.currentTarget.value)}
            />
            {!newStoreIsVirtual && (
              <TextInput
                label={t('licenses.cityLabel')}
                placeholder={t('licenses.cityPlaceholder')}
                size="xs"
                value={newStoreCity}
                onChange={(e) => setNewStoreCity(e.currentTarget.value)}
              />
            )}
            <Button
              type="submit"
              size="xs"
              variant="default"
              className="gts-btn-primary"
              loading={creatingStore}
              leftSection={<IconPlus size={14} />}
            >
              {t('licenses.createStoreCta')}
            </Button>
          </SimpleGrid>
        </Paper>
      )}

      {/* 3. Multi-Store Expansion (Fortress of Terra / tier_4) */}
      <Paper
        p="lg"
        radius="md"
        className="gts-panel-card gts-form gts-license-plan"
        data-active={hasFortressHost ? 'true' : undefined}
      >
        <Group justify="space-between" mb="sm" wrap="wrap">
          <Text className="gts-section-heading">
            {t('licenses.addSlotTitle')}
          </Text>
          <Badge
            variant="outline"
            className="gts-status-badge"
            data-tone={hasFortressHost ? 'gold' : 'muted'}
          >
            {hasFortressHost
              ? t('licenses.fortressActive')
              : t('licenses.fortressRequired')}
          </Badge>
        </Group>

        {hasFortressHost && (
          <form onSubmit={handleAddExtraStoreSlot}>
            <Group align="flex-end" gap="md" wrap="wrap">
              {activeTier4Licenses.length > 1 && (
                <Select
                  label={t('licenses.hostLicenseLabel')}
                  size="xs"
                  className="gts-grow-240"
                  value={slotLicenseId || activeTier4Licenses[0]?.id}
                  onChange={setSlotLicenseId}
                  data={activeTier4Licenses.map((l) => {
                    const st = getLicenseSlotStats(l);
                    return {
                      value: l.id,
                      label: `${l.tier_details?.name || l.tier} (${t('licenses.slotCounter', {
                        used: st.activeCount,
                        max: st.maxAllowed,
                      })})`,
                    };
                  })}
                />
              )}

              <NumberInput
                label={t('licenses.slotCountLabel')}
                size="xs"
                min={1}
                max={20}
                value={extraSlotCount}
                onChange={(v) => setExtraSlotCount(Math.max(1, Number(v) || 1))}
              />

              <Button
                type="submit"
                size="xs"
                variant="default"
                className="gts-btn-primary"
                loading={addingSlot}
                leftSection={<IconPlus size={14} />}
              >
                {t('licenses.addSlotCta')}
              </Button>
            </Group>
          </form>
        )}
      </Paper>
    </Stack>
  );
}