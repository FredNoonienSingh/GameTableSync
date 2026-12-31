'use client';

import { useTranslations, useLocale } from 'next-intl';
import { Container, Stack, Badge, Title, Text, Box } from '@mantine/core';
import {
  IconSwords,
  IconCards,
  IconDice2,
} from '@tabler/icons-react';
import {
  AnimatedBackground,
  LandingNavbar,
  TabbedShowcase,
  PlayerHighlightsGrid,
  PlayerFreePromiseBanner,
  FaqAccordionSection,
  Footer,
  getActivePlatformBaseUrl,
  type TabbedShowcaseItem,
} from '@gts/ui';

import { WargamingTab } from './tabs/WargamingTab';
import { TcgTab } from './tabs/TcgTab';
import { RpgTab } from './tabs/RpgTab';

export default function PlayersPage() {
  const t = useTranslations('PlayersPage');
  const tFaq = useTranslations('FaqSection.players');
  const tFooter = useTranslations('Common.footer');
  const locale = useLocale();
  const platformHref = `${getActivePlatformBaseUrl()}/${locale}`;

  const playerTabs: TabbedShowcaseItem[] = [
    {
      value: 'wargaming',
      label: t('tabs.wargaming'),
      icon: <IconSwords size={18} />,
      color: '#1864ff',
      content: () => <WargamingTab />,
    },
    {
      value: 'tcg',
      label: t('tabs.tcg'),
      icon: <IconCards size={18} />,
      color: '#29d4ff',
      content: () => <TcgTab />,
    },
    {
      value: 'rpg',
      label: t('tabs.rpg'),
      icon: <IconDice2 size={18} />,
      color: '#e5c158',
      content: () => <RpgTab />,
    },
  ];

  return (
    <main className="gts-landing-main">
      <LandingNavbar />
      <AnimatedBackground />

      {/* 1. Hero Header */}
      <Box
        component="section"
        pt={{ base: 110, md: 140 }}
        pb={{ base: 24, md: 36 }}
        className="gts-players-hero-section"
      >
        <Container size="xl">
          <Stack align="center" ta="center" gap="md">
            <Badge variant="outline" size="lg" className="brand-logo gts-game-meta-tag">
              {t('hero.badge')}
            </Badge>
            <Title order={1} className="brand-logo gts-section-intro-title">
              {t('hero.title')}
            </Title>
            <Text size="lg" maw={700} className="gts-players-hero-subtitle">
              {t('hero.subtitle')}
            </Text>
          </Stack>
        </Container>
      </Box>

      {/* 2. Live Game Companions (Warhammer 40K & Magic: The Gathering) & Core Player Tools */}
      <PlayerHighlightsGrid
        hideHeader
        demo40kHref={`/${locale}/demo-40k`}
        demoMtgHref={`/${locale}/demo-mtg`}
        labels={{
          sectionBadge: t('highlights.badge'),
          sectionTitle: t('highlights.title'),
          sectionSubtitle: t('highlights.subtitle'),
          companion40k: {
            badge: t('highlights.companion40k.badge'),
            title: t('highlights.companion40k.title'),
            description: t('highlights.companion40k.description'),
            cta: t('highlights.companion40k.cta'),
          },
          companionTcg: {
            badge: t('highlights.companionTcg.badge'),
            title: t('highlights.companionTcg.title'),
            description: t('highlights.companionTcg.description'),
            cta: t('highlights.companionTcg.cta'),
          },
          deckbuilderAndRoster: {
            badge: t('highlights.deckbuilderAndRoster.badge'),
            title: t('highlights.deckbuilderAndRoster.title'),
            description: t('highlights.deckbuilderAndRoster.description'),
          },
          discordSync: {
            badge: t('highlights.discordSync.badge'),
            title: t('highlights.discordSync.title'),
            description: t('highlights.discordSync.description'),
          },
          eloAndLeagues: {
            badge: t('highlights.eloAndLeagues.badge'),
            title: t('highlights.eloAndLeagues.title'),
            description: t('highlights.eloAndLeagues.description'),
          },
          narrativeCampaigns: {
            badge: t('highlights.narrativeCampaigns.badge'),
            title: t('highlights.narrativeCampaigns.title'),
            description: t('highlights.narrativeCampaigns.description'),
          },
        }}
      />

      {/* 3. Forever Free Player Promise Banner */}
      <PlayerFreePromiseBanner
        ctaHref={platformHref}
        labels={{
          badge: t('promise.badge'),
          freeForeverTag: t('promise.freeForeverTag'),
          title: t('promise.title'),
          description: t('promise.description'),
          cta: t('promise.cta'),
        }}
      />

      {/* 4. Harmonized Discipline Deep-Dive Tabs (Wargaming | TCG | RPG) */}
      <TabbedShowcase
        badge={t('switcher.badge')}
        title={t('switcher.title')}
        subtitle={t('switcher.subtitle')}
        tabs={playerTabs}
        containerSize="xl"
      />

      {/* 5. Contextual Player FAQ (bottom of page, above Footer) */}
      <FaqAccordionSection
        badge={tFaq('badge')}
        title={tFaq('title')}
        subtitle={tFaq('subtitle')}
        includeJsonLd
        containerSize="xl"
        items={[
          { id: 'players-q1', question: tFaq('q1'), answer: tFaq('a1') },
          {
            id: 'players-q2',
            question: tFaq('q2'),
            answer: tFaq('a2'),
            docsHref: `/${locale}/documentation/features`,
            docsLabel: tFaq('q2DocsLabel'),
          },
          { id: 'players-q3', question: tFaq('q3'), answer: tFaq('a3') },
          { id: 'players-q4', question: tFaq('q4'), answer: tFaq('a4') },
        ]}
        footerLink={{
          label: tFaq('footerLinkLabel'),
          href: `/${locale}/documentation`,
        }}
      />

      {/* 6. Footer */}
      <Footer
        imprintHref={`/${locale}/imprint`}
        privacyHref={`/${locale}/privacy`}
        termsHref={`/${locale}/terms`}
        labels={{
          rights: tFooter('copyright'),
          imprint: tFooter('imprint'),
          privacy: tFooter('privacy'),
          terms: tFooter('terms'),
        }}
      />
    </main>
  );
}
