'use client';

import React from 'react';
import {
  Badge,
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
  IconAward,
  IconBrandDiscord,
  IconCards,
  IconDeviceGamepad2,
  IconListCheck,
  IconMap2,
  IconPlayerPlay,
  IconSparkles,
  IconSwords,
} from '@tabler/icons-react';

export interface PlayerHighlightCardCopy {
  badge: string;
  title: string;
  description: string;
}

export interface PlayerCompanionCardCopy {
  badge: string;
  title: string;
  description: string;
  cta: string;
}

export interface PlayerHighlightsGridLabels {
  sectionBadge: string;
  sectionTitle: string;
  sectionSubtitle: string;
  companion40k?: PlayerCompanionCardCopy;
  companionTcg?: PlayerCompanionCardCopy;
  deckbuilderAndRoster: PlayerHighlightCardCopy;
  discordSync: PlayerHighlightCardCopy;
  eloAndLeagues: PlayerHighlightCardCopy;
  narrativeCampaigns: PlayerHighlightCardCopy;
}

export interface PlayerFreePromiseBannerLabels {
  badge: string;
  freeForeverTag: string;
  title: string;
  description: string;
  cta?: string;
}

export interface PlayerHighlightsGridProps {
  demo40kHref?: string;
  demoMtgHref?: string;
  hideHeader?: boolean;
  labels: PlayerHighlightsGridLabels;
}

export interface PlayerFreePromiseBannerProps {
  ctaHref?: string;
  labels: PlayerFreePromiseBannerLabels;
}

