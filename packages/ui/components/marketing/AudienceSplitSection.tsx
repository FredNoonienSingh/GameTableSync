'use client';

import React from 'react';
import {
  Badge,
  Box,
  Button,
  Container,
  Grid,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconArrowRight,
  IconBrandDiscord,
  IconBuildingStore,
  IconCalendarEvent,
  IconCards,
  IconCheck,
  IconDeviceGamepad2,
  IconPlayerPlay,
  IconSparkles,
  IconSwords,
  IconUsers,
} from '@tabler/icons-react';

export interface AudienceSplitSectionLabels {
  // Hero CTAs
  ctaOrganizers: string;
  ctaPlayers: string;
  ctaDemo: string;

  // Split Section Header
  splitBadge: string;
  splitTitle: string;
  splitSubtitle: string;

  // B2B Store / Club Card
  b2bBadge: string;
  b2bTitle: string;
  b2bSubtitle: string;
  b2bBullet1: string;
  b2bBullet2: string;
  b2bBullet3: string;
  b2bBullet4: string;
  b2bBenefitLabel: string;
  b2bBenefitText: string;
  b2bCta: string;

  // B2C Player Card (0,00 €)
  b2cBadge: string;
  b2cFreeTag: string;
  b2cTitle: string;
  b2cSubtitle: string;
  b2cBullet1: string;
  b2cBullet2: string;
  b2cBullet3: string;
  b2cBullet4: string;
  b2cBenefitLabel: string;
  b2cBenefitText: string;
  b2cCta: string;

  // 3-Pillar Feature Preview
  pillarsBadge: string;
  pillarsTitle: string;
  pillarsSubtitle: string;
  pillar1Badge: string;
  pillar1Title: string;
  pillar1Description: string;
  pillar2Badge: string;
  pillar2Title: string;
  pillar2Description: string;
  pillar3Badge: string;
  pillar3Title: string;
  pillar3Description: string;
  pillar3Demo40kCta?: string;
  pillar3DemoTcgCta?: string;
}

export interface AudienceSplitSectionProps {
  organizersHref: string;
  playersHref: string;
  demoHref: string;
  demoMtgHref?: string;
  labels: AudienceSplitSectionLabels;
}

export function HeroDualCtas({
  organizersHref,
  playersHref,
  labels,
}: Pick<
  AudienceSplitSectionProps,
  'organizersHref' | 'playersHref' | 'labels'
> & { demoHref?: string }) {
  return (
    <Box className="gts-hero-cta-wrap">
      <Group justify="center" gap="md" wrap="wrap">
        <Button
          component="a"
          href={organizersHref}
          size="lg"
          radius="md"
          leftSection={<IconBuildingStore size={19} />}
          rightSection={<IconArrowRight size={18} />}
          className="brand-logo gts-b2b-cta-btn"
        >
          {labels.ctaOrganizers}
        </Button>

        <Button
          component="a"
          href={playersHref}
          size="lg"
          radius="md"
          leftSection={<IconUsers size={19} />}
          rightSection={<IconArrowRight size={18} />}
          className="brand-logo gts-b2c-cta-btn"
        >
          {labels.ctaPlayers}
        </Button>
      </Group>
    </Box>
  );
}

