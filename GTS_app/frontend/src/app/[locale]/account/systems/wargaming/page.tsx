'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  WargamingAccountHubView,
  type SavedNecromundaGangSummary,
  type SavedWargamingForceSummary,
  type SavedWargamingRosterSummary,
} from '@gts/ui';
import { useAuth } from '../../../../../context/AuthContext';
import { getBearerHeader } from '../../../../../lib/apiClient';
import { getDocsPageUrl } from '../../../../../lib/legalUrl';

export default function AccountSystemsWargamingPage() {
  const locale = useLocale();
  const t = useTranslations('Account.systems.wargaming');
  const { token } = useAuth();
  const [rosters, setRosters] = useState<SavedWargamingRosterSummary[]>([]);
  const [gangs, setGangs] = useState<SavedNecromundaGangSummary[]>([]);
  const [forces, setForces] = useState<SavedWargamingForceSummary[]>([]);

  const loadRosters = useCallback(async () => {
    const bearer = getBearerHeader(token);
    if (!bearer.Authorization) return;
    try {
      const [resRosters, resGangs, resForces] = await Promise.all([
        fetch('/api/armylists', { headers: bearer }),
        fetch('/api/wargaming/gangs', { headers: bearer }),
        fetch('/api/wargaming/forces', { headers: bearer }),
      ]);
      if (resRosters.ok) {
        const data = await resRosters.json();
        if (Array.isArray(data)) setRosters(data);
      }
      if (resGangs.ok) {
        const gData = await resGangs.json();
        if (Array.isArray(gData)) setGangs(gData);
      }
      if (resForces.ok) {
        const fData = await resForces.json();
        if (Array.isArray(fData)) setForces(fData);
      }
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    loadRosters();
  }, [loadRosters]);

  const handleUploadRoster = useCallback(
    async (file: File): Promise<{ ok: boolean; msg?: string }> => {
      const bearer = getBearerHeader(token);
      if (!bearer.Authorization) return { ok: false };
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/armylists', {
        method: 'POST',
        headers: bearer,
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        await loadRosters();
        return { ok: true, msg: data.msg };
      }
      return { ok: false, msg: data.msg };
    },
    [token, loadRosters]
  );

  const handleDeleteRoster = useCallback(
    async (rosterId: string): Promise<boolean> => {
      const bearer = getBearerHeader(token);
      if (!bearer.Authorization) return false;
      const res = await fetch(`/api/armylists/${rosterId}`, {
        method: 'DELETE',
        headers: bearer,
      });
      if (!res.ok) return false;
      await loadRosters();
      return true;
    },
    [token, loadRosters]
  );

  const handleLoadRosterDetail = useCallback(async (rosterId: string) => {
    const res = await fetch(`/api/armylists/${rosterId}`);
    if (!res.ok) return null;
    return res.json();
  }, []);

  const handleDeleteGang = useCallback(
    async (gangId: string): Promise<boolean> => {
      const bearer = getBearerHeader(token);
      if (!bearer.Authorization) return false;
      const res = await fetch(`/api/wargaming/gangs/${gangId}`, {
        method: 'DELETE',
        headers: bearer,
      });
      if (!res.ok) return false;
      await loadRosters();
      return true;
    },
    [token, loadRosters]
  );

  const handleDeleteForce = useCallback(
    async (forceId: string): Promise<boolean> => {
      const bearer = getBearerHeader(token);
      if (!bearer.Authorization) return false;
      const res = await fetch(`/api/wargaming/forces/${forceId}`, {
        method: 'DELETE',
        headers: bearer,
      });
      if (!res.ok) return false;
      await loadRosters();
      return true;
    },
    [token, loadRosters]
  );

  return (
    <WargamingAccountHubView
      rosters={rosters}
      necromundaGangs={gangs}
      necromundaBasePath={`/${locale}/necromunda`}
      onDeleteNecromundaGang={handleDeleteGang}
      campaignForces={forces}
      campaignStudioBasePath={`/${locale}/wargaming-campaign`}
      catalogHref={`/${locale}/catalog`}
      onDeleteCampaignForce={handleDeleteForce}
      onUploadRoster={handleUploadRoster}
      onDeleteRoster={handleDeleteRoster}
      onLoadRosterDetail={handleLoadRosterDetail}
      docsHref={getDocsPageUrl(locale, 'companions')}
      docsLabel={t('docsGuide')}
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
        campaignForceNewTileTitle: t('hub.campaignForceNewTileTitle'),
        campaignForceNewTileSubtitle: t('hub.campaignForceNewTileSubtitle'),
        catalogBtnLabel: t('hub.catalogBtn'),
      }}
    />
  );
}
