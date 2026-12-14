'use client';

import { useTranslations, useLocale } from 'next-intl';
import {
  AnimatedBackground,
  LandingNavbar,
  SimpleHeader,
  OrganizersShowcaseView,
  FaqAccordionSection,
  Footer,
} from '@gts/ui';

export default function OrganizersPage() {
  const t = useTranslations('Common.OrganizersPage');
  const tFaq = useTranslations('FaqSection.organizers');
  const tFooter = useTranslations('Common.footer');
  const locale = useLocale();

  return (
    <main className="gts-landing-main">
      <LandingNavbar />
      <AnimatedBackground />
      <SimpleHeader href={`/${locale}`} />

      <OrganizersShowcaseView
        pricingHref={`/${locale}/pricing`}
        contactHref={`/${locale}#contact`}
        beforeFoundingSlot={
          <FaqAccordionSection
            badge={tFaq('badge')}
            title={tFaq('title')}
            subtitle={tFaq('subtitle')}
            includeJsonLd
            containerSize="xl"
            items={[
              {
                id: 'organizers-q1',
                question: tFaq('q1'),
                answer: tFaq('a1'),
                docsHref: `/${locale}/documentation/discord-bot`,
                docsLabel: tFaq('q1DocsLabel'),
              },
              {
                id: 'organizers-q2',
                question: tFaq('q2'),
                answer: tFaq('a2'),
                docsHref: `/${locale}/documentation/club-setup`,
                docsLabel: tFaq('q2DocsLabel'),
              },
              {
                id: 'organizers-q3',
                question: tFaq('q3'),
                answer: tFaq('a3'),
              },
              {
                id: 'organizers-q4',
                question: tFaq('q4'),
                answer: tFaq('a4'),
              },
            ]}
            footerLink={{
              label: tFaq('footerLinkLabel'),
              href: `/${locale}/documentation`,
            }}
          />
        }
        labels={{
          heroBadge: t('badge'),
          heroTitle: t('title'),
          heroSubtitle: t('description'),
          heroCtaPricing: t('heroCtaPricing'),
          heroCtaFounding: t('heroCtaFounding'),
          storefront: {
            badge: t('storefront.badge'),
            title: t('storefront.title'),
            description: t('storefront.description'),
            sub1Title: t('storefront.sub1Title'),
            sub1Description: t('storefront.sub1Description'),
            sub2Title: t('storefront.sub2Title'),
            sub2Description: t('storefront.sub2Description'),
            sub3Title: t('storefront.sub3Title'),
            sub3Description: t('storefront.sub3Description'),
          },
          tables: {
            badge: t('tables.badge'),
            title: t('tables.title'),
            description: t('tables.description'),
            sub1Title: t('tables.sub1Title'),
            sub1Description: t('tables.sub1Description'),
            sub2Title: t('tables.sub2Title'),
            sub2Description: t('tables.sub2Description'),
            sub3Title: t('tables.sub3Title'),
            sub3Description: t('tables.sub3Description'),
          },
          tournaments: {
            badge: t('tournaments.badge'),
            title: t('tournaments.title'),
            description: t('tournaments.description'),
            sub1Title: t('tournaments.sub1Title'),
            sub1Description: t('tournaments.sub1Description'),
            sub2Title: t('tournaments.sub2Title'),
            sub2Description: t('tournaments.sub2Description'),
            sub3Title: t('tournaments.sub3Title'),
            sub3Description: t('tournaments.sub3Description'),
          },
          staff: {
            badge: t('staff.badge'),
            title: t('staff.title'),
            description: t('staff.description'),
            sub1Title: t('staff.sub1Title'),
            sub1Description: t('staff.sub1Description'),
            sub2Title: t('staff.sub2Title'),
            sub2Description: t('staff.sub2Description'),
            sub3Title: t('staff.sub3Title'),
            sub3Description: t('staff.sub3Description'),
          },
          discord: {
            badge: t('discord.badge'),
            title: t('discord.title'),
            description: t('discord.description'),
            sub1Title: t('discord.sub1Title'),
            sub1Description: t('discord.sub1Description'),
            sub2Title: t('discord.sub2Title'),
            sub2Description: t('discord.sub2Description'),
            sub3Title: t('discord.sub3Title'),
            sub3Description: t('discord.sub3Description'),
          },
          foundingBadge: t('founding.badge'),
          foundingTitle: t('founding.title'),
          foundingDescription: t('founding.description'),
          foundingBullet1: t('founding.bullet1'),
          foundingBullet2: t('founding.bullet2'),
          foundingBullet3: t('founding.bullet3'),
          foundingCtaPricing: t('founding.ctaPricing'),
          foundingCtaContact: t('founding.ctaContact'),
        }}
      />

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
