'use client';

import { useEffect, useState, useMemo } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { animate, useMotionValue } from 'framer-motion';
import {
  Container,
  Title,
  Text,
  Badge,
  Stack,
  Grid,
  Paper,
  Button,
  Group,
  ThemeIcon,
  Box,
  Tabs,
  ActionIcon,
  Divider,
  SegmentedControl,
} from '@mantine/core';
import {
  IconSettingsAutomation,
  IconDatabaseImport,
  IconBuildingStore,
  IconPlus,
  IconMinus,
  IconSparkles,
} from '@tabler/icons-react';
import {
  AnimatedBackground,
  LandingNavbar,
  SimpleHeader,
  PriceDetail,
  FaqAccordionSection,
  usePlatformBaseUrl,
  isPreLaunch,
  Footer,
  OutpostGraphic,
  StrongholdGraphic,
  CitadelGraphic,
  FortressOfTerraGraphic,
} from '@gts/ui';

interface BackendTierDto {
  key: string;
  rank: number;
  name: string;
  display_label: string;
  is_commercial: boolean;
  allow_in_combined: boolean;
  purchase_mode: 'checkout' | 'contact_only';
  monthly_price_eur: number;
  yearly_monthly_price_eur: number;
  yearly_total_eur: number;
  included_stores?: number;
  additional_store_monthly_eur?: number | null;
}

interface BackendPricingResponse {
  default_tier: string;
  yearly_discount_percent: number;
  multi_store_rules?: {
    host_tier: string;
    included_stores: number;
    additional_store_monthly_eur: number;
    additional_store_yearly_monthly_eur: number;
  };
  services?: {
    setup_fee_eur?: number;
    migration_from_eur?: number;
  };
  tiers: Record<string, BackendTierDto>;
}

