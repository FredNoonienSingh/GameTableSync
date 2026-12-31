'use client';

import { useTranslations, useLocale } from 'next-intl';
import {
  IconCalendarEvent,
  IconBrandDiscord,
  IconTrophy,
  IconSwords,
  IconMap2,
  IconListCheck,
  IconUserScan,
  IconCompass,
  IconCards,
  IconDeviceMobile,
  IconAward,
  IconFeather,
} from '@tabler/icons-react';
import {
  AnimatedBackground,
  Section,
  SubSection,
  BrandHeader,
  LaunchCountdown,
  HeroDualCtas,
  AudienceSplitSection,
  MobileAppsTeaserBanner,
  ContactForm,
  Footer,
  LandingNavbar,
  CommandHubGraphic,
  FallingD6Graphic,
  RotatingD20Graphic,
  FanningCardsGraphic,
} from '@gts/ui';

export default function HomePage() {
  const t = useTranslations('HomePage');
  const tCommon = useTranslations('Common');
  const locale = useLocale();

  const splitLabels = {
    ctaOrganizers: t('intro.ctaOrganizers'),
    ctaPlayers: t('intro.ctaPlayers'),
    ctaDemo: t('intro.ctaDemo'),
    splitBadge: t('split.badge'),
    splitTitle: t('split.title'),
    splitSubtitle: t('split.subtitle'),
    b2bBadge: t('split.b2b.badge'),
    b2bTitle: t('split.b2b.title'),
    b2bSubtitle: t('split.b2b.subtitle'),
    b2bBullet1: t('split.b2b.bullet1'),
    b2bBullet2: t('split.b2b.bullet2'),
    b2bBullet3: t('split.b2b.bullet3'),
    b2bBullet4: t('split.b2b.bullet4'),
    b2bBenefitLabel: t('split.b2b.benefitLabel'),
    b2bBenefitText: t('split.b2b.benefitText'),
    b2bCta: t('split.b2b.cta'),
    b2cBadge: t('split.b2c.badge'),
    b2cFreeTag: t('split.b2c.freeTag'),
    b2cTitle: t('split.b2c.title'),
    b2cSubtitle: t('split.b2c.subtitle'),
    b2cBullet1: t('split.b2c.bullet1'),
    b2cBullet2: t('split.b2c.bullet2'),
    b2cBullet3: t('split.b2c.bullet3'),
    b2cBullet4: t('split.b2c.bullet4'),
    b2cBenefitLabel: t('split.b2c.benefitLabel'),
    b2cBenefitText: t('split.b2c.benefitText'),
    b2cCta: t('split.b2c.cta'),
    pillarsBadge: t('pillars.badge'),
    pillarsTitle: t('pillars.title'),
    pillarsSubtitle: t('pillars.subtitle'),
    pillar1Badge: t('pillars.p1.badge'),
    pillar1Title: t('pillars.p1.title'),
    pillar1Description: t('pillars.p1.description'),
    pillar2Badge: t('pillars.p2.badge'),
    pillar2Title: t('pillars.p2.title'),
    pillar2Description: t('pillars.p2.description'),
    pillar3Badge: t('pillars.p3.badge'),
    pillar3Title: t('pillars.p3.title'),
    pillar3Description: t('pillars.p3.description'),
    pillar3Demo40kCta: t('pillars.p3.demo40kCta'),
    pillar3DemoTcgCta: t('pillars.p3.demoTcgCta'),
  };

  return (
    <main className="gts-landing-main">
      <LandingNavbar />
      <AnimatedBackground />

      {/* 1. Hero Section with Shimmering Logo, 01.01.2027 Countdown & Dual B2B/B2C CTAs */}
      <Section
        badge={t('intro.badge')}
        title={t('intro.title')}
        description={t('intro.subtitle')}
        headerSlot={<BrandHeader />}
      >
        <LaunchCountdown
          labels={{
            label: t('intro.countdown.label'),
            days: t('intro.countdown.days'),
            hours: t('intro.countdown.hours'),
            minutes: t('intro.countdown.minutes'),
            seconds: t('intro.countdown.seconds'),
            launchedBadge: t('intro.countdown.launchedBadge'),
            launchedTitle: t('intro.countdown.launchedTitle'),
          }}
        />
        <HeroDualCtas
          organizersHref={`/${locale}/organizers`}
          playersHref={`/${locale}/players`}
          demoHref={`/${locale}/demo-40k`}
          labels={splitLabels}
        />
      </Section>

      {/* 2. Dual-Audience Split Section (Stores & Clubs vs. Players 0 €) + 4-Pillar Feature Preview */}
      <AudienceSplitSection
        organizersHref={`/${locale}/organizers`}
        playersHref={`/${locale}/players`}
        demoHref={`/${locale}/demo-40k`}
        demoMtgHref={`/${locale}/demo-mtg`}
        labels={splitLabels}
      />

      {/* 3. Core Platform Modules */}
      <Section
        id="general"
        badge={t('general.badge')}
        title={t('general.title')}
        description={t('general.description')}
        graphicSlot={(progress) => <CommandHubGraphic progress={progress} />}
      >
        <SubSection
          icon={<IconCalendarEvent size={20} />}
          title={t('general.subScheduling.title')}
          description={t('general.subScheduling.description')}
        />
        <SubSection
          icon={<IconBrandDiscord size={20} />}
          title={t('general.subDiscord.title')}
          description={t('general.subDiscord.description')}
        />
        <SubSection
          icon={<IconTrophy size={20} />}
          title={t('general.subMatchmaking.title')}
          description={t('general.subMatchmaking.description')}
        />
      </Section>

      <Section
        id="tabletop"
        reverse
        badge={t('tabletop.badge')}
        title={t('tabletop.title')}
        description={t('tabletop.description')}
        graphicSlot={(progress) => <FallingD6Graphic progress={progress} />}
      >
        <SubSection
          icon={<IconSwords size={20} />}
          title={t('tabletop.subSystems.title')}
          description={t('tabletop.subSystems.description')}
        />
        <SubSection
          icon={<IconMap2 size={20} />}
          title={t('tabletop.subCampaign.title')}
          description={t('tabletop.subCampaign.description')}
        />
        <SubSection
          icon={<IconListCheck size={20} />}
          title={t('tabletop.subListViewer.title')}
          description={t('tabletop.subListViewer.description')}
        />
      </Section>

      <Section
        id="rpg"
        badge={t('rpg.badge')}
        title={t('rpg.title')}
        description={t('rpg.description')}
        graphicSlot={(progress) => <RotatingD20Graphic progress={progress} />}
      >
        <SubSection
          icon={<IconUserScan size={20} />}
          title={t('rpg.subSheets.title')}
          description={t('rpg.subSheets.description')}
        />
        <SubSection
          icon={<IconCompass size={20} />}
          title={t('rpg.subWorldMap.title')}
          description={t('rpg.subWorldMap.description')}
        />
        <SubSection
          icon={<IconFeather size={20} />}
          title={t('rpg.subSession.title')}
          description={t('rpg.subSession.description')}
        />
      </Section>

      <Section
        id="tcg"
        reverse
        badge={t('tcg.badge')}
        title={t('tcg.title')}
        description={t('tcg.description')}
        graphicSlot={(progress) => <FanningCardsGraphic progress={progress} />}
      >
        <SubSection
          icon={<IconCards size={20} />}
          title={t('tcg.subDeckViewer.title')}
          description={t('tcg.subDeckViewer.description')}
        />
        <SubSection
          icon={<IconDeviceMobile size={20} />}
          title={t('tcg.subIngame.title')}
          description={t('tcg.subIngame.description')}
        />
        <SubSection
          icon={<IconAward size={20} />}
          title={t('tcg.subDraft.title')}
          description={t('tcg.subDraft.description')}
        />
      </Section>

      {/* 4. Native iOS & Android Apps Coming Soon Teaser */}
      <MobileAppsTeaserBanner
        labels={{
          badge: t('mobileApps.badge'),
          comingSoonTag: t('mobileApps.comingSoonTag'),
          title: t('mobileApps.title'),
          description: t('mobileApps.description'),
          iosStoreLabel: t('mobileApps.iosStoreLabel'),
          iosPlatformLabel: t('mobileApps.iosPlatformLabel'),
          androidStoreLabel: t('mobileApps.androidStoreLabel'),
          androidPlatformLabel: t('mobileApps.androidPlatformLabel'),
        }}
      />

      {/* 5. Early Access / Founding Partner Qualification Form */}
      <ContactForm
        defaultLanguage={locale}
        labels={{
          badge: t('Contact.badge'),
          title: t('Contact.title'),
          subtitle: t('Contact.subtitle'),
          discordCta: t('Contact.discordCta'),
          roleLabel: t('Contact.roleLabel'),
          rolePlaceholder: t('Contact.rolePlaceholder'),
          roleStoreOwner: t('Contact.roleStoreOwner'),
          roleClubBoard: t('Contact.roleClubBoard'),
          roleTournamentOrg: t('Contact.roleTournamentOrg'),
          rolePlayer: t('Contact.rolePlayer'),
          organizationLabel: t('Contact.organizationLabel'),
          organizationPlaceholder: t('Contact.organizationPlaceholder'),
          cityCountryLabel: t('Contact.cityCountryLabel'),
          cityCountryPlaceholder: t('Contact.cityCountryPlaceholder'),
          languageLabel: t('Contact.languageLabel'),
          languageDe: t('Contact.languageDe'),
          languageEn: t('Contact.languageEn'),
          languageFr: t('Contact.languageFr'),
          languagePl: t('Contact.languagePl'),
          emailLabel: t('Contact.emailLabel'),
          emailPlaceholder: t('Contact.emailPlaceholder'),
          subjectLabel: t('Contact.subjectLabel'),
          subjectPlaceholder: t('Contact.subjectPlaceholder'),
          messageLabel: t('Contact.messageLabel'),
          messagePlaceholder: t('Contact.messagePlaceholder'),
          success: t('Contact.success'),
          error: t('Contact.error'),
          submit: t('Contact.submit'),
        }}
      />

      <Footer
        imprintHref={`/${locale}/imprint`}
        privacyHref={`/${locale}/privacy`}
        termsHref={`/${locale}/terms`}
        labels={{
          rights: tCommon('footer.copyright'),
          imprint: tCommon('footer.imprint'),
          privacy: tCommon('footer.privacy'),
          terms: tCommon('footer.terms'),
        }}
      />
    </main>
  );
}
