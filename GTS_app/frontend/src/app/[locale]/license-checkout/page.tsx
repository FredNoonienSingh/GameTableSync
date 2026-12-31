'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { getAuthToken } from '../../../lib/apiClient';
import {
  Container,
  Paper,
  Title,
  Text,
  Stack,
  Group,
  Badge,
  Button,
  Divider,
  Alert,
  Center,
  Loader,
  Box,
} from '@mantine/core';
import {
  IconBuildingStore,
  IconCheck,
  IconAlertTriangle,
  IconLogin,
  IconSparkles,
} from '@tabler/icons-react';
import { AnimatedBackground, AppHeader, isPreLaunch } from '@gts/ui';
import { useAuth } from '../../../context/AuthContext';

function LicenseCheckoutInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('Billing');
  const { token, openLogin } = useAuth();
  const purchasesDisabled = isPreLaunch();

  const rawMode = (searchParams.get('mode') || 'single').toLowerCase();
  const rawTier = (searchParams.get('tier') || 'tier_1').toLowerCase();
  const isMultiHost =
    rawMode === 'multi_host' || rawMode === 'combined' || rawTier === 'tier_4';
  const resolvedTier = isMultiHost ? 'tier_4' : rawTier;
  const cycle = (searchParams.get('cycle') || 'yearly').toLowerCase() === 'monthly'
    ? 'monthly'
    : 'yearly';

  const rawExtraStores = Number(searchParams.get('extra_stores') || '0');
  const extraStores =
    isMultiHost && Number.isFinite(rawExtraStores) && rawExtraStores > 0
      ? Math.floor(rawExtraStores)
      : 0;

  const [pricingDoc, setPricingDoc] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/billing/pricing')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setPricingDoc(data);
      })
      .catch(() => {});
  }, []);

  const tiers = pricingDoc?.tiers || {};
  const yearlyDiscountPct = Number(pricingDoc?.yearly_discount_percent ?? 15);
  const activeTierCfg = tiers[resolvedTier] || {};

  const includedStores = Number(
    activeTierCfg.included_stores ?? (isMultiHost ? 3 : 1)
  );
  const totalStores = includedStores + extraStores;

  const baseMonthlyPrice =
    cycle === 'yearly'
      ? Number(
          activeTierCfg.yearly_monthly_price_eur ??
            (activeTierCfg.monthly_price_eur
              ? Number(activeTierCfg.monthly_price_eur) * (1 - yearlyDiscountPct / 100)
              : 0)
        )
      : Number(activeTierCfg.monthly_price_eur ?? 0);

  const extraStoreBaseMonthly = Number(
    activeTierCfg.extra_store_monthly_price_eur ??
      pricingDoc?.multi_store_rules?.extra_store_monthly_price_eur ??
      25
  );
  const extraStoreUnitPrice =
    cycle === 'yearly'
      ? Number((extraStoreBaseMonthly * (1 - yearlyDiscountPct / 100)).toFixed(2))
      : extraStoreBaseMonthly;

  const extraStoresMonthlyTotal = isMultiHost
    ? Number((extraStores * extraStoreUnitPrice).toFixed(2))
    : 0;

  const totalMonthlyPrice = Number(
    (baseMonthlyPrice + extraStoresMonthlyTotal).toFixed(2)
  );

  const canceled = searchParams.get('canceled') === '1';

  const handleConfirmOrder = async () => {
    const activeToken = token || getAuthToken();
    if (!activeToken) {
      openLogin();
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const payload = {
        tier: resolvedTier,
        billing_cycle: cycle,
        locale,
        ...(isMultiHost ? { extra_stores: extraStores } : {}),
      };

      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.msg || t('checkout.errorFailed'));
        return;
      }

      if (data.checkout_url || data.url) {
        window.location.href = data.checkout_url || data.url;
        return;
      }

      setSuccessMsg(data.msg || t('checkout.success'));
      setTimeout(() => {
        router.push(`/${locale}/club`);
      }, 1200);
    } catch {
      setErrorMsg(t('checkout.errorUnreachable'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box className="gts-page-root">
      <AnimatedBackground />
      <AppHeader locale={locale} />

      <Container size="sm" py={{ base: 48, md: 80 }} className="gts-relative-layer">
        <Paper p="xl" radius="md" withBorder className="gts-panel-header">
          <Stack gap="md">
            <Group gap="xs" wrap="wrap">
              <IconBuildingStore size={28} className="gts-section-icon" />
              <Badge variant="outline" className="gts-tier-badge">
                {isMultiHost ? t('checkout.badgeMultiHost') : t('checkout.badgeSingle')}
              </Badge>
              <Badge variant="outline" className="gts-status-badge">
                {cycle === 'yearly'
                  ? t('checkout.cycleYearly', { percent: yearlyDiscountPct })
                  : t('checkout.cycleMonthly')}
              </Badge>
            </Group>

            <Title order={2} className="brand-logo gts-army-title">
              {t('checkout.title')}
            </Title>
            <Text size="sm" className="gts-text-subtitle">
              {t('checkout.subtitle')}
            </Text>

            <Divider className="gts-divider" />

            <Paper p="md" radius="md" className="gts-subcard">
              <Stack gap="xs">
                <Group justify="space-between" wrap="wrap">
                  <Text size="sm" fw={700} className="gts-text-heading">
                    {activeTierCfg.display_label || activeTierCfg.name || resolvedTier}
                    {isMultiHost && (
                      <Badge
                        size="xs"
                        ml={8}
                        variant="outline"
                        className="gts-status-badge"
                        data-tone="accent"
                      >
                        {t('checkout.includedStores', { count: includedStores })}
                      </Badge>
                    )}
                  </Text>
                  <Text size="sm" fw={700} className="gts-text-heading">
                    {t('checkout.pricePerMonth', { price: baseMonthlyPrice.toFixed(2) })}
                  </Text>
                </Group>

                {isMultiHost && extraStores > 0 && (
                  <Group justify="space-between" wrap="wrap">
                    <Text size="sm" className="gts-text-secondary">
                      {t('checkout.extraStoresLine', {
                        count: extraStores,
                        unitPrice: extraStoreUnitPrice.toFixed(2),
                      })}
                    </Text>
                    <Text size="sm" fw={600} className="gts-text-heading">
                      {t('checkout.pricePerMonth', {
                        price: extraStoresMonthlyTotal.toFixed(2),
                      })}
                    </Text>
                  </Group>
                )}

                {isMultiHost && (
                  <Text size="xs" className="gts-text-muted">
                    {t('checkout.totalStoreSlots', { count: totalStores })}
                  </Text>
                )}
              </Stack>
            </Paper>

            <Divider className="gts-divider" />

            <Group justify="space-between" align="baseline" wrap="wrap">
              <Text className="gts-section-heading">{t('checkout.totalLabel')}</Text>
              <Title order={3} className="gts-checkout-total">
                {t('checkout.pricePerMonthLong', { price: totalMonthlyPrice.toFixed(2) })}
              </Title>
            </Group>

            {canceled && !errorMsg && !successMsg && (
              <Alert
                className="gts-alert"
                data-tone="warning"
                icon={<IconAlertTriangle size={16} />}
              >
                {t('checkout.canceledNotice')}
              </Alert>
            )}

            {errorMsg && (
              <Alert
                className="gts-alert"
                data-tone="danger"
                icon={<IconAlertTriangle size={16} />}
              >
                {errorMsg}
              </Alert>
            )}

            {successMsg && (
              <Alert
                className="gts-alert"
                data-tone="success"
                icon={<IconCheck size={16} />}
              >
                {successMsg}
              </Alert>
            )}

            {purchasesDisabled ? (
              <Button
                fullWidth
                size="md"
                variant="default"
                className="gts-btn-primary"
                disabled
                leftSection={<IconSparkles size={18} />}
              >
                {t('checkout.availableFromJan1')}
              </Button>
            ) : !token ? (
              <Button
                fullWidth
                size="md"
                variant="default"
                className="gts-btn-primary"
                leftSection={<IconLogin size={18} />}
                onClick={openLogin}
              >
                {t('checkout.loginCta')}
              </Button>
            ) : (
              <Button
                fullWidth
                size="md"
                variant="default"
                className="gts-btn-primary"
                loading={submitting}
                leftSection={<IconSparkles size={18} />}
                onClick={handleConfirmOrder}
              >
                {t('checkout.confirmCta')}
              </Button>
            )}
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
}

export default function LicenseCheckoutPage() {
  return (
    <Suspense
      fallback={
        <Center mih="100vh">
          <Loader size="lg" />
        </Center>
      }
    >
      <LicenseCheckoutInner />
    </Suspense>
  );
}