export default function PricingPage() {
  const t = useTranslations('PricingPage');
  const tFaq = useTranslations('FaqSection.pricing');
  const tFooter = useTranslations('Common.footer');
  const locale = useLocale();

  const tierProgress = useMotionValue(0);
  const [pricingCatalog, setPricingCatalog] = useState<BackendPricingResponse | null>(null);

  // Fortress of Terra Multi-Store Host Configurator state
  const [combinedCycle, setCombinedCycle] = useState<'monthly' | 'yearly'>('yearly');
  const [extraStoreCount, setExtraStoreCount] = useState<number>(0); // 0 = 3 included stores

  useEffect(() => {
    const controls = animate(tierProgress, [0, 1, 0], {
      duration: 10,
      repeat: Infinity,
      ease: 'easeInOut',
    });
    return () => controls.stop();
  }, [tierProgress]);

  useEffect(() => {
    fetch('/api/billing/pricing')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.tiers) {
          setPricingCatalog(data);
        }
      })
      .catch(() => {});
  }, []);

  const appBaseUrl = usePlatformBaseUrl();
  const purchasesDisabled = isPreLaunch();
  const availableFromJan1Label = t('availableFromJan1');

  const formatEur = (amount: number | undefined, fallback: string) => {
    if (amount === undefined || Number.isNaN(amount)) return fallback;
    const isInt = Number.isInteger(amount);
    if (locale === 'de') {
      return `${isInt ? amount : amount.toFixed(2).replace('.', ',')} €`;
    }
    return `€${isInt ? amount : amount.toFixed(2)}`;
  };

  const monthlyLabel = t.has('billingToggle.monthly') ? t('billingToggle.monthly') : 'Monthly';
  const yearlyLabel = t.has('billingToggle.yearly') ? t('billingToggle.yearly') : 'Yearly (-15%)';

  const t1 = pricingCatalog?.tiers?.tier_1;
  const t2 = pricingCatalog?.tiers?.tier_2;
  const t3 = pricingCatalog?.tiers?.tier_3;
  const t4 = pricingCatalog?.tiers?.tier_4;

  const includedStores =
    t4?.included_stores ?? pricingCatalog?.multi_store_rules?.included_stores ?? 3;
  const extraStoreMonthlyPrice =
    t4?.additional_store_monthly_eur ??
    pricingCatalog?.multi_store_rules?.additional_store_monthly_eur ??
    25;

  const hostBasePriceMonthly = useMemo(() => {
    if (combinedCycle === 'yearly') {
      return t4?.yearly_monthly_price_eur ?? 126.65;
    }
    return t4?.monthly_price_eur ?? 149;
  }, [combinedCycle, t4]);

  const multiStoreTotalMonthly = useMemo(() => {
    return Number((hostBasePriceMonthly + extraStoreCount * extraStoreMonthlyPrice).toFixed(2));
  }, [hostBasePriceMonthly, extraStoreCount, extraStoreMonthlyPrice]);

  const buildSingleCheckoutHref = (tierKey: string, purchaseMode?: string) => {
    if (purchaseMode === 'contact_only') {
      return `/${locale}#contact`;
    }
    if (tierKey === 'tier_4') {
      return `${appBaseUrl}/${locale}/license-checkout?mode=multi_host&tier=tier_4&extra_stores=${extraStoreCount}&cycle=yearly`;
    }
    return `${appBaseUrl}/${locale}/license-checkout?mode=single&tier=${tierKey}&cycle=yearly`;
  };

  const multiStoreCheckoutHref = useMemo(() => {
    return `${appBaseUrl}/${locale}/license-checkout?mode=multi_host&tier=tier_4&extra_stores=${extraStoreCount}&cycle=${combinedCycle}`;
  }, [appBaseUrl, locale, extraStoreCount, combinedCycle]);

  return (
    <main className="gts-landing-main">
      <LandingNavbar />
      <AnimatedBackground />
      <SimpleHeader href={`/${locale}`} />

      <Container
        size="xl"
        py={{ base: 40, md: 70 }}
        className="gts-landing-content-z"
      >
        {/* Header */}
        <Stack align="center" ta="center" gap="md" mb={{ base: 30, md: 45 }}>
          <Badge color="brandBlue.5" variant="outline" size="lg">
            {t('badge')}
          </Badge>
          <Title
            order={1}
            className="brand-logo gts-army-title"
          >
            {t('title')}
          </Title>
          <Text size="lg" c="gray.4" maw={680}>
            {t('subtitle')}
          </Text>

          {t.has('promoBanner') && (
            <Paper
              px="lg"
              py="xs"
              radius="xl"
              mt="xs"
              className="gts-pricing-promo-pill"
            >
              <Text
                size="sm"
                c="cyan.3"
                fw={600}
                className="brand-logo gts-pricing-promo-text"
              >
                {t('promoBanner')}
              </Text>
            </Paper>
          )}
        </Stack>

        {/* TABBED VIEW: ALL TIERS vs. FORTRESS OF TERRA MULTI-STORE CALCULATOR */}
        <Tabs defaultValue="single" variant="pills" radius="md" className="gts-pill-tabs">
          <Group justify="center" mb="xl">
            <Tabs.List className="gts-pricing-tablist">
              <Tabs.Tab value="single" leftSection={<IconBuildingStore size={16} />}>
                {t('multiStore.tabSingle')}
              </Tabs.Tab>
              <Tabs.Tab value="combined" leftSection={<IconSparkles size={16} />}>
                {t('multiStore.tabCombined')}
              </Tabs.Tab>
            </Tabs.List>
          </Group>

          {/* TAB 1: ALL 4 TIERS */}
          <Tabs.Panel value="single">
            <Grid gap="lg" align="stretch">
              {/* Tier 1: OUTPOST */}
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <PriceDetail
                  graphic={
                    <OutpostGraphic
                      progress={tierProgress}
                      primaryColor="#1864ff"
                      accentColor="#29d4ff"
                    />
                  }
                  badge={t('tier1.badge')}
                  title={t1?.name?.toUpperCase() || t('tier1.title')}
                  price={formatEur(t1?.monthly_price_eur, t('tier1.price'))}
                  period={t('tier1.period')}
                  yearlyPrice={formatEur(
                    t1?.yearly_monthly_price_eur,
                    t.has('tier1.yearlyPrice') ? t('tier1.yearlyPrice') : '12,75 €'
                  )}
                  yearlyPeriod={t.has('tier1.yearlyPeriod') ? t('tier1.yearlyPeriod') : undefined}
                  monthlyLabel={monthlyLabel}
                  yearlyLabel={yearlyLabel}
                  billingNote={t.has('tier1.billingNote') ? t('tier1.billingNote') : undefined}
                  promoNote={t.has('tier1.promo') ? t('tier1.promo') : undefined}
                  subNote={t.has('tier1.subNote') ? t('tier1.subNote') : undefined}
                  description={t('tier1.description')}
                  features={[t('tier1.f1'), t('tier1.f2'), t('tier1.f3'), t('tier1.f4')]}
                  borderColor="#29d4ff"
                  ctaLabel={t('tier1.cta')}
                  ctaHref={buildSingleCheckoutHref('tier_1', t1?.purchase_mode)}
                  ctaDisabled={purchasesDisabled}
                  ctaDisabledLabel={availableFromJan1Label}
                />
              </Grid.Col>

              {/* Tier 2: STRONGHOLD */}
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <PriceDetail
                  graphic={
                    <StrongholdGraphic
                      progress={tierProgress}
                      primaryColor="#1864ff"
                      accentColor="#29d4ff"
                    />
                  }
                  badge={t('tier2.badge')}
                  title={t2?.name?.toUpperCase() || t('tier2.title')}
                  price={formatEur(t2?.monthly_price_eur, t('tier2.price'))}
                  period={t('tier2.period')}
                  yearlyPrice={formatEur(
                    t2?.yearly_monthly_price_eur,
                    t.has('tier2.yearlyPrice') ? t('tier2.yearlyPrice') : '41,65 €'
                  )}
                  yearlyPeriod={t.has('tier2.yearlyPeriod') ? t('tier2.yearlyPeriod') : undefined}
                  monthlyLabel={monthlyLabel}
                  yearlyLabel={yearlyLabel}
                  billingNote={t.has('tier2.billingNote') ? t('tier2.billingNote') : undefined}
                  promoNote={t.has('tier2.promo') ? t('tier2.promo') : undefined}
                  subNote={t.has('tier2.subNote') ? t('tier2.subNote') : undefined}
                  description={t('tier2.description')}
                  features={[t('tier2.f1'), t('tier2.f2'), t('tier2.f3'), t('tier2.f4')]}
                  borderColor="#1864ff"
                  ctaLabel={t('tier2.cta')}
                  ctaHref={buildSingleCheckoutHref('tier_2', t2?.purchase_mode)}
                  ctaDisabled={purchasesDisabled}
                  ctaDisabledLabel={availableFromJan1Label}
                />
              </Grid.Col>

              {/* Tier 3: CITADEL */}
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <PriceDetail
                  graphic={
                    <CitadelGraphic
                      progress={tierProgress}
                      primaryColor="#7c3aed"
                      accentColor="#c084fc"
                    />
                  }
                  badge={t('tier3.badge')}
                  title={t3?.name?.toUpperCase() || t('tier3.title')}
                  price={formatEur(t3?.monthly_price_eur, t('tier3.price'))}
                  period={t('tier3.period')}
                  yearlyPrice={formatEur(
                    t3?.yearly_monthly_price_eur,
                    t.has('tier3.yearlyPrice') ? t('tier3.yearlyPrice') : '67,15 €'
                  )}
                  yearlyPeriod={t.has('tier3.yearlyPeriod') ? t('tier3.yearlyPeriod') : undefined}
                  monthlyLabel={monthlyLabel}
                  yearlyLabel={yearlyLabel}
                  billingNote={t.has('tier3.billingNote') ? t('tier3.billingNote') : undefined}
                  promoNote={t.has('tier3.promo') ? t('tier3.promo') : undefined}
                  subNote={t.has('tier3.subNote') ? t('tier3.subNote') : undefined}
                  description={t('tier3.description')}
                  features={[t('tier3.f1'), t('tier3.f2'), t('tier3.f3'), t('tier3.f4')]}
                  borderColor="#a855f7"
                  ctaLabel={t('tier3.cta')}
                  ctaHref={buildSingleCheckoutHref('tier_3', t3?.purchase_mode)}
                  ctaDisabled={purchasesDisabled}
                  ctaDisabledLabel={availableFromJan1Label}
                />
              </Grid.Col>

              {/* Tier 4: FORTRESS OF TERRA (Multi-Store Host) */}
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <PriceDetail
                  graphic={
                    <FortressOfTerraGraphic
                      progress={tierProgress}
                      primaryColor="#d97706"
                      accentColor="#fde047"
                    />
                  }
                  badge={t('tier4.badge')}
                  title={t4?.name?.toUpperCase() || t('tier4.title')}
                  price={formatEur(t4?.monthly_price_eur, t('tier4.price'))}
                  period={t('tier4.period')}
                  yearlyPrice={formatEur(
                    t4?.yearly_monthly_price_eur,
                    t.has('tier4.yearlyPrice') ? t('tier4.yearlyPrice') : '126,65 €'
                  )}
                  yearlyPeriod={t.has('tier4.yearlyPeriod') ? t('tier4.yearlyPeriod') : '/ Monat'}
                  monthlyLabel={monthlyLabel}
                  yearlyLabel={yearlyLabel}
                  billingNote={t.has('tier4.billingNote') ? t('tier4.billingNote') : undefined}
                  promoNote={t.has('tier4.promo') ? t('tier4.promo') : undefined}
                  subNote={t.has('tier4.subNote') ? t('tier4.subNote') : undefined}
                  description={t('tier4.description')}
                  features={[t('tier4.f1'), t('tier4.f2'), t('tier4.f3'), t('tier4.f4')]}
                  borderColor="#f59f00"
                  ctaLabel={t('tier4.cta')}
                  ctaHref={buildSingleCheckoutHref('tier_4', t4?.purchase_mode)}
                  ctaDisabled={purchasesDisabled}
                  ctaDisabledLabel={availableFromJan1Label}
                />
              </Grid.Col>
            </Grid>
          </Tabs.Panel>

          {/* TAB 2: FORTRESS OF TERRA MULTI-STORE HOST CONFIGURATOR */}
          <Tabs.Panel value="combined">
            <Paper
              p={{ base: 'lg', md: 'xl' }}
              radius="md"
              maw={860}
              mx="auto"
              className="gts-multistore-card"
            >
              <Stack gap="lg">
                <Group justify="space-between" align="flex-start" wrap="wrap">
                  <div>
                    <Badge color="yellow.6" variant="light" mb={6}>
                      {t('multiStore.badge')}
                    </Badge>
                    <Title order={3} className="brand-logo">
                      {t('multiStore.title')}
                    </Title>
                    <Text size="sm" c="gray.4" maw={560} mt={4}>
                      {t('multiStore.description', {
                        included: includedStores,
                        price: formatEur(extraStoreMonthlyPrice, locale === 'de' ? '25 €' : '€25'),
                      })}
                    </Text>
                  </div>

                  <SegmentedControl
                    value={combinedCycle}
                    onChange={(v) => setCombinedCycle(v as 'monthly' | 'yearly')}
                    size="xs"
                    data={[
                      { label: monthlyLabel, value: 'monthly' },
                      { label: yearlyLabel, value: 'yearly' },
                    ]}
                  />
                </Group>

                <Divider color="rgba(255,255,255,0.1)" />

                {/* 1. Base Host Package (Includes 3 Stores) */}
                <Paper
                  p="md"
                  radius="md"
                  className="gts-subcard-accent"
                >
                  <Group justify="space-between" wrap="wrap">
                    <Group gap="sm">
                      <Badge color="yellow.6" variant="filled">
                        {t('multiStore.hostBaseBadge')}
                      </Badge>
                      <Text fw={700} className="brand-logo">
                        {t('multiStore.hostBaseTitle', { included: includedStores })}
                      </Text>
                    </Group>
                    <Text fw={800} size="lg" className="brand-logo" c="yellow.4">
                      {formatEur(hostBasePriceMonthly, '126,65 €')}{' '}
                      <Text span size="xs" c="dimmed">
                        {t('tier4.period')}
                      </Text>
                    </Text>
                  </Group>
                </Paper>

                {/* 2. Extra Stores Stepper (+25 EUR / store) */}
                <Paper
                  p="md"
                  radius="md"
                  className="gts-subcard-accent"
                >
                  <Group justify="space-between" align="center" wrap="wrap" gap="md">
                    <div>
                      <Text fw={700} className="brand-logo">
                        {t('multiStore.extraTitle', { included: includedStores })}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {t('multiStore.extraSubtitle', {
                          price: formatEur(extraStoreMonthlyPrice, locale === 'de' ? '25 €' : '€25'),
                          period: t('tier4.period'),
                        })}
                      </Text>
                    </div>

                    <Group gap="md">
                      <ActionIcon
                        size="lg"
                        variant="light"
                        color="gray"
                        disabled={extraStoreCount <= 0}
                        onClick={() => setExtraStoreCount((c) => Math.max(0, c - 1))}
                      >
                        <IconMinus size={16} />
                      </ActionIcon>

                      <Badge size="xl" color="yellow.6" variant="outline">
                        {t('multiStore.extraCountBadge', {
                          extra: extraStoreCount,
                          total: includedStores + extraStoreCount,
                        })}
                      </Badge>

                      <ActionIcon
                        size="lg"
                        variant="light"
                        color="yellow"
                        onClick={() => setExtraStoreCount((c) => c + 1)}
                      >
                        <IconPlus size={16} />
                      </ActionIcon>
                    </Group>
                  </Group>
                </Paper>

                <Divider color="rgba(255,255,255,0.1)" />

                <Group justify="space-between" align="center" wrap="wrap">
                  <div>
                    <Text size="xs" c="dimmed">
                      {t('multiStore.summaryLine', {
                        total: includedStores + extraStoreCount,
                        cycle: combinedCycle === 'yearly' ? yearlyLabel : monthlyLabel,
                      })}
                    </Text>
                    <Title order={2} className="brand-logo" c="white">
                      {formatEur(multiStoreTotalMonthly, `${multiStoreTotalMonthly} €`)}{' '}
                      <Text span size="sm" c="dimmed">
                        {t('tier4.period')}
                      </Text>
                    </Title>
                  </div>

                  <Button
                    component={purchasesDisabled ? 'button' : 'a'}
                    type={purchasesDisabled ? 'button' : undefined}
                    href={purchasesDisabled ? undefined : multiStoreCheckoutHref}
                    disabled={purchasesDisabled}
                    size="lg"
                    color="yellow.6"
                    radius="md"
                    className="brand-logo"
                    leftSection={<IconSparkles size={18} />}
                  >
                    {purchasesDisabled ? availableFromJan1Label : t('multiStore.cta')}
                  </Button>
                </Group>
              </Stack>
            </Paper>
          </Tabs.Panel>
        </Tabs>

        {/* 3. Setup & Legacy Data Migration Section */}
        <Box mt={{ base: 50, md: 80 }}>
          <Title
            order={2}
            ta="center"
            mb="xl"
            className="brand-logo gts-service-section-title"
          >
            {t('services.sectionTitle')}
          </Title>

          <Grid gap="xl" align="stretch">
            <Grid.Col span={{ base: 12, md: 6 }}>
              <Paper
                p={{ base: 'lg', sm: 'xl' }}
                radius="md"
                h="100%"
                className="gts-service-card-setup"
              >
                <Stack gap="sm">
                  <Group justify="space-between" align="center">
                    <Badge color="brandBlue.5" variant="outline">
                      {t('services.setup.badge')}
                    </Badge>
                    <ThemeIcon
                      size="lg"
                      radius="md"
                      className="gts-service-icon-setup"
                    >
                      <IconSettingsAutomation size={20} />
                    </ThemeIcon>
                  </Group>

                  <Title order={3} className="brand-logo gts-service-card-title">
                    {t('services.setup.title')}
                  </Title>

                  <Box>
                    <Text
                      component="span"
                      fw={700}
                      className="brand-logo gts-service-price-value"
                    >
                      {formatEur(pricingCatalog?.services?.setup_fee_eur, t('services.setup.price'))}
                    </Text>
                    <Text component="span" size="xs" c="cyan.3" ml="sm" fw={600}>
                      {t('services.setup.priceSub')}
                    </Text>
                  </Box>

                  <Text size="sm" c="gray.3" lh={1.6}>
                    {t('services.setup.description')}
                  </Text>
                </Stack>
              </Paper>
            </Grid.Col>

            <Grid.Col span={{ base: 12, md: 6 }}>
              <Paper
                p={{ base: 'lg', sm: 'xl' }}
                radius="md"
                h="100%"
                className="gts-service-card-migration"
              >
                <Stack gap="sm">
                  <Group justify="space-between" align="center">
                    <Badge color="yellow.6" variant="outline">
                      {t('services.migration.badge')}
                    </Badge>
                    <ThemeIcon
                      size="lg"
                      radius="md"
                      className="gts-service-icon-migration"
                    >
                      <IconDatabaseImport size={20} />
                    </ThemeIcon>
                  </Group>

                  <Title order={3} className="brand-logo gts-service-card-title">
                    {t('services.migration.title')}
                  </Title>

                  <Box>
                    <Text
                      component="span"
                      fw={700}
                      className="brand-logo gts-service-price-value"
                    >
                      {t('services.migration.price')}
                    </Text>
                    <Text component="span" size="xs" c="gray.4" ml="sm">
                      {t('services.migration.priceSub')}
                    </Text>
                  </Box>

                  <Text size="sm" c="gray.3" lh={1.6}>
                    {t('services.migration.description')}
                  </Text>
                </Stack>
              </Paper>
            </Grid.Col>
          </Grid>
        </Box>
      </Container>

      <FaqAccordionSection
        badge={tFaq('badge')}
        title={tFaq('title')}
        subtitle={tFaq('subtitle')}
        includeJsonLd
        items={[
          { id: 'pricing-q1', question: tFaq('q1'), answer: tFaq('a1') },
          { id: 'pricing-q2', question: tFaq('q2'), answer: tFaq('a2') },
          { id: 'pricing-q3', question: tFaq('q3'), answer: tFaq('a3') },
          { id: 'pricing-q4', question: tFaq('q4'), answer: tFaq('a4') },
          { id: 'pricing-q5', question: tFaq('q5'), answer: tFaq('a5') },
          { id: 'pricing-q6', question: tFaq('q6'), answer: tFaq('a6') },
        ]}
        footerLink={{
          label: tFaq('footerLinkLabel'),
          href: `/${locale}/documentation`,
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