export function PlayerHighlightsGrid({
  demo40kHref,
  demoMtgHref,
  hideHeader = false,
  labels,
}: PlayerHighlightsGridProps) {
  const highlights = [
    {
      key: 'deckbuilderAndRoster',
      icon: <IconListCheck size={20} />,
      copy: labels.deckbuilderAndRoster,
    },
    {
      key: 'discordSync',
      icon: <IconBrandDiscord size={20} />,
      copy: labels.discordSync,
    },
    {
      key: 'eloAndLeagues',
      icon: <IconAward size={20} />,
      copy: labels.eloAndLeagues,
    },
    {
      key: 'narrativeCampaigns',
      icon: <IconMap2 size={20} />,
      copy: labels.narrativeCampaigns,
    },
  ];

  return (
    <Container size="xl" w="100%" pb={{ base: 24, md: 36 }} className="gts-landing-content-z">
      <Stack gap="xl">
        {!hideHeader && (
          <Stack align="center" ta="center" gap={6}>
            <Badge variant="outline" size="md" color="cyan" className="brand-logo">
              {labels.sectionBadge}
            </Badge>
            <Title order={2} className="brand-logo gts-army-title">
              {labels.sectionTitle}
            </Title>
            <Text size="sm" maw={700} className="gts-text-secondary">
              {labels.sectionSubtitle}
            </Text>
          </Stack>
        )}

        {/* Prominent Live Game Companions Row with Interactive Demo Buttons */}
        {(labels.companion40k || labels.companionTcg) && (
          <Grid gap="lg" align="stretch">
            {labels.companion40k && (
              <Grid.Col span={{ base: 12, md: 6 }}>
                <Paper p={{ base: 'lg', sm: 'xl' }} radius="md" className="gts-split-card-b2b">
                  <Stack gap="sm">
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                      <Group gap="xs">
                        <ThemeIcon size="md" radius="md" variant="light" color="brandBlue">
                          <IconSwords size={18} />
                        </ThemeIcon>
                        <Badge color="brandBlue.5" variant="outline" className="brand-logo">
                          {labels.companion40k.badge}
                        </Badge>
                      </Group>
                    </Group>

                    <Title order={3} className="brand-logo gts-text-heading">
                      {labels.companion40k.title}
                    </Title>

                    <Text size="sm" className="gts-text-secondary">
                      {labels.companion40k.description}
                    </Text>
                  </Stack>

                  {demo40kHref && (
                    <Group mt="md">
                      <Button
                        component="a"
                        href={demo40kHref}
                        size="md"
                        radius="md"
                        leftSection={<IconPlayerPlay size={16} />}
                        rightSection={<IconArrowRight size={16} />}
                        className="brand-logo gts-b2b-cta-btn"
                      >
                        {labels.companion40k.cta}
                      </Button>
                    </Group>
                  )}
                </Paper>
              </Grid.Col>
            )}

            {labels.companionTcg && (
              <Grid.Col span={{ base: 12, md: 6 }}>
                <Paper p={{ base: 'lg', sm: 'xl' }} radius="md" className="gts-split-card-b2c">
                  <Stack gap="sm">
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                      <Group gap="xs">
                        <ThemeIcon size="md" radius="md" variant="light" color="cyan">
                          <IconCards size={18} />
                        </ThemeIcon>
                        <Badge color="cyan" variant="outline" className="brand-logo">
                          {labels.companionTcg.badge}
                        </Badge>
                      </Group>
                    </Group>

                    <Title order={3} className="brand-logo gts-text-heading">
                      {labels.companionTcg.title}
                    </Title>

                    <Text size="sm" className="gts-text-secondary">
                      {labels.companionTcg.description}
                    </Text>
                  </Stack>

                  {demoMtgHref && (
                    <Group mt="md">
                      <Button
                        component="a"
                        href={demoMtgHref}
                        size="md"
                        radius="md"
                        leftSection={<IconDeviceGamepad2 size={16} />}
                        rightSection={<IconArrowRight size={16} />}
                        className="brand-logo gts-b2c-cta-btn"
                      >
                        {labels.companionTcg.cta}
                      </Button>
                    </Group>
                  )}
                </Paper>
              </Grid.Col>
            )}
          </Grid>
        )}

        {/* 4 Core Player Tools & Community Cards */}
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="lg">
          {highlights.map((item) => (
            <Paper key={item.key} p="lg" radius="md" className="gts-pillar-card">
              <Stack gap="sm">
                <Group justify="space-between" align="center" wrap="nowrap">
                  <Badge variant="outline" size="xs" color="cyan" className="brand-logo">
                    {item.copy.badge}
                  </Badge>
                  <ThemeIcon size="md" radius="md" variant="light" color="cyan">
                    {item.icon}
                  </ThemeIcon>
                </Group>

                <Title order={4} className="brand-logo gts-text-heading">
                  {item.copy.title}
                </Title>

                <Text size="xs" className="gts-text-secondary">
                  {item.copy.description}
                </Text>
              </Stack>
            </Paper>
          ))}
        </SimpleGrid>
      </Stack>
    </Container>
  );
}

export function PlayerFreePromiseBanner({
  ctaHref,
  labels,
}: PlayerFreePromiseBannerProps) {
  return (
    <Container size="xl" w="100%" pb={{ base: 24, md: 36 }} className="gts-landing-content-z">
      <Paper p={{ base: 'lg', md: 'xl' }} radius="md" w="100%" className="gts-player-promise-banner">
        <Group justify="space-between" align="center" wrap="wrap" gap="lg">
          <Stack gap={6}>
            <Group gap="xs" wrap="wrap">
              <Badge
                variant="outline"
                size="sm"
                leftSection={<IconSparkles size={12} />}
                className="brand-logo gts-game-badge"
              >
                {labels.badge}
              </Badge>
              <Badge variant="outline" size="sm" className="brand-logo gts-game-meta-tag">
                {labels.freeForeverTag}
              </Badge>
            </Group>
            <Title order={3} className="brand-logo gts-army-title">
              {labels.title}
            </Title>
            <Text size="sm" className="gts-text-secondary">
              {labels.description}
            </Text>
          </Stack>

          {ctaHref && labels.cta && (
            <Button
              component="a"
              href={ctaHref}
              size="lg"
              radius="md"
              rightSection={<IconArrowRight size={18} />}
              className="brand-logo gts-b2c-cta-btn"
            >
              {labels.cta}
            </Button>
          )}
        </Group>
      </Paper>
    </Container>
  );
}
