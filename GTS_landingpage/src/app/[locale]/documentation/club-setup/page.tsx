'use client';

import React from 'react';
import { Badge, Paper, Stack, Table, Text, Title } from '@mantine/core';
import { useLocale } from 'next-intl';
import {
  DocsCallout,
  DocsInteractiveDemoBox,
  DocsPrevNextNav,
  DocsSectionHeader,
  DocsShell,
  DocsStepList,
  DocsStoreBasicsSandbox,
} from '@gts/ui';
import { useDocsShellProps } from '../docsNav';

const TIER_KEYS = ['t1', 't2', 't3', 't4'] as const;

export default function ClubSetupDocsPage() {
  const locale = useLocale();
  const { t, base, shellProps } = useDocsShellProps(locale);

  const weekdayLabels = t.raw('clubSetup.basicsSandbox.weekdayLabels') as [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];

  const steps = [
    {
      stepNumber: '01',
      title: t('clubSetup.steps.s1Title'),
      body: t('clubSetup.steps.s1Body'),
      tip: t('clubSetup.steps.s1Tip'),
    },
    {
      stepNumber: '02',
      title: t('clubSetup.steps.s2Title'),
      body: t('clubSetup.steps.s2Body'),
      tip: t('clubSetup.steps.s2Tip'),
    },
  ];

  return (
    <DocsShell {...shellProps} activeKey="club-setup">
      <DocsSectionHeader
        badge={t('clubSetup.badge')}
        title={t('clubSetup.title')}
        subtitle={t('clubSetup.subtitle')}
      />

      <DocsCallout
        tone="info"
        title={t('clubSetup.quickStartTitle')}
        body={t('clubSetup.quickStartBody')}
      />

      <DocsStepList steps={steps} />

      <DocsInteractiveDemoBox
        badge={t('clubSetup.basicsSandbox.badge')}
        title={t('clubSetup.basicsSandbox.title')}
        caption={t('clubSetup.basicsSandbox.caption')}
      >
        <DocsStoreBasicsSandbox
          locale={locale}
          labels={{
            slotSectionTitle: t('clubSetup.basicsSandbox.slotSectionTitle'),
            storeNameLabel: t('clubSetup.basicsSandbox.storeNameLabel'),
            storeNamePlaceholder: t('clubSetup.basicsSandbox.storeNamePlaceholder'),
            cityLabel: t('clubSetup.basicsSandbox.cityLabel'),
            cityPlaceholder: t('clubSetup.basicsSandbox.cityPlaceholder'),
            virtualToggleLabel: t('clubSetup.basicsSandbox.virtualToggleLabel'),
            virtualToggleHint: t('clubSetup.basicsSandbox.virtualToggleHint'),
            privateToggleLabel: t('clubSetup.basicsSandbox.privateToggleLabel'),
            privateOnNotice: t('clubSetup.basicsSandbox.privateOnNotice'),
            privateOffNotice: t('clubSetup.basicsSandbox.privateOffNotice'),
            systemsLabel: t('clubSetup.basicsSandbox.systemsLabel'),
            hoursTitle: t('clubSetup.basicsSandbox.hoursTitle'),
            openLabel: t('clubSetup.basicsSandbox.openLabel'),
            closedLabel: t('clubSetup.basicsSandbox.closedLabel'),
            saveBtn: t('clubSetup.basicsSandbox.saveBtn'),
            savedBanner: String(t.raw('clubSetup.basicsSandbox.savedBanner')),
            urlPreviewLabel: t('clubSetup.basicsSandbox.urlPreviewLabel'),
            weekdayLabels,
          }}
        />
      </DocsInteractiveDemoBox>

      {/* Tier Limits Reference Table */}
      <Stack gap="sm">
        <Title order={2} size="h3" className="brand-logo gts-docs-subheading">
          {t('clubSetup.tiersHeading')}
        </Title>
        <Paper p="md" radius="md" className="gts-panel-card gts-docs-table-wrap">
          <Table.ScrollContainer minWidth={640}>
            <Table className="gts-docs-table" verticalSpacing="sm" horizontalSpacing="sm">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t('clubSetup.tierHeaders.tier')}</Table.Th>
                  <Table.Th>{t('clubSetup.tierHeaders.price')}</Table.Th>
                  <Table.Th>{t('clubSetup.tierHeaders.limits')}</Table.Th>
                  <Table.Th>{t('clubSetup.tierHeaders.extras')}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {TIER_KEYS.map((key) => (
                  <Table.Tr key={key}>
                    <Table.Td>
                      <Badge variant="outline" size="sm" className="brand-logo gts-tier-badge">
                        {t(`clubSetup.tiers.${key}.name`)}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" fw={700} className="gts-text-heading">
                        {t(`clubSetup.tiers.${key}.price`)}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" className="gts-text-secondary">
                        {t(`clubSetup.tiers.${key}.limits`)}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" className="gts-text-secondary">
                        {t(`clubSetup.tiers.${key}.extras`)}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>
      </Stack>

      <DocsCallout
        tone="tip"
        title={t('clubSetup.calloutTitle')}
        body={t('clubSetup.calloutBody')}
      />

      <DocsPrevNextNav
        prev={{
          href: `${base}/companions`,
          eyebrow: t('shell.prevLabel'),
          label: t('nav.companions.label'),
        }}
        next={{
          href: `${base}/club-tables`,
          eyebrow: t('shell.nextLabel'),
          label: t('nav.clubTables.label'),
        }}
      />
    </DocsShell>
  );
}
