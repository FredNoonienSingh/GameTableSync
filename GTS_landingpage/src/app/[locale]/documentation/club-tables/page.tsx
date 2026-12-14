'use client';

import React from 'react';
import { Badge } from '@mantine/core';
import { useLocale } from 'next-intl';
import {
  DocsCallout,
  DocsInteractiveDemoBox,
  DocsPrevNextNav,
  DocsSectionHeader,
  DocsShell,
  DocsStepList,
  DocsTableAndBlockerSandbox,
} from '@gts/ui';
import { useDocsShellProps } from '../docsNav';

export default function ClubTablesDocsPage() {
  const locale = useLocale();
  const { t, base, shellProps } = useDocsShellProps(locale);

  const steps = [
    {
      stepNumber: '01',
      title: t('clubTables.steps.s1Title'),
      body: t('clubTables.steps.s1Body'),
      tip: t('clubTables.steps.s1Tip'),
    },
    {
      stepNumber: '02',
      title: t('clubTables.steps.s2Title'),
      body: t('clubTables.steps.s2Body'),
    },
    {
      stepNumber: '03',
      title: t('clubTables.steps.s3Title'),
      body: t('clubTables.steps.s3Body'),
      tip: t('clubTables.steps.s3Tip'),
    },
  ];

  return (
    <DocsShell {...shellProps} activeKey="club-tables">
      <DocsSectionHeader
        badge={t('clubTables.badge')}
        title={t('clubTables.title')}
        subtitle={t('clubTables.subtitle')}
      />

      <Badge variant="outline" size="md" className="gts-status-badge" data-tone="info" w="fit-content">
        {t('clubTables.whereBadge')}
      </Badge>

      <DocsStepList steps={steps} />

      <DocsInteractiveDemoBox
        badge={t('clubTables.demoBadge')}
        title={t('clubTables.demoTitle')}
        caption={t('clubTables.demoCaption')}
      >
        <DocsTableAndBlockerSandbox
          labels={{
            addTableTitle: t('clubTables.sandbox.addTableTitle'),
            tableNameLabel: t('clubTables.sandbox.tableNameLabel'),
            tableNamePlaceholder: t('clubTables.sandbox.tableNamePlaceholder'),
            categoryLabel: t('clubTables.sandbox.categoryLabel'),
            catWargaming: t('clubTables.sandbox.catWargaming'),
            catCardBoard: t('clubTables.sandbox.catCardBoard'),
            dimensionsLabel: t('clubTables.sandbox.dimensionsLabel'),
            dimensionsPlaceholder: t('clubTables.sandbox.dimensionsPlaceholder'),
            addTableBtn: t('clubTables.sandbox.addTableBtn'),
            blockerTitle: t('clubTables.sandbox.blockerTitle'),
            blockerTargetLabel: t('clubTables.sandbox.blockerTargetLabel'),
            blockerAllOption: t('clubTables.sandbox.blockerAllOption'),
            blockerReasonLabel: t('clubTables.sandbox.blockerReasonLabel'),
            blockerReasonPlaceholder: t('clubTables.sandbox.blockerReasonPlaceholder'),
            blockBtn: t('clubTables.sandbox.blockBtn'),
            unblockAllBtn: t('clubTables.sandbox.unblockAllBtn'),
            tableAddedMsg: String(t.raw('clubTables.sandbox.tableAddedMsg')),
            blockedMsg: String(t.raw('clubTables.sandbox.blockedMsg')),
            unblockedMsg: t('clubTables.sandbox.unblockedMsg'),
            tableToggledMsg: String(t.raw('clubTables.sandbox.tableToggledMsg')),
            statusFree: t('clubTables.sandbox.statusFree'),
            statusOccupied: t('clubTables.sandbox.statusOccupied'),
          }}
        />
      </DocsInteractiveDemoBox>

      <DocsCallout
        tone="tip"
        title={t('clubTables.calloutTitle')}
        body={t('clubTables.calloutBody')}
      />

      <DocsPrevNextNav
        prev={{
          href: `${base}/club-setup`,
          eyebrow: t('shell.prevLabel'),
          label: t('nav.clubSetup.label'),
        }}
        next={{
          href: `${base}/club-storefront`,
          eyebrow: t('shell.nextLabel'),
          label: t('nav.clubStorefront.label'),
        }}
      />
    </DocsShell>
  );
}