export function AudienceSplitSection({
  organizersHref,
  playersHref,
  demoHref,
  demoMtgHref,
  labels,
}: AudienceSplitSectionProps) {
  const b2bBullets = [
    labels.b2bBullet1,
    labels.b2bBullet2,
    labels.b2bBullet3,
    labels.b2bBullet4,
  ];
  const b2cBullets = [
    labels.b2cBullet1,
    labels.b2cBullet2,
    labels.b2cBullet3,
    labels.b2cBullet4,
  ];

  const pillars = [
    {
      key: 'worlds',
      icon: <IconSwords size={20} />,
      badge: labels.pillar1Badge,
      title: labels.pillar1Title,
      description: labels.pillar1Description,
      actions: null,
    },
    {
      key: 'discord',
      icon: <IconBrandDiscord size={20} />,
      badge: labels.pillar2Badge,
      title: labels.pillar2Title,
      description: labels.pillar2Description,
      actions: null,
    },
    {
      key: 'companions',
      icon: <IconCards size={20} />,
      badge: labels.pillar3Badge,
      title: labels.pillar3Title,
      description: labels.pillar3Description,
      actions:
        labels.pillar3Demo40kCta || labels.pillar3DemoTcgCta ? (
          <Group gap="xs" wrap="wrap" mt="xs">
            {labels.pillar3Demo40kCta && (
              <Button
                component="a"
                href={demoHref}
                size="xs"
                variant="light"
                color="brandBlue"
                leftSection={<IconPlayerPlay size={13} />}
              >
                {labels.pillar3Demo40kCta}
              </Button>
            )}
            {labels.pillar3DemoTcgCta && demoMtgHref && (
              <Button
                component="a"
                href={demoMtgHref}
                size="xs"
                variant="light"
                color="cyan"
                leftSection={<IconPlayerPlay size={13} />}
              >
                {labels.pillar3DemoTcgCta}
              </Button>
            )}
          </Group>
        ) : null,
    },
  ];

  return (
    <Container size="xl" py={{ base: 40, md: 70 }} className="gts-landing-content-z">
      <Stack gap="xl">
        {/* 1. Split Section Header */}
        <Stack align="center" ta="center" gap="sm">
          <Badge variant="outline" size="lg" color="brandBlue.5" className="brand-logo">
            {labels.splitBadge}
          </Badge>
          <Title order={2} className="brand-logo gts-section-intro-title">
            {labels.splitTitle}
          </Title>
          <Text size="md" maw={720} className="gts-text-secondary">
            {labels.splitSubtitle}
          </Text>
        </Stack>

        {/* 2. Dual Audience Cards (Stores/Clubs vs. Players 0 €) */}
        <Grid gap="xl" align="stretch">
          {/* B2B Card: Stores, Clubs & TOs */}
          <Grid.Col span={{ base: 12, md: 6 }}>
            <Paper p={{ base: 'lg', sm: 'xl' }} radius="md" className="gts-split-card-b2b">
              <Stack gap="md">
                <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                  <Group gap="xs">
                    <ThemeIcon size="md" radius="md" variant="light" color="brandBlue">
                      <IconBuildingStore size={18} />
                    </ThemeIcon>
                    <Badge color="brandBlue.5" variant="outline" className="brand-logo">
                      {labels.b2bBadge}
                    </Badge>
                  </Group>
                </Group>

                <Title order={3} className="brand-logo gts-section-title">
                  {labels.b2bTitle}
                </Title>

                <Text size="sm" className="gts-text-secondary">
                  {labels.b2bSubtitle}
                </Text>

                <Stack gap="xs" mt="xs">
                  {b2bBullets.map((item, idx) => (
                    <Group key={idx} gap="sm" align="flex-start" wrap="nowrap">
                      <ThemeIcon size="sm" radius="xl" variant="light" color="brandBlue" mt={2}>
                        <IconCheck size={13} />
                      </ThemeIcon>
                      <Text size="sm" className="gts-text-body">
                        {item}
                      </Text>
                    </Group>
                  ))}
                </Stack>
              </Stack>

              <Stack gap="md" mt="xl">
                <Paper p="sm" className="gts-split-benefit-callout">
                  <Group gap="xs" align="flex-start" wrap="nowrap">
                    <IconCalendarEvent size={18} className="gts-section-icon" />
                    <Text size="xs" className="gts-text-body">
                      <Text span fw={700} className="gts-text-heading">
                        {labels.b2bBenefitLabel}:{' '}
                      </Text>
                      {labels.b2bBenefitText}
                    </Text>
                  </Group>
                </Paper>

                <Button
                  component="a"
                  href={organizersHref}
                  size="md"
                  radius="md"
                  fullWidth
                  rightSection={<IconArrowRight size={18} />}
                  className="brand-logo gts-b2b-cta-btn"
                >
                  {labels.b2bCta}
                </Button>
              </Stack>
            </Paper>
          </Grid.Col>

          {/* B2C Card: Players (Forever 0 €) */}
          <Grid.Col span={{ base: 12, md: 6 }}>
            <Paper p={{ base: 'lg', sm: 'xl' }} radius="md" className="gts-split-card-b2c">
              <Stack gap="md">
                <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                  <Group gap="xs">
                    <ThemeIcon size="md" radius="md" variant="light" color="cyan">
                      <IconDeviceGamepad2 size={18} />
                    </ThemeIcon>
                    <Badge color="cyan" variant="outline" className="brand-logo">
                      {labels.b2cBadge}
                    </Badge>
                  </Group>
                  <Badge color="cyan" variant="light" className="brand-logo">
                    {labels.b2cFreeTag}
                  </Badge>
                </Group>

                <Title order={3} className="brand-logo gts-section-title">
                  {labels.b2cTitle}
                </Title>

                <Text size="sm" className="gts-text-secondary">
                  {labels.b2cSubtitle}
                </Text>

                <Stack gap="xs" mt="xs">
                  {b2cBullets.map((item, idx) => (
                    <Group key={idx} gap="sm" align="flex-start" wrap="nowrap">
                      <ThemeIcon size="sm" radius="xl" variant="light" color="cyan" mt={2}>
                        <IconCheck size={13} />
                      </ThemeIcon>
                      <Text size="sm" className="gts-text-body">
                        {item}
                      </Text>
                    </Group>
                  ))}
                </Stack>
              </Stack>

              <Stack gap="md" mt="xl">
                <Paper p="sm" className="gts-split-benefit-callout">
                  <Group gap="xs" align="flex-start" wrap="nowrap">
                    <IconSparkles size={18} className="gts-section-icon" />
                    <Text size="xs" className="gts-text-body">
                      <Text span fw={700} className="gts-text-heading">
                        {labels.b2cBenefitLabel}:{' '}
                      </Text>
                      {labels.b2cBenefitText}
                    </Text>
                  </Group>
                </Paper>

                <Button
                  component="a"
                  href={playersHref}
                  size="md"
                  radius="md"
                  fullWidth
                  rightSection={<IconArrowRight size={18} />}
                  className="brand-logo gts-b2c-cta-btn"
                >
                  {labels.b2cCta}
                </Button>
              </Stack>
            </Paper>
          </Grid.Col>
        </Grid>

        {/* 3. 4-Pillar Feature Preview */}
        <Stack gap="md" mt="lg">
          <Stack align="center" ta="center" gap={6}>
            <Badge variant="outline" size="md" color="cyan" className="brand-logo">
              {labels.pillarsBadge}
            </Badge>
            <Title order={3} className="brand-logo gts-army-title">
              {labels.pillarsTitle}
            </Title>
            <Text size="sm" maw={680} className="gts-text-secondary">
              {labels.pillarsSubtitle}
            </Text>
          </Stack>

          <SimpleGrid cols={{ base: 1, md: 3 }} spacing="lg">
            {pillars.map((pillar) => (
              <Paper key={pillar.key} p="lg" radius="md" className="gts-pillar-card">
                <Stack gap="sm">
                  <Group justify="space-between" align="center" wrap="nowrap">
                    <Badge variant="outline" size="xs" color="brandBlue.5" className="brand-logo">
                      {pillar.badge}
                    </Badge>
                    <ThemeIcon size="md" radius="md" variant="light" color="brandBlue">
                      {pillar.icon}
                    </ThemeIcon>
                  </Group>

                  <Title order={4} className="brand-logo gts-text-heading">
                    {pillar.title}
                  </Title>

                  <Text size="xs" className="gts-text-secondary">
                    {pillar.description}
                  </Text>
                </Stack>

                {pillar.actions}
              </Paper>
            ))}
          </SimpleGrid>
        </Stack>
      </Stack>
    </Container>
  );
}
