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
  useIsDemoInstance,
  type SidebarShellGroup,
} from '@gts/ui';

import { getAuthJsonHeaders as getAuthHeaders } from '../../../lib/apiClient';

type PanelRole = 'admin' | 'salesman' | null;

export default function SudoAdminLayout({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const isDemo = useIsDemoInstance();
  const pathname = usePathname() || `/${locale}/sudo-admin`;
  const t = useTranslations('SudoAdmin');
  const base = `/${locale}/sudo-admin`;

  const [role, setRole] = useState<PanelRole | 'loading'>('loading');
  const [buildVersion, setBuildVersion] = useState<string>('...');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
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
        setRole(null);
        return;
      }
      const meData = await meRes.json().catch(() => null);
      const u = meData?.user;
      if (u?.is_app_admin) {
        setRole('admin');
      } else if (u?.is_salesman) {
        setRole('salesman');
      } else {
        setRole(null);
      }
    } catch {
      setRole(null);
    }
  }, []);

  useEffect(() => {
    verifySession();
    const onAuthChanged = () => {
      verifySession();
    };
    window.addEventListener('gts-user-updated', onAuthChanged);
    return () => window.removeEventListener('gts-user-updated', onAuthChanged);
  }, [verifySession]);

  const handleSudoLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError(null);
    try {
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
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('is_admin', String(Boolean(data.is_app_admin)));
      localStorage.setItem('is_app_admin', String(Boolean(data.is_app_admin)));
      localStorage.setItem('is_salesman', String(Boolean(data.is_salesman)));
      if (data.user) localStorage.setItem('gts_user', JSON.stringify(data.user));
      window.dispatchEvent(new Event('gts-user-updated'));
      setLoginPassword('');
      setRole(data.is_app_admin ? 'admin' : 'salesman');
    } catch {
      setLoginError(t('login.errorUnreachable'));
    } finally {
      setLoginLoading(false);
    }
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
              </Stack>
            </form>
          </Paper>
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
