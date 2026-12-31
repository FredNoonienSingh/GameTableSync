'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Paper, Stack, Text, Title } from '@mantine/core';
import {
  CampaignManager,
  QRCodeModal,
  type AddCampaignSessionPayload,
  type CreateCampaignPayload,
  type UICampaign,
} from '@gts/ui';
import { useClubManagement } from '../../../../context/ClubManagementContext';
import { getAuthJsonHeaders } from '../../../../lib/apiClient';

export default function ClubCampaignsPage() {
  const locale = useLocale();
  const t = useTranslations('Campaigns');
  const tQr = useTranslations('QRCode');
  const { selectedClubId, clubDetail, canManageEvents } = useClubManagement();
  const [qrCampaign, setQrCampaign] = useState<UICampaign | null>(null);

  const [campaigns, setCampaigns] = useState<UICampaign[]>([]);
  const [systemOptionsByCategory, setSystemOptionsByCategory] = useState<{
    wargaming: string[];
    rpg: string[];
  }>({
    wargaming: ['Warhammer 40k', 'Age of Sigmar', 'Kill Team', 'Horus Heresy (30k)'],
    rpg: ['Dungeons & Dragons 5e', 'Pathfinder 2e', 'Call of Cthulhu'],
  });
  const [submitting, setSubmitting] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    msg: string;
  } | null>(null);

  const dmSuggestions = useMemo(() => {
    const names = new Set<string>();
    for (const emp of clubDetail?.employees || []) {
      if (emp.display_name) names.add(emp.display_name);
    }
    return Array.from(names);
  }, [clubDetail?.employees]);

  const loadCampaigns = useCallback(async () => {
    if (!selectedClubId) return;
    const [campRes, sysRes] = await Promise.all([
      fetch(`/api/campaigns?club_id=${encodeURIComponent(selectedClubId)}`, {
        headers: getAuthJsonHeaders(),
      }),
      fetch('/api/games/systems'),
    ]);
    if (campRes.ok) {
      setCampaigns(await campRes.json());
    }
    if (sysRes.ok) {
      const sysList: Array<{ name: string; category: string; is_active?: boolean }> =
        await sysRes.json();
      const wg = sysList
        .filter((s) => s.is_active !== false && s.category === 'wargaming')
        .map((s) => s.name);
      const rpg = sysList
        .filter((s) => s.is_active !== false && s.category === 'rpg')
        .map((s) => s.name);
      if (wg.length > 0 || rpg.length > 0) {
        setSystemOptionsByCategory({
          wargaming: wg.length > 0 ? wg : ['Warhammer 40k', 'Age of Sigmar'],
          rpg: rpg.length > 0 ? rpg : ['Dungeons & Dragons 5e', 'Pathfinder 2e'],
        });
      }
    }
  }, [selectedClubId]);

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  const handleCreate = async (payload: CreateCampaignPayload) => {
    if (!selectedClubId) return false;
    setSubmitting(true);
    setStatusBanner(null);
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: getAuthJsonHeaders(),
        body: JSON.stringify({
          ...payload,
          club_id: selectedClubId,
          is_virtual: Boolean(clubDetail?.is_virtual),
          start_date: payload.start_date || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatusBanner({ type: 'error', msg: data.msg || t('manager.createError') });
        return false;
      }
      setStatusBanner({ type: 'success', msg: data.msg || t('manager.createSuccess') });
      await loadCampaigns();
      return true;
    } catch {
      setStatusBanner({ type: 'error', msg: t('manager.createError') });
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (campaignId: string, status: string) => {
    setStatusBanner(null);
    const res = await fetch(`/api/campaigns/${campaignId}`, {
      method: 'PUT',
      headers: getAuthJsonHeaders(),
      body: JSON.stringify({ status }),
    });
    const data = await res.json().catch(() => ({}));
    setStatusBanner({
      type: res.ok ? 'success' : 'error',
      msg: data.msg || (res.ok ? t('actionSuccess') : t('actionError')),
    });
    if (res.ok) await loadCampaigns();
  };

  const handleAdvanceChapter = async (campaignId: string, nextChapter: number) => {
    setStatusBanner(null);
    const res = await fetch(`/api/campaigns/${campaignId}`, {
      method: 'PUT',
      headers: getAuthJsonHeaders(),
      body: JSON.stringify({ current_chapter: nextChapter }),
    });
    const data = await res.json().catch(() => ({}));
    setStatusBanner({
      type: res.ok ? 'success' : 'error',
      msg: data.msg || (res.ok ? t('actionSuccess') : t('actionError')),
    });
    if (res.ok) await loadCampaigns();
  };

  const handleAddSession = async (campaignId: string, payload: AddCampaignSessionPayload) => {
    setSubmitting(true);
    setStatusBanner(null);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/sessions`, {
        method: 'POST',
        headers: getAuthJsonHeaders(),
        body: JSON.stringify({
          chapter_number: payload.chapter_number,
          title: payload.title,
          summary: payload.summary,
          scheduled_at: payload.scheduled_at || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatusBanner({ type: 'error', msg: data.msg || t('actionError') });
        return false;
      }
      setStatusBanner({ type: 'success', msg: data.msg || t('actionSuccess') });
      await loadCampaigns();
      return true;
    } catch {
      setStatusBanner({ type: 'error', msg: t('actionError') });
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (campaignId: string) => {
    setStatusBanner(null);
    const res = await fetch(`/api/campaigns/${campaignId}`, {
      method: 'DELETE',
      headers: getAuthJsonHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    setStatusBanner({
      type: res.ok ? 'success' : 'error',
      msg: data.msg || (res.ok ? t('manager.deleteSuccess') : t('manager.deleteError')),
    });
    if (res.ok) await loadCampaigns();
  };

  return (
    <Stack gap="lg">
      <Paper p="lg" radius="md" className="gts-panel-header">
        <Stack gap={4}>
          <Title order={2} className="brand-logo gts-section-heading-lg">
            {t('manager.headerTitle')}
          </Title>
          <Text size="sm" className="gts-text-muted">
            {clubDetail?.name
              ? t('manager.headerSubtitle', { name: clubDetail.name })
              : t('manager.formSubtitle')}
          </Text>
        </Stack>
      </Paper>

      <CampaignManager
        campaigns={campaigns}
        systemOptionsByCategory={systemOptionsByCategory}
        dmSuggestions={dmSuggestions}
        canManage={canManageEvents}
        submitting={submitting}
        statusBanner={statusBanner}
        onDismissBanner={() => setStatusBanner(null)}
        onCreate={handleCreate}
        onUpdateStatus={handleUpdateStatus}
        onAdvanceChapter={handleAdvanceChapter}
        onAddSession={handleAddSession}
        onDelete={handleDelete}
        onOpenQr={setQrCampaign}
        labels={{
          formTitle: t('manager.formTitle'),
          formSubtitle: t('manager.formSubtitle'),
          nameLabel: t('manager.nameLabel'),
          namePlaceholder: t('manager.namePlaceholder'),
          categoryLabel: t('manager.categoryLabel'),
          categoryWargaming: t('wargaming'),
          categoryRpg: t('rpg'),
          systemLabel: t('manager.systemLabel'),
          systemPlaceholder: t('manager.systemPlaceholder'),
          dmLabel: t('manager.dmLabel'),
          dmPlaceholder: t('manager.dmPlaceholder'),
          typeLabel: t('manager.typeLabel'),
          typePlaceholder: t('manager.typePlaceholder'),
          settingLabel: t('manager.settingLabel'),
          settingPlaceholder: t('manager.settingPlaceholder'),
          cadenceLabel: t('manager.cadenceLabel'),
          cadencePlaceholder: t('manager.cadencePlaceholder'),
          maxPlayersLabel: t('manager.maxPlayersLabel'),
          totalChaptersLabel: t('manager.totalChaptersLabel'),
          startDateLabel: t('manager.startDateLabel'),
          descriptionLabel: t('manager.descriptionLabel'),
          descriptionPlaceholder: t('manager.descriptionPlaceholder'),
          createButton: t('manager.createButton'),
          listTitle: t('manager.listTitle'),
          emptyList: t('manager.emptyList'),
          statusRegistration: t('card.statusRegistration'),
          statusInProgress: t('card.statusInProgress'),
          statusCompleted: t('card.statusCompleted'),
          chapterProgress: String(t.raw('card.chapterProgress')),
          advanceChapterCta: t('manager.advanceChapterCta'),
          addSessionCta: t('manager.addSessionCta'),
          cancelCta: t('manager.cancelCta'),
          sessionChapterLabel: t('manager.sessionChapterLabel'),
          sessionTitleLabel: t('manager.sessionTitleLabel'),
          sessionTitlePlaceholder: t('manager.sessionTitlePlaceholder'),
          sessionSummaryLabel: t('manager.sessionSummaryLabel'),
          sessionSummaryPlaceholder: t('manager.sessionSummaryPlaceholder'),
          sessionDateLabel: t('manager.sessionDateLabel'),
          saveSessionCta: t('manager.saveSessionCta'),
          deleteTooltip: t('manager.deleteTooltip'),
          qrTooltip: tQr('openTooltip'),
        }}
      />

      <QRCodeModal
        opened={Boolean(qrCampaign)}
        onClose={() => setQrCampaign(null)}
        kind="campaign"
        target={qrCampaign?.id || null}
        title={qrCampaign?.name || ''}
        subtitle={
          qrCampaign
            ? `${qrCampaign.system}${qrCampaign.campaign_type ? ` · ${qrCampaign.campaign_type}` : ''}`
            : null
        }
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
