'use client';

import React from 'react';
import Link from 'next/link';
import {
  Badge,
  Box,
  Card,
  Group,
  List,
  Paper,
  SimpleGrid,
  Stack,
  Table,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconArrowRight,
  IconBulb,
  IconCheck,
  IconInfoCircle,
  IconTerminal2,
} from '@tabler/icons-react';
import type {
  DocsCalloutTone,
  DocsCommandItem,
  DocsFeatureCardItem,
  DocsNavItem,
  DocsPrevNextLink,
  DocsStepItem,
} from './types';

export interface DocsSectionHeaderProps {
  badge: string;
  title: string;
  subtitle: string;
}

export function DocsSectionHeader({ badge, title, subtitle }: DocsSectionHeaderProps) {
  return (
    <Stack gap="sm" className="gts-docs-header">
      <Badge variant="outline" size="md" w="fit-content" className="brand-logo gts-docs-eyebrow">
        {badge}
      </Badge>
      <Title order={1} className="brand-logo gts-docs-title">
        {title}
      </Title>
      <Text size="md" className="gts-docs-lead">
        {subtitle}
      </Text>
    </Stack>
  );
}

export interface DocsHubGridProps {
  items: DocsNavItem[];
  readMoreLabel: string;
}

export function DocsHubGrid({ items, readMoreLabel }: DocsHubGridProps) {
  return (
    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg" className="gts-full-width">
      {items.map((item) => (
        <Card
          key={item.key}
          component={Link}
          href={item.href}
          p="xl"
          radius="md"
          className="gts-panel-card gts-docs-hub-card"
        >
          <Stack gap="md" justify="space-between" h="100%">
            <Stack gap="sm">
              <Group justify="space-between" align="center" wrap="nowrap">
                <ThemeIcon size={42} radius="md" variant="default" className="gts-docs-hub-icon">
                  {item.icon}
                </ThemeIcon>
                {item.badge ? (
                  <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                    {item.badge}
                  </Badge>
                ) : null}
              </Group>
              <Title order={3} className="brand-logo gts-docs-card-title">
                {item.label}
              </Title>
              <Text size="sm" className="gts-docs-card-desc">
                {item.description}
              </Text>
            </Stack>

            <Group gap={6} className="gts-docs-hub-cta">
              <Text size="xs" fw={700} className="brand-logo">
                {readMoreLabel}
              </Text>
              <IconArrowRight size={14} />
            </Group>
          </Stack>
        </Card>
      ))}
    </SimpleGrid>
  );
}

export interface DocsStepListProps {
  steps: DocsStepItem[];
}

export function DocsStepList({ steps }: DocsStepListProps) {
  return (
    <Stack gap="md" className="gts-full-width">
      {steps.map((step) => (
        <Paper key={step.stepNumber} p="lg" radius="md" className="gts-panel-card gts-docs-step-card">
          <Group align="flex-start" wrap="nowrap" gap="md">
            <Box className="gts-docs-step-num brand-logo">{step.stepNumber}</Box>
            <Stack gap="xs" className="gts-grow">
              <Title order={3} className="brand-logo gts-docs-step-title">
                {step.title}
              </Title>
              <Text size="sm" className="gts-docs-body-text">
                {step.body}
              </Text>
              {step.code ? (
                <Box component="pre" className="gts-docs-code-block">
                  <code>{step.code}</code>
                </Box>
              ) : null}
              {step.tip ? (
                <Group gap="xs" align="flex-start" wrap="nowrap" className="gts-docs-inline-tip">
                  <IconBulb size={15} className="gts-docs-inline-tip-icon" />
                  <Text size="xs" className="gts-docs-inline-tip-text">
                    {step.tip}
                  </Text>
                </Group>
              ) : null}
            </Stack>
          </Group>
        </Paper>
      ))}
    </Stack>
  );
}

export interface DocsCalloutProps {
  tone?: DocsCalloutTone;
  title: string;
  body: string;
}

export function DocsCallout({ tone = 'info', title, body }: DocsCalloutProps) {
  const Icon =
    tone === 'warning' ? IconAlertTriangle : tone === 'tip' ? IconBulb : IconInfoCircle;

  return (
    <Paper p="md" radius="md" className="gts-docs-callout" data-tone={tone}>
      <Group align="flex-start" wrap="nowrap" gap="sm">
        <ThemeIcon size={30} radius="md" variant="default" className="gts-docs-callout-icon">
          <Icon size={16} />
        </ThemeIcon>
        <Stack gap={4} className="gts-grow">
          <Text size="sm" fw={700} className="brand-logo gts-text-heading">
            {title}
          </Text>
          <Text size="sm" className="gts-docs-body-text">
            {body}
          </Text>
        </Stack>
      </Group>
    </Paper>
  );
}

export interface DocsCommandTableProps {
  headers: {
    command: string;
    permission: string;
    description: string;
  };
  commands: DocsCommandItem[];
}

