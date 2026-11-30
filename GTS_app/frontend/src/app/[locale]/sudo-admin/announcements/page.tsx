'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Paper, Stack, Text, Title } from '@mantine/core';
import { AnnouncementManager, type AnnouncementItem } from '@gts/ui';

function getBearerHeader(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const token =
    localStorage.getItem('access_token') ||
    localStorage.getItem('token') ||
    localStorage.getItem('gts_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function SudoAdminAnnouncementsPage() {
  const locale = useLocale();
  const tAnn = useTranslations('Announcements');

  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    msg: string;
  } | null>(null);

  const loadAnnouncements = useCallback(async () => {
    const res = await fetch('/api/admin/announcements', {
      headers: getBearerHeader(),
    });
    if (res.ok) setAnnouncements(await res.json());
  }, []);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const handleCreate = async (payload: {
    title: string;
    body: string;
    is_pinned: boolean;
    imageFile: File | null;
  }) => {
    setSubmitting(true);
    setStatusBanner(null);
    try {
      const formData = new FormData();
      formData.append('title', payload.title);
      formData.append('body', payload.body);
      formData.append('is_pinned', String(payload.is_pinned));
      if (payload.imageFile) {
        formData.append('image', payload.imageFile);
      }

      const res = await fetch('/api/admin/announcements', {
        method: 'POST',
        headers: getBearerHeader(),
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatusBanner({ type: 'error', msg: data.msg || tAnn('createError') });
        return false;
      }
      setStatusBanner({ type: 'success', msg: data.msg || tAnn('createSuccess') });
      await loadAnnouncements();
      return true;
    } catch {
      setStatusBanner({ type: 'error', msg: tAnn('createError') });
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setStatusBanner(null);
    const res = await fetch(`/api/admin/announcements/${id}`, {
      method: 'DELETE',
      headers: getBearerHeader(),
    });
    const data = await res.json().catch(() => ({}));
    setStatusBanner({
      type: res.ok ? 'success' : 'error',
      msg: data.msg || (res.ok ? tAnn('deleteSuccess') : tAnn('deleteError')),
    });
    if (res.ok) await loadAnnouncements();
  };

  return (
    <Stack gap="lg" className="gts-full-width">
      <Paper p="lg" radius="md" className="gts-panel-header">
        <Stack gap={4}>
          <Title order={2} className="brand-logo gts-army-title">
            {tAnn('globalFormTitle')}
          </Title>
          <Text size="sm" className="gts-text-muted">
            {tAnn('globalFormSubtitle')}
          </Text>
        </Stack>
      </Paper>

      <AnnouncementManager
        locale={locale}
        announcements={announcements}
        canCreate
        isSubmitting={submitting}
        statusBanner={statusBanner}
        onDismissBanner={() => setStatusBanner(null)}
        onCreate={handleCreate}
        onDelete={handleDelete}
        labels={{
          sectionTitle: tAnn('globalFormTitle'),
          sectionSubtitle: tAnn('globalFormSubtitle'),
          titleLabel: tAnn('titleLabel'),
          titlePlaceholder: tAnn('titlePlaceholder'),
          bodyLabel: tAnn('bodyLabel'),
          bodyPlaceholder: tAnn('bodyPlaceholder'),
          imageLabel: tAnn('imageLabel'),
          imagePlaceholder: tAnn('imagePlaceholder'),
          clearImage: tAnn('clearImage'),
          pinLabel: tAnn('pinLabel'),
          publishButton: tAnn('publishButton'),
          listTitle: tAnn('listTitle'),
          emptyList: tAnn('emptyList'),
          pinnedBadge: tAnn('pinnedBadge'),
          deleteTooltip: tAnn('deleteTooltip'),
        }}
      />
    </Stack>
  );
}
