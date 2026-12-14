'use client';

import React, { useState } from 'react';
import { Alert, Badge, Paper, Stack, Table, Text, Title } from '@mantine/core';
import { IconCheck } from '@tabler/icons-react';
import { useLocale } from 'next-intl';
import {
  DocsCallout,
  DocsInteractiveDemoBox,
  DocsModerationSandbox,
  DocsPrevNextNav,
  DocsSectionHeader,
  DocsShell,
  DocsStepList,
  ShiftPlannerControls,
  type BulkShiftPayload,
  type ShiftTemplateItem,
} from '@gts/ui';
import { useDocsShellProps } from '../docsNav';

const MENU_KEYS = [
  'overview',
  'publicPage',
  'announcements',
  'events',
  'tournaments',
  'campaigns',
  'pictures',
  'banlist',
  'employees',
  'discord',
  'licenses',
] as const;

const DEMO_EMPLOYEES = [
  { value: 'emp-1', label: 'Lukas M. (Keymaster)' },
  { value: 'emp-2', label: 'Hannah K. (Counter / Judge)' },
  { value: 'emp-3', label: 'Timo R. (Staff)' },
];

export default function ClubOperationsDocsPage() {
  const locale = useLocale();
  const { t, base, shellProps } = useDocsShellProps(locale);

  const [staffRoles, setStaffRoles] = useState<string[]>(['Counter / POS', 'Judge', 'Keymaster']);
  const [shiftTemplates, setShiftTemplates] = useState<ShiftTemplateItem[]>([
    { id: 'tpl-early', name: 'Morning Open', start_time: '10:00', end_time: '15:00' },
    { id: 'tpl-fnm', name: 'FNM Evening Shift', start_time: '15:00', end_time: '22:00' },
  ]);
  const [shiftFeedback, setShiftFeedback] = useState<string | null>(null);

  const handleBulkCreateShifts = async (payload: BulkShiftPayload) => {
    const emp =
      DEMO_EMPLOYEES.find((e) => e.value === payload.employee_id)?.label || payload.employee_id;
    setShiftFeedback(
      t('clubSetup.shiftAssignedFeedback', {
        employee: emp,
        start: payload.start_time,
        end: payload.end_time,
        days: payload.weekdays.length,
      })
    );
    return true;
  };

  const weekdayShortLabels = t.raw('clubSetup.shiftLabels.weekdayShortLabels') as [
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
      title: t('clubOperations.steps.s1Title'),
      body: t('clubOperations.steps.s1Body'),
    },
    {
      stepNumber: '02',
      title: t('clubOperations.steps.s2Title'),
      body: t('clubOperations.steps.s2Body'),
    },
    {
      stepNumber: '03',
      title: t('clubOperations.steps.s3Title'),
      body: t('clubOperations.steps.s3Body'),
    },
  ];

  return (
    <DocsShell {...shellProps} activeKey="club-operations">
      <DocsSectionHeader
        badge={t('clubOperations.badge')}
        title={t('clubOperations.title')}
        subtitle={t('clubOperations.subtitle')}
      />

      <Badge variant="outline" size="md" className="gts-status-badge" data-tone="info" w="fit-content">
        {t('clubOperations.whereBadge')}
      </Badge>

      <DocsStepList steps={steps} />

      <DocsInteractiveDemoBox
        badge={t('clubOperations.demoModBadge')}
        title={t('clubOperations.demoModTitle')}
        caption={t('clubOperations.demoModCaption')}
      >
        <DocsModerationSandbox
          labels={{
            membersTitle: t('clubOperations.modSandbox.membersTitle'),
            approveBtn: t('clubOperations.modSandbox.approveBtn'),
            rejectBtn: t('clubOperations.modSandbox.rejectBtn'),
            promoteKeymasterBtn: t('clubOperations.modSandbox.promoteKeymasterBtn'),
            keymasterBadge: t('clubOperations.modSandbox.keymasterBadge'),
            memberBadge: t('clubOperations.modSandbox.memberBadge'),
            pendingBadge: t('clubOperations.modSandbox.pendingBadge'),
            banTitle: t('clubOperations.modSandbox.banTitle'),
            identifierLabel: t('clubOperations.modSandbox.identifierLabel'),
            identifierPlaceholder: t('clubOperations.modSandbox.identifierPlaceholder'),
            reasonLabel: t('clubOperations.modSandbox.reasonLabel'),
            reasonPlaceholder: t('clubOperations.modSandbox.reasonPlaceholder'),
            banBtn: t('clubOperations.modSandbox.banBtn'),
            unbanBtn: t('clubOperations.modSandbox.unbanBtn'),
            colUser: t('clubOperations.modSandbox.colUser'),
            colReason: t('clubOperations.modSandbox.colReason'),
            colAction: t('clubOperations.modSandbox.colAction'),
            emptyBans: t('clubOperations.modSandbox.emptyBans'),
            approvedMsg: String(t.raw('clubOperations.modSandbox.approvedMsg')),
            bannedMsg: String(t.raw('clubOperations.modSandbox.bannedMsg')),
            unbannedMsg: String(t.raw('clubOperations.modSandbox.unbannedMsg')),
          }}
        />
      </DocsInteractiveDemoBox>

      <DocsInteractiveDemoBox
        badge={t('clubSetup.demoShiftsBadge')}
        title={t('clubSetup.demoShiftsTitle')}
        caption={t('clubSetup.demoShiftsCaption')}
      >
        <Stack gap="md">
          {shiftFeedback && (
            <Alert
              className="gts-alert"
              data-tone="success"
              icon={<IconCheck size={16} />}
              withCloseButton
              onClose={() => setShiftFeedback(null)}
            >
              {shiftFeedback}
            </Alert>
          )}
          <ShiftPlannerControls
            staffRoles={staffRoles}
            shiftTemplates={shiftTemplates}
            employeeOptions={DEMO_EMPLOYEES}
            onSaveRoles={(nextRoles) => {
              setStaffRoles(nextRoles);
              setShiftFeedback(
                t('clubSetup.shiftRolesFeedback', { count: nextRoles.length })
              );
            }}
            onSaveTemplates={(nextTemplates) => {
              setShiftTemplates(nextTemplates);
              setShiftFeedback(
                t('clubSetup.shiftTemplatesFeedback', { count: nextTemplates.length })
              );
            }}
            onBulkCreateShifts={handleBulkCreateShifts}
            labels={{
              rolesTitle: t('clubSetup.shiftLabels.rolesTitle'),
              rolesSubtitle: t('clubSetup.shiftLabels.rolesSubtitle'),
              rolePlaceholder: t('clubSetup.shiftLabels.rolePlaceholder'),
              addRoleCta: t('clubSetup.shiftLabels.addRoleCta'),
              removeRoleTooltip: t('clubSetup.shiftLabels.removeRoleTooltip'),
              templatesTitle: t('clubSetup.shiftLabels.templatesTitle'),
              templatesSubtitle: t('clubSetup.shiftLabels.templatesSubtitle'),
              templateNameLabel: t('clubSetup.shiftLabels.templateNameLabel'),
              templateNamePlaceholder: t('clubSetup.shiftLabels.templateNamePlaceholder'),
              startTimeLabel: t('clubSetup.shiftLabels.startTimeLabel'),
              endTimeLabel: t('clubSetup.shiftLabels.endTimeLabel'),
              addTemplateCta: t('clubSetup.shiftLabels.addTemplateCta'),
              removeTemplateTooltip: t('clubSetup.shiftLabels.removeTemplateTooltip'),
              schedulerTitle: t('clubSetup.shiftLabels.schedulerTitle'),
              schedulerSubtitle: t('clubSetup.shiftLabels.schedulerSubtitle'),
              employeeLabel: t('clubSetup.shiftLabels.employeeLabel'),
              employeePlaceholder: t('clubSetup.shiftLabels.employeePlaceholder'),
              templateSelectLabel: t('clubSetup.shiftLabels.templateSelectLabel'),
              templateSelectPlaceholder: t('clubSetup.shiftLabels.templateSelectPlaceholder'),
              dateFromLabel: t('clubSetup.shiftLabels.dateFromLabel'),
              dateToLabel: t('clubSetup.shiftLabels.dateToLabel'),
              weekdaysLabel: t('clubSetup.shiftLabels.weekdaysLabel'),
              weekdayShortLabels,
              noteLabel: t('clubSetup.shiftLabels.noteLabel'),
              notePlaceholder: t('clubSetup.shiftLabels.notePlaceholder'),
              assignShiftsCta: t('clubSetup.shiftLabels.assignShiftsCta'),
            }}
          />
        </Stack>
      </DocsInteractiveDemoBox>

      {/* Complete "Where Do I Find What?" Club Menu Map */}
      <Stack gap="sm">
        <Title order={2} size="h3" className="brand-logo gts-docs-subheading">
          {t('clubSetup.menuMapHeading')}
        </Title>
        <Paper p="md" radius="md" className="gts-panel-card gts-docs-table-wrap">
          <Table.ScrollContainer minWidth={680}>
            <Table className="gts-docs-table" verticalSpacing="sm" horizontalSpacing="sm">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t('clubSetup.menuMapHeaders.section')}</Table.Th>
                  <Table.Th>{t('clubSetup.menuMapHeaders.purpose')}</Table.Th>
                  <Table.Th>{t('clubSetup.menuMapHeaders.role')}</Table.Th>
                  <Table.Th>{t('clubSetup.menuMapHeaders.tier')}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {MENU_KEYS.map((key) => (
                  <Table.Tr key={key}>
                    <Table.Td>
                      <Text size="sm" fw={700} className="gts-text-heading">
                        {t(`clubSetup.menuItems.${key}.name`)}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" className="gts-text-secondary">
                        {t(`clubSetup.menuItems.${key}.purpose`)}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" fw={700} className="gts-text-accent">
                        {t(`clubSetup.menuItems.${key}.role`)}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" className="gts-text-muted">
                        {t(`clubSetup.menuItems.${key}.tier`)}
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
        tone="warning"
        title={t('clubSetup.rolesCalloutTitle')}
        body={t('clubSetup.rolesCalloutBody')}
      />

      <DocsPrevNextNav
        prev={{
          href: `${base}/club-storefront`,
          eyebrow: t('shell.prevLabel'),
          label: t('nav.clubStorefront.label'),
        }}
        next={{
          href: `${base}/discord-bot`,
          eyebrow: t('shell.nextLabel'),
          label: t('nav.discordBot.label'),
        }}
      />
    </DocsShell>
  );
}
