'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  WargamingAccountHubView,
  type SavedNecromundaGangSummary,
  type SavedWargamingRosterSummary,
} from '@gts/ui';
import { useAuth } from '../../../../../context/AuthContext';

export default function AccountSystemsWargamingPage() {
  const locale = useLocale();
  const t = useTranslations('Account.systems.wargaming');
  const { token } = useAuth();
  const [rosters, setRosters] = useState<SavedWargamingRosterSummary[]>([]);
  const [gangs, setGangs] = useState<SavedNecromundaGangSummary[]>([]);

  const getActiveToken = useCallback(
    () =>
      token ||
      (typeof window !== 'undefined' ? localStorage.getItem('token') : null),
    [token]
  );

  const loadRosters = useCallback(async () => {
    const activeToken = getActiveToken();
    if (!activeToken) return;
    try {
      const [resRosters, resGangs] = await Promise.all([
        fetch('/api/armylists', { headers: { Authorization: `Bearer ${activeToken}` } }),
        fetch('/api/wargaming/gangs', { headers: { Authorization: `Bearer ${activeToken}` } }),
      ]);
      if (resRosters.ok) {
        const data = await resRosters.json();
        if (Array.isArray(data)) setRosters(data);
      }
      if (resGangs.ok) {
        const gData = await resGangs.json();
        if (Array.isArray(gData)) setGangs(gData);
      }
    } catch {
      // ignore
    }
  }, [getActiveToken]);

  useEffect(() => {
    loadRosters();
  }, [loadRosters]);

  const handleUploadRoster = useCallback(
    async (file: File): Promise<{ ok: boolean; msg?: string }> => {
      const activeToken = getActiveToken();
      if (!activeToken) return { ok: false };
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/armylists', {
        method: 'POST',
        headers: { Authorization: `Bearer ${activeToken}` },
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        await loadRosters();
        return { ok: true, msg: data.msg };
      }
      return { ok: false, msg: data.msg };
    },
    [getActiveToken, loadRosters]
  );

  const handleDeleteRoster = useCallback(
    async (rosterId: string): Promise<boolean> => {
      const activeToken = getActiveToken();
      if (!activeToken) return false;
      const res = await fetch(`/api/armylists/${rosterId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (!res.ok) return false;
      await loadRosters();
      return true;
    },
    [getActiveToken, loadRosters]
  );

  const handleLoadRosterDetail = useCallback(async (rosterId: string) => {
    const res = await fetch(`/api/armylists/${rosterId}`);
    if (!res.ok) return null;
    return res.json();
  }, []);

  const handleDeleteGang = useCallback(
    async (gangId: string): Promise<boolean> => {
      const activeToken = getActiveToken();
      if (!activeToken) return false;
      const res = await fetch(`/api/wargaming/gangs/${gangId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (!res.ok) return false;
      await loadRosters();
      return true;
    },
    [getActiveToken, loadRosters]
  );

  return (
    <WargamingAccountHubView
      rosters={rosters}
      necromundaGangs={gangs}
      necromundaBasePath={`/${locale}/necromunda`}
      onDeleteNecromundaGang={handleDeleteGang}
      onUploadRoster={handleUploadRoster}
      onDeleteRoster={handleDeleteRoster}
      onLoadRosterDetail={handleLoadRosterDetail}
      labels={{
        eyebrow: t('badge'),
        title: t('title'),
        subtitle: t('subtitle'),
        allSystemsTab: t('hub.allSystemsTab'),
        otherSystemsTab: t('hub.otherSystemsTab'),
        uploadTileTitle: t('hub.uploadTileTitle'),
        uploadTileSubtitle: t('hub.uploadTileSubtitle'),
        uploadingLabel: t('hub.uploadingLabel'),
        uploadSuccessToast: t('hub.uploadSuccessToast'),
        uploadErrorToast: t('hub.uploadErrorToast'),
        deleteRosterBtn: t('hub.deleteRosterBtn'),
        deletedToast: t('hub.deletedToast'),
        pointsUnit: t('hub.pointsUnit'),
        emptyHint: t('hub.emptyHint'),
        viewerModalTitle: t('hub.viewerModalTitle'),
        viewerLoadingLabel: t('hub.viewerLoadingLabel'),
        necromundaNewTileTitle: t('hub.necromundaNewTileTitle'),
        necromundaNewTileSubtitle: t('hub.necromundaNewTileSubtitle'),
      }}
    />
  );
}
