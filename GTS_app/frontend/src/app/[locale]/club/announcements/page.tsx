'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Paper, Stack, Text, Title } from '@mantine/core';
import { AnnouncementManager, type AnnouncementItem } from '@gts/ui';
import { useClubManagement } from '../../../../context/ClubManagementContext';

function getBearerHeader(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const token = localStorage.getItem('token') || localStorage.getItem('access_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function ClubAnnouncementsPage() {
  const locale = useLocale();
  const t = useTranslations('Announcements');
  const { selectedClubId, clubDetail, canManageEvents } = useClubManagement();

  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    msg: string;
  } | null>(null);

  const loadAnnouncements = useCallback(async () => {
    if (!selectedClubId) return;
    const res = await fetch(`/api/clubs/${selectedClubId}/announcements`, {
      headers: getBearerHeader(),
    });
    if (res.ok) {
      setAnnouncements(await res.json());
    }
  }, [selectedClubId]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const handleCreate = async (payload: {
    title: string;
    body: string;
    is_pinned: boolean;
    imageFile: File | null;
  }) => {
    if (!selectedClubId) return false;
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

      const res = await fetch(`/api/clubs/${selectedClubId}/announcements`, {
        method: 'POST',
        headers: getBearerHeader(),
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusBanner({ type: 'error', msg: data.msg || t('createError') });
        return false;
      }
      setStatusBanner({ type: 'success', msg: data.msg || t('createSuccess') });
      await loadAnnouncements();
      return true;
    } catch {
      setStatusBanner({ type: 'error', msg: t('createError') });
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (announcementId: string) => {
    if (!selectedClubId) return;
    setStatusBanner(null);
    const res = await fetch(`/api/clubs/${selectedClubId}/announcements/${announcementId}`, {
      method: 'DELETE',
      headers: getBearerHeader(),
    });
    const data = await res.json();
    if (res.ok) {
      setStatusBanner({ type: 'success', msg: data.msg || t('deleteSuccess') });
      await loadAnnouncements();
    } else {
      setStatusBanner({ type: 'error', msg: data.msg || t('deleteError') });
    }
  };

  return (
    <Stack gap="lg">
      <Paper p="lg" radius="md" className="gts-panel-header">
        <Stack gap={4}>
          <Title order={2} className="brand-logo gts-section-heading-lg">
            {t('storeHeaderTitle')}
          </Title>
          <Text size="sm" className="gts-text-secondary">
            {t('storeHeaderSubtitle', { name: clubDetail?.name || '' })}
          </Text>
        </Stack>
      </Paper>

      <AnnouncementManager
        announcements={announcements}
        locale={locale}
        canCreate={canManageEvents}
        isSubmitting={submitting}
        statusBanner={statusBanner}
        onDismissBanner={() => setStatusBanner(null)}
        onCreate={handleCreate}
        onDelete={canManageEvents ? handleDelete : undefined}
        labels={{
          sectionTitle: t('storeFormTitle'),
          sectionSubtitle: t('storeFormSubtitle'),
          titleLabel: t('titleLabel'),
          titlePlaceholder: t('titlePlaceholder'),
          bodyLabel: t('bodyLabel'),
          bodyPlaceholder: t('bodyPlaceholder'),
          imageLabel: t('imageLabel'),
          imagePlaceholder: t('imagePlaceholder'),
          clearImage: t('clearImage'),
          pinLabel: t('pinLabel'),
          publishButton: t('publishButton'),
          listTitle: t('listTitle'),
          emptyList: t('emptyList'),
          pinnedBadge: t('pinnedBadge'),
          deleteTooltip: t('deleteTooltip'),
        }}
      />
    </Stack>
  );
}
