'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { Paper, Stack, Text, Title } from '@mantine/core';
import {
  DocsCallout,
  DocsCommandTable,
  DocsPrevNextNav,
  DocsSectionHeader,
  DocsShell,
  DocsStepList,
} from '@gts/ui';
import { useDocsShellProps } from '../docsNav';

export default function DiscordBotDocsPage() {
  const locale = useLocale();
  const { t, base, shellProps } = useDocsShellProps(locale);

  const steps = [
    {
      stepNumber: '01',
      title: t('discordBot.steps.s1Title'),
      body: t('discordBot.steps.s1Body'),
      tip: t('discordBot.steps.s1Tip'),
    },
    {
      stepNumber: '02',
      title: t('discordBot.steps.s2Title'),
      body: t('discordBot.steps.s2Body'),
      tip: t('discordBot.steps.s2Tip'),
    },
    {
      stepNumber: '03',
      title: t('discordBot.steps.s3Title'),
      body: t('discordBot.steps.s3Body'),
      code: t('discordBot.steps.s3Code'),
    },
    {
      stepNumber: '04',
      title: t('discordBot.steps.s4Title'),
      body: t('discordBot.steps.s4Body'),
      code: t('discordBot.steps.s4Code'),
    },
    {
      stepNumber: '05',
      title: t('discordBot.steps.s5Title'),
      body: t('discordBot.steps.s5Body'),
      code: t('discordBot.steps.s5Code'),
    },
  ];

  const commands = [
    {
      command: t('discordBot.commands.linkClub.cmd'),
      permission: t('discordBot.commands.linkClub.perm'),
      description: t('discordBot.commands.linkClub.desc'),
    },
    {
      command: t('discordBot.commands.setLanguage.cmd'),
      permission: t('discordBot.commands.setLanguage.perm'),
      description: t('discordBot.commands.setLanguage.desc'),
    },
    {
      command: t('discordBot.commands.gtsStatus.cmd'),
      permission: t('discordBot.commands.gtsStatus.perm'),
      description: t('discordBot.commands.gtsStatus.desc'),
    },
    {
      command: t('discordBot.commands.gtsPing.cmd'),
      permission: t('discordBot.commands.gtsPing.perm'),
      description: t('discordBot.commands.gtsPing.desc'),
    },
    {
      command: t('discordBot.commands.setupPanel.cmd'),
      permission: t('discordBot.commands.setupPanel.perm'),
      description: t('discordBot.commands.setupPanel.desc'),
    },
    {
      command: t('discordBot.commands.games.cmd'),
      permission: t('discordBot.commands.games.perm'),
      description: t('discordBot.commands.games.desc'),
    },
    {
      command: t('discordBot.commands.tables.cmd'),
      permission: t('discordBot.commands.tables.perm'),
      description: t('discordBot.commands.tables.desc'),
    },
    {
      command: t('discordBot.commands.matchRoom.cmd'),
      permission: t('discordBot.commands.matchRoom.perm'),
      description: t('discordBot.commands.matchRoom.desc'),
    },
    {
      command: t('discordBot.commands.events.cmd'),
      permission: t('discordBot.commands.events.perm'),
      description: t('discordBot.commands.events.desc'),
    },
  ];

  return (
    <DocsShell {...shellProps} activeKey="discord-bot">
      <DocsSectionHeader
        badge={t('discordBot.badge')}
        title={t('discordBot.title')}
        subtitle={t('discordBot.subtitle')}
      />

      <DocsCallout
        tone="warning"
        title={t('discordBot.warningTitle')}
        body={t('discordBot.warningBody')}
      />

      <Stack gap="md">
        <Title order={2} className="brand-logo gts-docs-section-title">
          {t('discordBot.setupHeading')}
        </Title>
        <DocsStepList steps={steps} />
      </Stack>

      <Stack gap="md">
        <Title order={2} className="brand-logo gts-docs-section-title">
          {t('discordBot.commandsHeading')}
        </Title>
        <DocsCommandTable
          headers={{
            command: t('discordBot.tableHeaders.command'),
            permission: t('discordBot.tableHeaders.permission'),
            description: t('discordBot.tableHeaders.description'),
          }}
          commands={commands}
        />
      </Stack>

      <Paper p="lg" radius="md" className="gts-panel-card">
        <Stack gap="xs">
          <Title order={2} className="brand-logo gts-docs-section-title">
            {t('discordBot.syncHeading')}
          </Title>
          <Text size="sm" className="gts-docs-body-text">
            {t('discordBot.syncBody')}
          </Text>
        </Stack>
      </Paper>

      <DocsPrevNextNav
        prev={{
          href: `${base}/club-setup`,
          eyebrow: t('shell.prevLabel'),
          label: t('nav.clubSetup.label'),
        }}
        next={{
          href: `${base}/features`,
          eyebrow: t('shell.nextLabel'),
          label: t('nav.features.label'),
        }}
      />
    </DocsShell>
  );
}
