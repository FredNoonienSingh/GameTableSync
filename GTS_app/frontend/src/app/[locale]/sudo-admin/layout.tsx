'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  Alert,
  Badge,
  Button,
  Center,
  Container,
  Divider,
  Loader,
  Paper,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconBook2,
  IconBrandDiscord,
  IconBuildingStore,
  IconChartBar,
  IconDatabase,
  IconKey,
  IconLock,
  IconLogout,
  IconMail,
  IconShieldLock,
  IconSpeakerphone,
  IconSwords,
  IconUsers,
} from '@tabler/icons-react';
import {
  AnimatedBackground,
  AppHeader,
  SidebarShell,
  TwoFactorSetupCard,
  useIsDemoInstance,
  type SidebarShellGroup,
  type TwoFactorSetupPayload,
} from '@gts/ui';

import { getAuthJsonHeaders as getAuthHeaders } from '../../../lib/apiClient';

type PanelRole = 'admin' | 'salesman' | null;

export default function SudoAdminLayout({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const isDemo = useIsDemoInstance();
  const pathname = usePathname() || `/${locale}/sudo-admin`;
  const t = useTranslations('SudoAdmin');
  const tAuth = useTranslations('Auth');
  const t2fa = useTranslations('Account.settings.twoFactor');
  const base = `/${locale}/sudo-admin`;

  const [role, setRole] = useState<PanelRole | 'loading'>('loading');
  const [requires2faSetup, setRequires2faSetup] = useState(false);
  const [awaitingBackupContinue, setAwaitingBackupContinue] = useState(false);
  const [buildVersion, setBuildVersion] = useState<string>('...');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [pendingMfaToken, setPendingMfaToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const verifySession = useCallback(async () => {
    try {
      const [meRes, sanityRes] = await Promise.all([
        fetch('/api/account/me', { headers: getAuthHeaders() }),
        fetch('/api/sanity').catch(() => null),
      ]);
      if (sanityRes && sanityRes.ok) {
        const sData = await sanityRes.json().catch(() => null);
        if (sData?.version) setBuildVersion(sData.version);
      }
      if (!meRes.ok) {
        setRequires2faSetup(false);
        setRole(null);
        return;
      }
      const meData = await meRes.json().catch(() => null);
      const u = meData?.user;
      const isPrivileged = Boolean(u?.is_app_admin || u?.is_salesman);
      if (!isPrivileged) {
        setRequires2faSetup(false);
        setRole(null);
        return;
      }

      if (!isDemo && u?.totp_required) {
        if (!u?.totp_enabled) {
          setRequires2faSetup(true);
          setRole(u.is_app_admin ? 'admin' : 'salesman');
          return;
        }
        if (!meData?.mfa_verified) {
          setRequires2faSetup(false);
          setRole(null);
          return;
        }
      }

      setRequires2faSetup(false);
      setRole(u.is_app_admin ? 'admin' : 'salesman');
    } catch {
      setRequires2faSetup(false);
      setRole(null);
    }
  }, [isDemo]);

  useEffect(() => {
    verifySession();
    const onAuthChanged = () => {
      verifySession();
    };
    window.addEventListener('gts-user-updated', onAuthChanged);
    return () => window.removeEventListener('gts-user-updated', onAuthChanged);
  }, [verifySession]);

  const applySudoSession = (data: any) => {
    localStorage.setItem('token', data.access_token);
    localStorage.setItem('access_token', data.access_token);
    localStorage.setItem('is_admin', String(Boolean(data.is_app_admin)));
    localStorage.setItem('is_app_admin', String(Boolean(data.is_app_admin)));
    localStorage.setItem('is_salesman', String(Boolean(data.is_salesman)));
    if (data.user) localStorage.setItem('gts_user', JSON.stringify(data.user));
    window.dispatchEvent(new Event('gts-user-updated'));
    setLoginPassword('');
    setPendingMfaToken(null);
    setMfaCode('');
    setRequires2faSetup(Boolean(!isDemo && data.requires_2fa_setup));
    setRole(data.is_app_admin ? 'admin' : 'salesman');
  };

  const handleSudoLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError(null);
    try {
      if (pendingMfaToken) {
        const res = await fetch('/api/login/2fa', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mfa_token: pendingMfaToken, code: mfaCode.trim() }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setLoginError(data.msg || t('login.errorFailed'));
          return;
        }
        if (!data.is_app_admin && !data.is_salesman) {
          setLoginError(t('login.errorDenied'));
          return;
        }
        applySudoSession(data);
        return;
      }

      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoginError(data.msg || t('login.errorFailed'));
        return;
      }
      if (!data.is_app_admin && !data.is_salesman) {
        setLoginError(t('login.errorDenied'));
        return;
      }
      if (data.requires_2fa && data.mfa_token) {
        setPendingMfaToken(String(data.mfa_token));
        setMfaCode('');
        return;
      }
      applySudoSession(data);
    } catch {
      setLoginError(t('login.errorUnreachable'));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleStartMandatory2fa = async (): Promise<TwoFactorSetupPayload | null> => {
    const res = await fetch('/api/auth/2fa/setup', {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return null;
    return res.json();
  };

  const handleConfirmMandatory2fa = async (code: string) => {
    const res = await fetch('/api/auth/2fa/confirm', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ code }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data.msg || t('login.errorFailed') };
    }
    if (data.access_token) {
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('access_token', data.access_token);
      if (data.user) localStorage.setItem('gts_user', JSON.stringify(data.user));
    }
    setAwaitingBackupContinue(true);
    return {
      ok: true,
      backupCodes: Array.isArray(data.backup_codes) ? data.backup_codes : [],
      message: data.msg,
    };
  };

  const handleLock = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('access_token');
    localStorage.removeItem('gts_token');
    localStorage.removeItem('is_admin');
    localStorage.removeItem('is_app_admin');
    localStorage.removeItem('is_salesman');
    localStorage.removeItem('gts_user');
    localStorage.removeItem('gts_club_roles');
    window.dispatchEvent(new Event('gts-user-updated'));
    setRole(null);
    window.location.assign(`/${locale}`);
  };

  if (role === 'loading') {
    return (
      <div className="gts-shell-root">
        <AppHeader locale={locale} />
        <AnimatedBackground />
        <Center py="xl">
          <Loader size="md" />
        </Center>
      </div>
    );
  }

  if (!role) {
    return (
      <div className="gts-shell-root">
        <AppHeader locale={locale} />
        <AnimatedBackground />
        <Container size="xs" py="xl">
          <Paper p="xl" radius="md" className="gts-panel-card">
            <form onSubmit={handleSudoLogin}>
              <Stack gap="md">
                <Stack align="center" gap={6}>
                  <Badge variant="outline" className="gts-status-badge" data-tone="danger">
                    {t('login.badge')}
                  </Badge>
                  <IconShieldLock size={34} className="gts-section-icon" />
                  <Title order={3} className="brand-logo gts-section-heading-lg">
                    {t('login.title')}
                  </Title>
                  <Text size="xs" className="gts-text-muted" ta="center">
                    {t('login.subtitle')}
                  </Text>
                </Stack>

                {loginError && (
                  <Alert
                    className="gts-alert"
                    data-tone="danger"
                    icon={<IconAlertTriangle size={16} />}
                  >
                    {loginError}
                  </Alert>
                )}

                {pendingMfaToken ? (
                  <>
                    <Text size="xs" className="gts-text-secondary" ta="center">
                      {tAuth('mfaDescription')}
                    </Text>
                    <TextInput
                      label={tAuth('mfaCodeLabel')}
                      placeholder={tAuth('mfaCodePlaceholder')}
                      leftSection={<IconShieldLock size={16} />}
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.currentTarget.value)}
                      required
                      autoFocus
                      autoComplete="one-time-code"
                      className="gts-input"
                    />
                    <Button
                      type="submit"
                      fullWidth
                      loading={loginLoading}
                      variant="default"
                      className="gts-btn-primary"
                    >
                      {tAuth('mfaSubmit')}
                    </Button>
                    <Button
                      type="button"
                      variant="subtle"
                      size="xs"
                      onClick={() => {
                        setPendingMfaToken(null);
                        setMfaCode('');
                        setLoginError(null);
                      }}
                    >
                      {tAuth('backToLogin')}
                    </Button>
                  </>
                ) : (
                  <>
                    <TextInput
                      label={t('login.emailLabel')}
                      placeholder={t('login.emailPlaceholder')}
                      leftSection={<IconMail size={16} />}
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.currentTarget.value)}
                      required
                      className="gts-input"
                    />
                    <PasswordInput
                      label={t('login.passwordLabel')}
                      placeholder={t('login.passwordPlaceholder')}
                      leftSection={<IconLock size={16} />}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.currentTarget.value)}
                      required
                      className="gts-input"
                    />
                    <Button
                      type="submit"
                      fullWidth
                      loading={loginLoading}
                      variant="default"
                      className="gts-btn-primary"
                    >
                      {t('login.submit')}
                    </Button>
                    {!isDemo && (
                      <>
                        <Divider label={t('login.orDivider')} labelPosition="center" className="gts-divider" />
                        <Button
                          fullWidth
                          variant="default"
                          className="gts-btn-discord"
                          leftSection={<IconBrandDiscord size={18} />}
                          onClick={() => {
                            window.location.href = `/api/auth/discord/login?locale=${encodeURIComponent(locale)}`;
                          }}
                        >
                          {t('login.discordBtn')}
                        </Button>
                      </>
                    )}
                  </>
                )}
              </Stack>
            </form>
          </Paper>
        </Container>
      </div>
    );
  }

  if (requires2faSetup || awaitingBackupContinue) {
    return (
      <div className="gts-shell-root">
        <AppHeader locale={locale} />
        <AnimatedBackground />
        <Container size="sm" py="xl">
          <Stack gap="md">
            <TwoFactorSetupCard
              totpEnabled={awaitingBackupContinue}
              totpRequired
              forceSetupMode
              onStartSetup={handleStartMandatory2fa}
              onConfirmSetup={handleConfirmMandatory2fa}
              onContinueAfterBackup={() => {
                setAwaitingBackupContinue(false);
                setRequires2faSetup(false);
                window.dispatchEvent(new Event('gts-user-updated'));
                void verifySession();
              }}
              labels={{
                badge: t2fa('badge'),
                title: t2fa('title'),
                description: t2fa('description'),
                mandatoryNotice: t2fa('mandatoryNotice'),
                statusEnabled: t2fa('statusEnabled'),
                statusDisabled: t2fa('statusDisabled'),
                statusRequired: t2fa('statusRequired'),
                backupRemainingLabel: String(t2fa.raw('backupRemainingLabel')),
                startSetupBtn: t2fa('startSetupBtn'),
                step1Title: t2fa('step1Title'),
                step1Desc: t2fa('step1Desc'),
                manualKeyLabel: t2fa('manualKeyLabel'),
                copyKeyBtn: t2fa('copyKeyBtn'),
                copiedLabel: t2fa('copiedLabel'),
                step2Title: t2fa('step2Title'),
                step2Desc: t2fa('step2Desc'),
                confirmBtn: t2fa('confirmBtn'),
                cancelBtn: t2fa('cancelBtn'),
                backupCodesTitle: t2fa('backupCodesTitle'),
                backupCodesDesc: t2fa('backupCodesDesc'),
                copyAllCodesBtn: t2fa('copyAllCodesBtn'),
                continueAfterBackupBtn: t2fa('continueAfterBackupBtn'),
                regenSectionTitle: t2fa('regenSectionTitle'),
                regenCodePlaceholder: t2fa('regenCodePlaceholder'),
                regenBtn: t2fa('regenBtn'),
                disableSectionTitle: t2fa('disableSectionTitle'),
                disablePasswordLabel: t2fa('disablePasswordLabel'),
                disableCodeLabel: t2fa('disableCodeLabel'),
                disableCodePlaceholder: t2fa('disableCodePlaceholder'),
                disableBtn: t2fa('disableBtn'),
                mandatoryNoDisableHint: t2fa('mandatoryNoDisableHint'),
              }}
            />
            <Button
              variant="default"
              className="gts-btn-danger"
              leftSection={<IconLogout size={16} />}
              onClick={handleLock}
            >
              {t('header.lockTooltip')}
            </Button>
          </Stack>
        </Container>
      </div>
    );
  }

  const normalizedPath = pathname.replace(/\/$/, '');
  const isSalesmanAllowedPath =
    normalizedPath === base || normalizedPath === `${base}/licenses`;
  const isBlockedForSalesman = role === 'salesman' && !isSalesmanAllowedPath;

  const groups: SidebarShellGroup[] =
    role === 'salesman'
      ? [
          {
            key: 'sales',
            items: [
              {
                key: 'stats',
                label: t('nav.stats'),
                href: base,
                exact: true,
                icon: <IconChartBar size={18} />,
              },
              {
                key: 'licenses',
                label: t('nav.licenses'),
                href: `${base}/licenses`,
                icon: <IconKey size={18} />,
              },
            ],
          },
        ]
      : [
          {
            key: 'platform',
            items: [
              {
                key: 'stats',
                label: t('nav.stats'),
                href: base,
                exact: true,
                icon: <IconChartBar size={18} />,
              },
              {
                key: 'announcements',
                label: t('nav.announcements'),
                href: `${base}/announcements`,
                icon: <IconSpeakerphone size={18} />,
              },
              {
                key: 'blog',
                label: t('nav.blog'),
                href: `${base}/blog`,
                icon: <IconBook2 size={18} />,
              },
              {
                key: 'clubs',
                label: t('nav.clubs'),
                href: `${base}/clubs`,
                icon: <IconBuildingStore size={18} />,
              },
              {
                key: 'users',
                label: t('nav.users'),
                href: `${base}/users`,
                icon: <IconUsers size={18} />,
              },
              {
                key: 'licenses',
                label: t('nav.licenses'),
                href: `${base}/licenses`,
                icon: <IconKey size={18} />,
              },
            ],
          },
          {
            key: 'system',
            items: [
              {
                key: 'system',
                label: t('nav.system'),
                href: `${base}/system`,
                icon: <IconDatabase size={18} />,
              },
              {
                key: 'companions',
                label: t('nav.companions'),
                href: `${base}/companions`,
                icon: <IconSwords size={18} />,
              },
            ],
          },
        ];

  return (
    <div className="gts-shell-root">
      <AppHeader locale={locale} />
      <AnimatedBackground />

      <SidebarShell
        title={role === 'salesman' ? t('header.salesmanBadge') : t('nav.title')}
        mobileMenuLabel={t('nav.mobileMenu')}
        activePath={pathname}
        summary={
          <Paper p="sm" radius="md" className="gts-subcard-accent">
            <Stack gap={4}>
              <Badge
                variant="outline"
                size="xs"
                className="gts-status-badge"
                data-tone={role === 'salesman' ? 'accent' : 'danger'}
              >
                {role === 'salesman' ? t('header.salesmanBadge') : t('header.rootBadge')}
              </Badge>
              <Text size="xs" className="gts-text-muted">
                {t('header.buildBadge', { version: buildVersion })}
              </Text>
            </Stack>
          </Paper>
        }
        groups={groups}
        footer={
          <Button
            variant="default"
            className="gts-btn-danger"
            fullWidth
            leftSection={<IconLogout size={16} />}
            onClick={handleLock}
          >
            {t('header.lockTooltip')}
          </Button>
        }
      >
        {isBlockedForSalesman ? (
          <Paper p="xl" radius="md" className="gts-panel-card">
            <Stack gap="md" align="flex-start">
              <Alert
                className="gts-alert gts-full-width"
                data-tone="danger"
                icon={<IconAlertTriangle size={18} />}
              >
                {t('nav.accessDenied')}
              </Alert>
              <Button
                component={Link}
                href={base}
                variant="default"
                className="gts-btn-primary"
              >
                {t('nav.backToStats')}
              </Button>
            </Stack>
          </Paper>
        ) : (
          children
        )}
      </SidebarShell>
    </div>
  );
}
