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
  IconCalendarStats,
  IconCheck,
  IconClockHour4,
  IconGavel,
  IconLayoutColumns,
  IconLock,
  IconPalette,
  IconRulerMeasure,
  IconShieldCheck,
  IconSparkles,
  IconTrophy,
  IconUsersGroup,
} from '@tabler/icons-react';
import { Section } from '../shared/Section';
import { SubSection } from '../shared/SubSection';
import { CommandHubGraphic } from '../animations/CommandHubGraphic';
import { FallingD6Graphic } from '../animations/FallingD6Graphic';
import { FanningCardsGraphic } from '../animations/FanningCardsGraphic';
import { CitadelGraphic } from '../animations/pricedetail/CitadelGraphic';
import { OutpostGraphic } from '../animations/pricedetail/OutpostGraphic';

export interface OrganizersSectionCopy {
  badge: string;
  title: string;
  description: string;
  sub1Title: string;
  sub1Description: string;
  sub2Title: string;
  sub2Description: string;
  sub3Title: string;
  sub3Description: string;
}

export interface OrganizersShowcaseLabels {
  // Hero
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaPricing: string;
  heroCtaFounding: string;

  // 5 Concrete B2B Product Sections
  storefront: OrganizersSectionCopy;
  tables: OrganizersSectionCopy;
  tournaments: OrganizersSectionCopy;
  staff: OrganizersSectionCopy;
  discord: OrganizersSectionCopy;

  // Multi-Store & Founding-Store CTA
  foundingBadge: string;
  foundingTitle: string;
  foundingDescription: string;
  foundingBullet1: string;
  foundingBullet2: string;
  foundingBullet3: string;
  foundingCtaPricing: string;
  foundingCtaContact: string;
}

export interface OrganizersShowcaseViewProps {
  pricingHref: string;
  contactHref: string;
  labels: OrganizersShowcaseLabels;
  beforeFoundingSlot?: React.ReactNode;
}

