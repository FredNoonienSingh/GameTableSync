'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter, useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  Alert,
  Button,
  Center,
  Container,
  Loader,
  Paper,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { IconAlertTriangle, IconShieldLock } from '@tabler/icons-react';
import { AnimatedBackground } from '@gts/ui';

function DiscordCallbackHandler() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const params = useParams<{ locale?: string }>();
  const locale = typeof params?.locale === 'string' ? params.locale : 'de';
  const tAuth = useTranslations('Auth');

  const requires2fa = searchParams.get('requires_2fa') === 'true';
  const mfaToken = searchParams.get('mfa_token') || '';

  const [mfaCode, setMfaCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [mfaError, setMfaError] = useState<string | null>(null);

  useEffect(() => {
    if (requires2fa && mfaToken) {
      return;
    }

    const finishDiscordLogin = async () => {
      const token = searchParams.get('access_token');
      const isAdmin = searchParams.get('is_app_admin') === 'true';
      const isSalesman = searchParams.get('is_salesman') === 'true';

      if (!token) {
        router.replace(`/${locale}`);
        return;
      }

      localStorage.setItem('token', token);
      localStorage.setItem('access_token', token);
      localStorage.setItem('is_admin', String(isAdmin));
      localStorage.setItem('is_app_admin', String(isAdmin));
      localStorage.setItem('is_salesman', String(isSalesman));

      try {
        const res = await fetch('/api/account/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            localStorage.setItem('gts_user', JSON.stringify(data.user));
          }
          if (Array.isArray(data.club_roles)) {
            localStorage.setItem('gts_club_roles', JSON.stringify(data.club_roles));
          }
          if (data.user?.totp_required && !data.user?.totp_enabled) {
            window.location.href = `/${locale}/sudo-admin`;
            return;
          }
        }
      } catch {
        // Ignore network hiccup; AccountLayout will retry /api/account/me
      }

      window.location.href = `/${locale}/account`;
    };

    finishDiscordLogin();
  }, [searchParams, router, locale, requires2fa, mfaToken]);

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaToken || !mfaCode.trim()) return;
    setVerifying(true);
    setMfaError(null);
    try {
      const res = await fetch('/api/login/2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mfa_token: mfaToken, code: mfaCode.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMfaError(data.msg || tAuth('loginFailed'));
        return;
      }

      localStorage.setItem('token', data.access_token);
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('is_admin', String(Boolean(data.is_app_admin)));
      localStorage.setItem('is_app_admin', String(Boolean(data.is_app_admin)));
      localStorage.setItem('is_salesman', String(Boolean(data.is_salesman)));
      if (data.user) {
        localStorage.setItem('gts_user', JSON.stringify(data.user));
      }
      if (Array.isArray(data.club_roles)) {
        localStorage.setItem('gts_club_roles', JSON.stringify(data.club_roles));
      }
      window.dispatchEvent(new Event('gts-user-updated'));
      window.location.href = `/${locale}/account`;
    } catch {
      setMfaError(tAuth('serverUnreachable'));
    } finally {
      setVerifying(false);
    }
  };

  if (requires2fa && mfaToken) {
    return (
      <main className="gts-club-login-root">
        <AnimatedBackground />
        <Center mih="100vh" px="md" className="gts-relative-layer">
          <Container size={440} w="100%">
            <Paper p="xl" radius="md" className="gts-panel-card gts-form">
              <form onSubmit={handleVerifyMfa}>
                <Stack gap="md">
                  <Stack align="center" gap={6}>
                    <IconShieldLock size={34} className="gts-section-icon" />
                    <Title order={3} className="brand-logo gts-text-heading" ta="center">
                      {tAuth('mfaTitle')}
                    </Title>
                    <Text size="xs" className="gts-text-secondary" ta="center">
                      {tAuth('mfaDescription')}
                    </Text>
                  </Stack>

                  {mfaError && (
                    <Alert
                      className="gts-alert"
                      data-tone="danger"
                      icon={<IconAlertTriangle size={16} />}
                    >
                      {mfaError}
                    </Alert>
                  )}

                  <TextInput
                    label={tAuth('mfaCodeLabel')}
                    placeholder={tAuth('mfaCodePlaceholder')}
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.currentTarget.value)}
                    required
                    autoFocus
                    autoComplete="one-time-code"
                  />

                  <Button
                    type="submit"
                    fullWidth
                    variant="default"
                    className="gts-btn-primary"
                    loading={verifying}
                    leftSection={<IconShieldLock size={16} />}
                  >
                    {tAuth('mfaSubmit')}
                  </Button>

                  <Button
                    variant="subtle"
                    size="xs"
                    onClick={() => router.replace(`/${locale}`)}
                  >
                    {tAuth('backToLogin')}
                  </Button>
                </Stack>
              </form>
            </Paper>
          </Container>
        </Center>
      </main>
    );
  }

  return (
    <Center mih="100vh">
      <Stack align="center" gap="sm">
        <Loader color="blue" size="lg" />
        <Text size="sm" c="dimmed">
          {tAuth('discordSyncing')}
        </Text>
      </Stack>
    </Center>
  );
}

export default function DiscordCallbackPage() {
  return (
    <Suspense
      fallback={
        <Center mih="100vh">
          <Loader color="blue" size="lg" />
        </Center>
      }
    >
      <DiscordCallbackHandler />
    </Suspense>
  );
}