export function DocsCommandTable({ headers, commands }: DocsCommandTableProps) {
  return (
    <Paper radius="md" className="gts-panel-card gts-docs-table-wrap">
      <Table verticalSpacing="sm" horizontalSpacing="md" className="gts-docs-table">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>{headers.command}</Table.Th>
            <Table.Th>{headers.permission}</Table.Th>
            <Table.Th>{headers.description}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {commands.map((row) => (
            <Table.Tr key={row.command}>
              <Table.Td>
                <Group gap={6} wrap="nowrap">
                  <IconTerminal2 size={14} className="gts-docs-cmd-icon" />
                  <code className="gts-docs-cmd-code">{row.command}</code>
                </Group>
              </Table.Td>
              <Table.Td>
                <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                  {row.permission}
                </Badge>
              </Table.Td>
              <Table.Td>
                <Text size="sm" className="gts-docs-body-text">
                  {row.description}
                </Text>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Paper>
  );
}

export interface DocsFeatureGridProps {
  features: DocsFeatureCardItem[];
}

export function DocsFeatureGrid({ features }: DocsFeatureGridProps) {
  return (
    <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg" className="gts-full-width">
      {features.map((feat) => (
        <Paper
          key={feat.title}
          p="lg"
          radius="md"
          className="gts-panel-card gts-docs-feature-card"
          data-accent={feat.accent || 'primary'}
        >
          <Stack gap="sm" h="100%">
            <Badge variant="outline" size="xs" w="fit-content" className="gts-game-meta-tag">
              {feat.badge}
            </Badge>
            <Title order={3} className="brand-logo gts-docs-card-title">
              {feat.title}
            </Title>
            <Text size="sm" className="gts-docs-body-text">
              {feat.description}
            </Text>
            <List
              spacing="xs"
              size="sm"
              mt="xs"
              icon={
                <ThemeIcon size={20} radius="xl" variant="default" className="gts-docs-check-icon">
                  <IconCheck size={12} stroke={2.5} />
                </ThemeIcon>
              }
            >
              {feat.bullets.map((bullet, idx) => (
                <List.Item key={idx} className="gts-docs-bullet-item">
                  {bullet}
                </List.Item>
              ))}
            </List>
          </Stack>
        </Paper>
      ))}
    </SimpleGrid>
  );
}

export interface DocsPrevNextNavProps {
  prev?: DocsPrevNextLink;
  next?: DocsPrevNextLink;
}

export function DocsPrevNextNav({ prev, next }: DocsPrevNextNavProps) {
  if (!prev && !next) return null;

  return (
    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md" mt="xl" className="gts-full-width">
      {prev ? (
        <Card component={Link} href={prev.href} p="md" radius="md" className="gts-panel-card gts-docs-pager-card">
          <Group gap="sm" wrap="nowrap">
            <IconArrowLeft size={16} className="gts-docs-pager-arrow" />
            <Stack gap={2}>
              <Text size="xs" className="gts-text-muted">
                {prev.eyebrow}
              </Text>
              <Text size="sm" fw={700} className="brand-logo gts-text-heading">
                {prev.label}
              </Text>
            </Stack>
          </Group>
        </Card>
      ) : (
        <Box />
      )}

      {next ? (
        <Card
          component={Link}
          href={next.href}
          p="md"
          radius="md"
          className="gts-panel-card gts-docs-pager-card gts-docs-pager-next"
        >
          <Group gap="sm" justify="flex-end" wrap="nowrap">
            <Stack gap={2} align="flex-end">
              <Text size="xs" className="gts-text-muted">
                {next.eyebrow}
              </Text>
              <Text size="sm" fw={700} className="brand-logo gts-text-heading">
                {next.label}
              </Text>
            </Stack>
            <IconArrowRight size={16} className="gts-docs-pager-arrow" />
          </Group>
        </Card>
      ) : null}
    </SimpleGrid>
  );
}

export interface DocsInteractiveDemoBoxProps {
  badge: string;
  title: string;
  caption?: string;
  children: React.ReactNode;
}

export function DocsInteractiveDemoBox({
  badge,
  title,
  caption,
  children,
}: DocsInteractiveDemoBoxProps) {
  return (
    <Paper p={{ base: 'md', sm: 'lg' }} radius="md" className="gts-panel-card gts-docs-demo-box">
      <Stack gap="md">
        <Stack gap={4} className="gts-docs-demo-header">
          <Badge variant="outline" size="xs" w="fit-content" className="brand-logo gts-tier-badge">
            {badge}
          </Badge>
          <Title order={3} className="brand-logo gts-docs-card-title">
            {title}
          </Title>
          {caption && (
            <Text size="xs" className="gts-docs-body-text">
              {caption}
            </Text>
          )}
        </Stack>
        <Box className="gts-docs-demo-stage">{children}</Box>
      </Stack>
    </Paper>
  );
}