export function OrganizersShowcaseView({
  pricingHref,
  contactHref,
  labels,
  beforeFoundingSlot,
}: OrganizersShowcaseViewProps) {
  const foundingBullets = [
    labels.foundingBullet1,
    labels.foundingBullet2,
    labels.foundingBullet3,
  ];

  return (
    <Box className="gts-landing-content-z">
      {/* 1. B2B Hero Section */}
      <Section
        badge={labels.heroBadge}
        title={labels.heroTitle}
        description={labels.heroSubtitle}
      >
        <Box className="gts-hero-cta-wrap">
          <Group justify="center" gap="md" wrap="wrap">
            <Button
              component="a"
              href={pricingHref}
              size="lg"
              radius="md"
              leftSection={<IconBuildingStore size={19} />}
              rightSection={<IconArrowRight size={18} />}
              className="brand-logo gts-b2b-cta-btn"
            >
              {labels.heroCtaPricing}
            </Button>

            <Button
              component="a"
              href={contactHref}
              size="lg"
              radius="md"
              leftSection={<IconSparkles size={19} />}
              rightSection={<IconArrowRight size={18} />}
              className="brand-logo gts-b2c-cta-btn"
            >
              {labels.heroCtaFounding}
            </Button>
          </Group>
        </Box>
      </Section>

      {/* 2. Section 1 — Bidirectional Discord Integration (Top Feature!) */}
      <Section
        id="discord"
        badge={labels.discord.badge}
        title={labels.discord.title}
        description={labels.discord.description}
        graphicSlot={(progress) => (
          <OutpostGraphic progress={progress} primaryColor="#1864ff" accentColor="#29d4ff" />
        )}
      >
        <SubSection
          icon={<IconBrandDiscord size={20} />}
          title={labels.discord.sub1Title}
          description={labels.discord.sub1Description}
        />
        <SubSection
          icon={<IconCalendarEvent size={20} />}
          title={labels.discord.sub2Title}
          description={labels.discord.sub2Description}
        />
        <SubSection
          icon={<IconShieldCheck size={20} />}
          title={labels.discord.sub3Title}
          description={labels.discord.sub3Description}
        />
      </Section>

      {/* 3. Section 2 — Live Split-View Storefront Builder (/club/public-page) */}
      <Section
        id="storefront"
        reverse
        badge={labels.storefront.badge}
        title={labels.storefront.title}
        description={labels.storefront.description}
        graphicSlot={(progress) => <CommandHubGraphic progress={progress} />}
      >
        <SubSection
          icon={<IconLayoutColumns size={20} />}
          title={labels.storefront.sub1Title}
          description={labels.storefront.sub1Description}
        />
        <SubSection
          icon={<IconPalette size={20} />}
          title={labels.storefront.sub2Title}
          description={labels.storefront.sub2Description}
        />
        <SubSection
          icon={<IconLock size={20} />}
          title={labels.storefront.sub3Title}
          description={labels.storefront.sub3Description}
        />
      </Section>

      {/* 4. Section 3 — Table Calendar with Dimensions & Blockers (/club) */}
      <Section
        id="tables"
        badge={labels.tables.badge}
        title={labels.tables.title}
        description={labels.tables.description}
        graphicSlot={(progress) => <FallingD6Graphic progress={progress} />}
      >
        <SubSection
          icon={<IconRulerMeasure size={20} />}
          title={labels.tables.sub1Title}
          description={labels.tables.sub1Description}
        />
        <SubSection
          icon={<IconCalendarEvent size={20} />}
          title={labels.tables.sub2Title}
          description={labels.tables.sub2Description}
        />
        <SubSection
          icon={<IconShieldCheck size={20} />}
          title={labels.tables.sub3Title}
          description={labels.tables.sub3Description}
        />
      </Section>

      {/* 5. Section 4 — Sync & Async Tournament Engine + Judge Desk (/club/tournaments) */}
      <Section
        id="tournaments"
        reverse
        badge={labels.tournaments.badge}
        title={labels.tournaments.title}
        description={labels.tournaments.description}
        graphicSlot={(progress) => <FanningCardsGraphic progress={progress} />}
      >
        <SubSection
          icon={<IconTrophy size={20} />}
          title={labels.tournaments.sub1Title}
          description={labels.tournaments.sub1Description}
        />
        <SubSection
          icon={<IconClockHour4 size={20} />}
          title={labels.tournaments.sub2Title}
          description={labels.tournaments.sub2Description}
        />
        <SubSection
          icon={<IconGavel size={20} />}
          title={labels.tournaments.sub3Title}
          description={labels.tournaments.sub3Description}
        />
      </Section>

      {/* 6. Section 5 — Staff & Shift Planner (/club/employees) */}
      <Section
        id="staff"
        badge={labels.staff.badge}
        title={labels.staff.title}
        description={labels.staff.description}
        graphicSlot={(progress) => (
          <CitadelGraphic progress={progress} primaryColor="#7c3aed" accentColor="#c084fc" />
        )}
      >
        <SubSection
          icon={<IconUsersGroup size={20} />}
          title={labels.staff.sub1Title}
          description={labels.staff.sub1Description}
        />
        <SubSection
          icon={<IconCalendarStats size={20} />}
          title={labels.staff.sub2Title}
          description={labels.staff.sub2Description}
        />
        <SubSection
          icon={<IconClockHour4 size={20} />}
          title={labels.staff.sub3Title}
          description={labels.staff.sub3Description}
        />
      </Section>

      {beforeFoundingSlot}

      {/* 7. Multi-Store (Fortress of Terra) & Global Founding Partner CTA Banner */}
      <Container size="xl" pb={{ base: 70, md: 110 }}>
        <Paper p={{ base: 'lg', md: 'xl' }} radius="md" className="gts-founding-banner">
          <Stack gap="md">
            <Group gap="xs" wrap="wrap">
              <Badge color="yellow.6" variant="outline" size="md" className="brand-logo">
                {labels.foundingBadge}
              </Badge>
            </Group>

            <Title order={2} className="brand-logo gts-section-title">
              {labels.foundingTitle}
            </Title>

            <Text size="sm" className="gts-text-secondary">
              {labels.foundingDescription}
            </Text>

            <Stack gap={6} mt={4}>
              {foundingBullets.map((b, idx) => (
                <Group key={idx} gap="sm" align="flex-start" wrap="nowrap">
                  <ThemeIcon size="sm" radius="xl" variant="light" color="yellow" mt={2}>
                    <IconCheck size={13} />
                  </ThemeIcon>
                  <Text size="sm" className="gts-text-body">
                    {b}
                  </Text>
                </Group>
              ))}
            </Stack>

            <Group gap="md" wrap="wrap" mt="xs">
              <Button
                component="a"
                href={contactHref}
                size="md"
                radius="md"
                rightSection={<IconArrowRight size={18} />}
                className="brand-logo gts-b2b-cta-btn"
              >
                {labels.foundingCtaContact}
              </Button>

              <Button
                component="a"
                href={pricingHref}
                size="md"
                radius="md"
                rightSection={<IconArrowRight size={16} />}
                className="brand-logo gts-b2c-cta-btn"
              >
                {labels.foundingCtaPricing}
              </Button>
            </Group>
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
}
