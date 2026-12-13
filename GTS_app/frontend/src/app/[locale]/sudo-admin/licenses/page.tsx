'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Center, Loader, Paper, Stack, Text, Title } from '@mantine/core';
import {
  AdminTrialLicenseManager,
  type AdminLicenseRow,
  type CreateTrialLicensePayload,
} from '@gts/ui';
import { getAuthJsonHeaders } from '../../../../lib/apiClient';

export default function SudoAdminLicensesPage() {
  const locale = useLocale();
  const t = useTranslations('SudoAdmin');

  const [licenses, setLicenses] = useState<AdminLicenseRow[]>([]);
  const [users, setUsers] = useState<Array<{ id: string; display_name: string; email: string }>>([]);
  const [clubs, setClubs] = useState<Array<{ id: string; name: string }>>([]);
  const [tiers, setTiers] = useState<Record<string, { name?: string; display_label?: string; label?: string }>>({});
  const [isAppAdmin, setIsAppAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    msg: string;
  } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const headers = getAuthJsonHeaders();
      const [licRes, targetsRes, tRes, meRes] = await Promise.all([
        fetch('/api/admin/licenses', { headers }),
        fetch('/api/admin/license-targets', { headers }),
        fetch('/api/billing/tiers'),
        fetch('/api/account/me', { headers }),
      ]);
      if (licRes.ok) setLicenses(await licRes.json());
      if (targetsRes.ok) {
        const td = await targetsRes.json();
        setUsers(Array.isArray(td.users) ? td.users : []);
        setClubs(Array.isArray(td.clubs) ? td.clubs : []);
      }
      if (tRes.ok) {
        const td = await tRes.json();
        setTiers(td.tiers || td || {});
      }
      if (meRes.ok) {
        const me = await meRes.json();
        setIsAppAdmin(Boolean(me?.user?.is_app_admin));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const userOptions = useMemo(
    () => users.map((u) => ({ value: u.id, label: `${u.display_name} (${u.email})` })),
    [users]
  );

  const clubOptions = useMemo(
    () => clubs.map((c) => ({ value: c.id, label: c.name })),
    [clubs]
  );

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

  const handleGenerateTrial = async (payload: CreateTrialLicensePayload) => {
    setSubmitting(true);
    setStatusBanner(null);
    try {
      const res = await fetch('/api/admin/licenses/trial', {
        method: 'POST',
        headers: getAuthJsonHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatusBanner({ type: 'error', msg: data.msg || t('licenses.createError') });
        return false;
      }
      setStatusBanner({ type: 'success', msg: data.msg || t('licenses.createSuccess') });
      await loadAll();
      return true;
    } catch {
      setStatusBanner({ type: 'error', msg: t('licenses.createError') });
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleExtendLicense = async (licenseId: string, days: number) => {
    setStatusBanner(null);
    const res = await fetch(`/api/admin/licenses/${licenseId}`, {
      method: 'PUT',
      headers: getAuthJsonHeaders(),
      body: JSON.stringify({ extend_days: days }),
    });
    const data = await res.json().catch(() => ({}));
    setStatusBanner({
      type: res.ok ? 'success' : 'error',
      msg: data.msg || (res.ok ? t('licenses.updateSuccess') : t('licenses.updateError')),
    });
    if (res.ok) await loadAll();
  };

  const handleMakeUnlimited = async (licenseId: string) => {
    setStatusBanner(null);
    const res = await fetch(`/api/admin/licenses/${licenseId}`, {
      method: 'PUT',
      headers: getAuthJsonHeaders(),
      body: JSON.stringify({ is_unlimited: true }),
    });
    const data = await res.json().catch(() => ({}));
    setStatusBanner({
      type: res.ok ? 'success' : 'error',
      msg: data.msg || (res.ok ? t('licenses.updateSuccess') : t('licenses.updateError')),
    });
    if (res.ok) await loadAll();
  };

  const handleDeleteLicense = async (licenseId: string) => {
    setStatusBanner(null);
    const res = await fetch(`/api/admin/licenses/${licenseId}`, {
      method: 'DELETE',
      headers: getAuthJsonHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    setStatusBanner({
      type: res.ok ? 'success' : 'error',
      msg: data.msg || (res.ok ? t('licenses.deleteSuccess') : t('licenses.deleteError')),
    });
    if (res.ok) await loadAll();
  };

  return (
    <Stack gap="lg" className="gts-full-width">
      <Paper p="lg" radius="md" className="gts-panel-header">
        <Stack gap={4}>
          <Title order={2} className="brand-logo gts-army-title">
            {t('licenses.headerTitle')}
          </Title>
          <Text size="sm" className="gts-text-muted">
            {t('licenses.headerSubtitle')}
          </Text>
        </Stack>
      </Paper>

      {loading ? (
        <Center py="xl">
          <Loader size="md" />
        </Center>
      ) : (
        <AdminTrialLicenseManager
          locale={locale}
          licenses={licenses}
          userOptions={userOptions}
          clubOptions={clubOptions}
          tierOptions={tierOptions}
          canCreateUnlimited={isAppAdmin}
          submitting={submitting}
          statusBanner={statusBanner}
          onDismissBanner={() => setStatusBanner(null)}
          onGenerateTrial={handleGenerateTrial}
          onExtendLicense={handleExtendLicense}
          onMakeUnlimited={handleMakeUnlimited}
          onDeleteLicense={handleDeleteLicense}
          labels={{
            generatorTitle: t('licenses.generatorTitle'),
            generatorSubtitle: t('licenses.generatorSubtitle'),
            ownerLabel: t('licenses.ownerLabel'),
            ownerPlaceholder: t('licenses.ownerPlaceholder'),
            tierLabel: t('licenses.tierLabel'),
            durationLabel: t('licenses.durationLabel'),
            unlimitedToggleLabel: t('licenses.unlimitedToggleLabel'),
            unlimitedPresetLabel: t('licenses.unlimitedPresetLabel'),
            unlimitedBadge: t('licenses.unlimitedBadge'),
            makeUnlimitedTooltip: t('licenses.makeUnlimitedTooltip'),
            filterUnlimited: t('licenses.filterUnlimited'),
            clubOptionalLabel: t('licenses.clubOptionalLabel'),
            clubOptionalPlaceholder: t('licenses.clubOptionalPlaceholder'),
            noteLabel: t('licenses.noteLabel'),
            notePlaceholder: t('licenses.notePlaceholder'),
            generateButton: t('licenses.generateButton'),
            listTitle: t('licenses.listTitle'),
            filterAll: t('licenses.filterAll'),
            filterTrials: t('licenses.filterTrials'),
            filterPaid: t('licenses.filterPaid'),
            colOwner: t('licenses.colOwner'),
            colFeatureSet: t('licenses.colFeatureSet'),
            colClubs: t('licenses.colClubs'),
            colValidity: t('licenses.colValidity'),
            colStatus: t('licenses.colStatus'),
            colActions: t('licenses.colActions'),
            trialBadge: t('licenses.trialBadge'),
            paidBadge: t('licenses.paidBadge'),
            expiredBadge: t('licenses.expiredBadge'),
            daysLeftSuffix: t('licenses.daysLeftSuffix'),
            unlimitedLabel: t('licenses.unlimitedLabel'),
            noClubsBound: t('licenses.noClubsBound'),
            extend14Tooltip: t('licenses.extend14Tooltip'),
            deleteTooltip: t('licenses.deleteTooltip'),
            emptyList: t('licenses.emptyList'),
            statusActive: t('licenses.statusActive'),
            statusCanceled: t('licenses.statusCanceled'),
            statusExpired: t('licenses.statusExpired'),
          }}
        />
      )}
    </Stack>
  );
}
