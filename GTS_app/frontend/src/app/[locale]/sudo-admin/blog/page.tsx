'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Alert, Center, Loader } from '@mantine/core';
import { IconAlertTriangle } from '@tabler/icons-react';
import {
  AdminBlogScheduleManager,
  type AdminBlogScheduleItem,
  type AdminBlogScheduleSummary,
} from '@gts/ui';
import { getAuthJsonHeaders } from '../../../../lib/apiClient';

export default function SudoAdminBlogSchedulePage() {
  const locale = useLocale();
  const t = useTranslations('SudoAdmin');

  const [items, setItems] = useState<AdminBlogScheduleItem[]>([]);
  const [summary, setSummary] = useState<AdminBlogScheduleSummary>({
    total: 0,
    live: 0,
    scheduled: 0,
    announced: 0,
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    tone: 'success' | 'danger' | 'info';
    text: string;
  } | null>(null);

  const loadSchedule = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/blog-schedule', { headers: getAuthJsonHeaders() });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.msg || `${t('errors.sync')} (HTTP ${res.status})`);
        return;
      }
      setItems(Array.isArray(data.items) ? data.items : []);
      if (data.summary) setSummary(data.summary);
    } catch {
      setErrorMsg(t('login.errorUnreachable'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  const handleUpdateItem = async (
    postKey: string,
    patch: { publish_at?: string; is_enabled?: boolean }
  ) => {
    setBusyKey(postKey);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/blog-schedule/${encodeURIComponent(postKey)}`, {
        method: 'PATCH',
        headers: getAuthJsonHeaders(),
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ tone: 'danger', text: data.msg || t('errors.sync') });
        return;
      }
      setNotice({
        tone: data.warning ? 'danger' : 'success',
        text: data.msg || t('blogSchedule.savedNotice'),
      });
      await loadSchedule();
    } catch {
      setNotice({ tone: 'danger', text: t('login.errorUnreachable') });
    } finally {
      setBusyKey(null);
    }
  };

  const handlePublishNow = async (postKey: string) => {
    setBusyKey(postKey);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/admin/blog-schedule/${encodeURIComponent(postKey)}/publish-now`,
        {
          method: 'POST',
          headers: getAuthJsonHeaders(),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ tone: 'danger', text: data.msg || t('errors.sync') });
        return;
      }
      setNotice({
        tone: data.warning ? 'danger' : 'success',
        text: data.msg || t('blogSchedule.publishedNotice'),
      });
      await loadSchedule();
    } catch {
      setNotice({ tone: 'danger', text: t('login.errorUnreachable') });
    } finally {
      setBusyKey(null);
    }
  };

  const handleAnnounceNow = async (postKey: string) => {
    setBusyKey(postKey);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/admin/blog-schedule/${encodeURIComponent(postKey)}/announce`,
        {
          method: 'POST',
          headers: getAuthJsonHeaders(),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ tone: 'danger', text: data.msg || t('errors.sync') });
        return;
      }
      setNotice({
        tone: data.warning ? 'danger' : 'success',
        text: data.msg || t('blogSchedule.announcedNotice'),
      });
      await loadSchedule();
    } catch {
      setNotice({ tone: 'danger', text: t('login.errorUnreachable') });
    } finally {
      setBusyKey(null);
    }
  };

  const handleApplyCadence = async (opts: { live_count: number; interval_days: number }) => {
    setBusyKey('__cadence__');
    setNotice(null);
    try {
      const res = await fetch('/api/admin/blog-schedule/auto-cadence', {
        method: 'POST',
        headers: getAuthJsonHeaders(),
        body: JSON.stringify(opts),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ tone: 'danger', text: data.msg || t('errors.sync') });
        return;
      }
      setNotice({
        tone: data.warning ? 'danger' : 'success',
        text: data.msg || t('blogSchedule.cadenceAppliedNotice'),
      });
      await loadSchedule();
    } catch {
      setNotice({ tone: 'danger', text: t('login.errorUnreachable') });
    } finally {
      setBusyKey(null);
    }
  };

  const handleProcessDue = async () => {
    setBusyKey('__process_due__');
    setNotice(null);
    try {
      const res = await fetch('/api/admin/blog-schedule/process-due', {
        method: 'POST',
        headers: getAuthJsonHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ tone: 'danger', text: data.msg || t('errors.sync') });
        return;
      }
      setNotice({
        tone: data.warning ? 'danger' : 'info',
        text: data.msg || `${t('blogSchedule.processedNotice')} (${data.processed_count ?? 0})`,
      });
      await loadSchedule();
    } catch {
      setNotice({ tone: 'danger', text: t('login.errorUnreachable') });
    } finally {
      setBusyKey(null);
    }
  };

  if (loading && items.length === 0) {
    return (
      <Center py="xl">
        <Loader size="md" />
      </Center>
    );
  }

  if (errorMsg && items.length === 0) {
    return (
      <Alert className="gts-alert" data-tone="danger" icon={<IconAlertTriangle size={18} />}>
        {errorMsg}
      </Alert>
    );
  }

  return (
    <AdminBlogScheduleManager
      locale={locale}
      items={items}
      summary={summary}
      busyKey={busyKey}
      statusNotice={notice}
      onDismissNotice={() => setNotice(null)}
      onRefresh={loadSchedule}
      onUpdateItem={handleUpdateItem}
      onPublishNow={handlePublishNow}
      onAnnounceNow={handleAnnounceNow}
      onApplyCadence={handleApplyCadence}
      onProcessDue={handleProcessDue}
      labels={{
        headerTitle: t('blogSchedule.headerTitle'),
        headerSubtitle: t('blogSchedule.headerSubtitle'),
        refreshTooltip: t('header.refreshTooltip'),
        statTotal: t('blogSchedule.statTotal'),
        statLive: t('blogSchedule.statLive'),
        statScheduled: t('blogSchedule.statScheduled'),
        statAnnounced: t('blogSchedule.statAnnounced'),
        cadenceTitle: t('blogSchedule.cadenceTitle'),
        cadenceSubtitle: t('blogSchedule.cadenceSubtitle'),
        liveCountLabel: t('blogSchedule.liveCountLabel'),
        intervalDaysLabel: t('blogSchedule.intervalDaysLabel'),
        applyCadenceBtn: t('blogSchedule.applyCadenceBtn'),
        processDueBtn: t('blogSchedule.processDueBtn'),
        colOrder: t('blogSchedule.colOrder'),
        colArticle: t('blogSchedule.colArticle'),
        colStatus: t('blogSchedule.colStatus'),
        colPublishAt: t('blogSchedule.colPublishAt'),
        colEnabled: t('blogSchedule.colEnabled'),
        colBroadcast: t('blogSchedule.colBroadcast'),
        colActions: t('blogSchedule.colActions'),
        statusLive: t('blogSchedule.statusLive'),
        statusScheduled: t('blogSchedule.statusScheduled'),
        statusPaused: t('blogSchedule.statusPaused'),
        announcedBadge: String(t.raw('blogSchedule.announcedBadge')),
        pendingBroadcastBadge: t('blogSchedule.pendingBroadcastBadge'),
        saveDateTooltip: t('blogSchedule.saveDateTooltip'),
        publishNowTooltip: t('blogSchedule.publishNowTooltip'),
        reannounceTooltip: t('blogSchedule.reannounceTooltip'),
      }}
    />
  );
}
