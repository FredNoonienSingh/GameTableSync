'use client';

import React, { useMemo, useState } from 'react';
import { Badge } from '@mantine/core';
import { useLocale } from 'next-intl';
import {
  AnnouncementManager,
  DocsCallout,
  DocsInteractiveDemoBox,
  DocsPrevNextNav,
  DocsSectionHeader,
  DocsShell,
  DocsStepList,
  DocsStorefrontThemeSandbox,
  type AnnouncementItem,
} from '@gts/ui';
import { useDocsShellProps } from '../docsNav';

export default function ClubStorefrontDocsPage() {
  const locale = useLocale();
  const { t, base, shellProps } = useDocsShellProps(locale);

  const initialAnnouncements: AnnouncementItem[] = useMemo(
    () => [
      {
        id: 'docs-ann-1',
        title: t('clubSetup.sampleAnn1Title'),
        body: t('clubSetup.sampleAnn1Body'),
        is_pinned: true,
        author_name: 'Iron Bastion Team',
        created_at: '2026-12-14T11:30:00Z',
      },
      {
        id: 'docs-ann-2',
        title: t('clubSetup.sampleAnn2Title'),
        body: t('clubSetup.sampleAnn2Body'),
        is_pinned: false,
        author_name: 'Lukas (Keymaster)',
        created_at: '2026-12-12T15:00:00Z',
      },
    ],
    [t]
  );

  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>(initialAnnouncements);
  const [annBanner, setAnnBanner] = useState<{ type: 'success' | 'error'; msg: string } | null>(
    null
  );

  const handleCreateAnnouncement = async (payload: {
    title: string;
    body: string;
    is_pinned: boolean;
    imageFile: File | null;
  }) => {
    const newItem: AnnouncementItem = {
      id: `docs-ann-${Date.now()}`,
      title: payload.title,
      body: payload.body,
      is_pinned: payload.is_pinned,
      author_name: 'You (Store Clerk)',
      created_at: new Date().toISOString(),
    };
    setAnnouncements((prev) =>
      payload.is_pinned ? [newItem, ...prev] : [...prev, newItem]
    );
    setAnnBanner({ type: 'success', msg: t('clubSetup.announcementSaved') });
    return true;
  };

  const handleDeleteAnnouncement = async (id: string) => {
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
  };

  const steps = [
    {
      stepNumber: '01',
      title: t('clubStorefront.steps.s1Title'),
      body: t('clubStorefront.steps.s1Body'),
      tip: t('clubStorefront.steps.s1Tip'),
    },
    {
      stepNumber: '02',
      title: t('clubStorefront.steps.s2Title'),
      body: t('clubStorefront.steps.s2Body'),
    },
    {
      stepNumber: '03',
      title: t('clubStorefront.steps.s3Title'),
      body: t('clubStorefront.steps.s3Body'),
    },
  ];

  return (
    <DocsShell {...shellProps} activeKey="club-storefront">
      <DocsSectionHeader
        badge={t('clubStorefront.badge')}
        title={t('clubStorefront.title')}
        subtitle={t('clubStorefront.subtitle')}
      />

      <Badge variant="outline" size="md" className="gts-status-badge" data-tone="info" w="fit-content">
        {t('clubStorefront.whereBadge')}
      </Badge>

      <DocsStepList steps={steps} />

      <DocsInteractiveDemoBox
        badge={t('clubStorefront.demoThemeBadge')}
        title={t('clubStorefront.demoThemeTitle')}
        caption={t('clubStorefront.demoThemeCaption')}
      >
        <DocsStorefrontThemeSandbox
          locale={locale}
          labels={{
            editorTitle: t('clubStorefront.themeSandbox.editorTitle'),
            previewTitle: t('clubStorefront.themeSandbox.previewTitle'),
            nameLabel: t('clubStorefront.themeSandbox.nameLabel'),
            taglineLabel: t('clubStorefront.themeSandbox.taglineLabel'),
            themeLabel: t('clubStorefront.themeSandbox.themeLabel'),
            privateLabel: t('clubStorefront.themeSandbox.privateLabel'),
            publicBadge: t('clubStorefront.themeSandbox.publicBadge'),
            privateBadge: t('clubStorefront.themeSandbox.privateBadge'),
            openTodayBadge: t('clubStorefront.themeSandbox.openTodayBadge'),
            previewHint: t('clubStorefront.themeSandbox.previewHint'),
          }}
        />
      </DocsInteractiveDemoBox>

      <DocsInteractiveDemoBox
        badge={t('clubSetup.demoAnnouncementsBadge')}
        title={t('clubSetup.demoAnnouncementsTitle')}
        caption={t('clubSetup.demoAnnouncementsCaption')}
      >
        <AnnouncementManager
          announcements={announcements}
          locale={locale}
          statusBanner={annBanner}
          onDismissBanner={() => setAnnBanner(null)}
          onCreate={handleCreateAnnouncement}
          onDelete={handleDeleteAnnouncement}
          labels={{
            sectionTitle: t('clubSetup.announcementLabels.sectionTitle'),
            sectionSubtitle: t('clubSetup.announcementLabels.sectionSubtitle'),
            titleLabel: t('clubSetup.announcementLabels.titleLabel'),
            titlePlaceholder: t('clubSetup.announcementLabels.titlePlaceholder'),
            bodyLabel: t('clubSetup.announcementLabels.bodyLabel'),
            bodyPlaceholder: t('clubSetup.announcementLabels.bodyPlaceholder'),
            imageLabel: t('clubSetup.announcementLabels.imageLabel'),
            imagePlaceholder: t('clubSetup.announcementLabels.imagePlaceholder'),
            clearImage: t('clubSetup.announcementLabels.clearImage'),
            pinLabel: t('clubSetup.announcementLabels.pinLabel'),
            publishButton: t('clubSetup.announcementLabels.publishButton'),
            listTitle: t('clubSetup.announcementLabels.listTitle'),
            emptyList: t('clubSetup.announcementLabels.emptyList'),
            pinnedBadge: t('clubSetup.announcementLabels.pinnedBadge'),
            deleteTooltip: t('clubSetup.announcementLabels.deleteTooltip'),
          }}
        />
      </DocsInteractiveDemoBox>

      <DocsCallout
        tone="tip"
        title={t('clubStorefront.calloutTitle')}
        body={t('clubStorefront.calloutBody')}
      />

      <DocsPrevNextNav
        prev={{
          href: `${base}/club-tables`,
          eyebrow: t('shell.prevLabel'),
          label: t('nav.clubTables.label'),
        }}
        next={{
          href: `${base}/club-operations`,
          eyebrow: t('shell.nextLabel'),
          label: t('nav.clubOperations.label'),
        }}
      />
    </DocsShell>
  );
}
