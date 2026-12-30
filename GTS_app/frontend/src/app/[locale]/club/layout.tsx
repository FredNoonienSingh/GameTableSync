'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  Center,
  Container,
  Divider,
  Group,
  Paper,
  Stack,
  Badge,
  Title,
  Text,
  Alert,
  TextInput,
  PasswordInput,
  Button,
  Loader,
} from '@mantine/core';
import {
  IconBuildingStore,
  IconAlertTriangle,
  IconMail,
  IconLock,
  IconBrandDiscord,
  IconArrowLeft,
  IconLogout,
  IconShieldCheck,
} from '@tabler/icons-react';
import {
  AppHeader,
  AnimatedBackground,
  ClubShell,
  useIsDemoInstance,
  type ClubShellClubSummary,
} from '@gts/ui';
import {
  ClubManagementProvider,
  useClubManagement,
} from '../../../context/ClubManagementContext';
import { getDocsPageUrl } from '../../../lib/legalUrl';

function ClubLayoutInner({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const isDemo = useIsDemoInstance();
  const tAnn = useTranslations('Announcements');
  const tCamp = useTranslations('Campaigns');
  const tClubNav = useTranslations('ClubNav');
  const tMgr = useTranslations('ClubManager');
  const tAuth = useTranslations('Auth');
  const pathname = usePathname() || `/${locale}/club`;

  const {
    authState,
    currentUser,
    isSudoTakeover,
    takeoverOwnerName,
    clubRoles,
    selectedClubId,
    setSelectedClubId,
    clubDetail,
    isOwner,
    isKeymaster,
    refreshSession,
  } = useClubManagement();

  // Unlisted Club Login Mask state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [pendingMfaToken, setPendingMfaToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const finalizeClubLoginResponse = async (data: any) => {
    const roles = Array.isArray(data.club_roles) ? data.club_roles : [];
    const appAdmin = Boolean(data.is_app_admin);

    const licRes = await fetch('/api/billing/licenses', {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    const userLicenses = licRes.ok ? await licRes.json() : [];

    if (roles.length === 0 && !appAdmin && userLicenses.length === 0) {
      setLoginError(tMgr('layout.accessDenied'));
      return;
    }

    localStorage.setItem('token', data.access_token);
    localStorage.setItem('access_token', data.access_token);
    localStorage.setItem('is_admin', String(appAdmin));
    localStorage.setItem('is_app_admin', String(appAdmin));
    localStorage.setItem('is_salesman', String(Boolean(data.is_salesman)));
    if (data.user) {
      localStorage.setItem('gts_user', JSON.stringify(data.user));
    }
    localStorage.setItem('gts_club_roles', JSON.stringify(roles));
    window.dispatchEvent(new Event('gts-user-updated'));

    setLoginPassword('');
    setPendingMfaToken(null);
    setMfaCode('');
    await refreshSession();
  };

  const handleClubLogin = async (e: React.FormEvent) => {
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
          setLoginError(data.msg || tAuth('loginFailed'));
          return;
        }
        await finalizeClubLoginResponse(data);
        return;
      }

      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setLoginError(data.msg || tAuth('loginFailed'));
        return;
      }

      if (data.requires_2fa && data.mfa_token) {
        setPendingMfaToken(String(data.mfa_token));
        setMfaCode('');
        return;
      }

      await finalizeClubLoginResponse(data);
    } catch {
      setLoginError(tMgr('layout.backendUnreachable'));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('access_token');
    localStorage.removeItem('gts_token');
    localStorage.removeItem('is_admin');
    localStorage.removeItem('is_app_admin');
    localStorage.removeItem('is_salesman');
    localStorage.removeItem('gts_user');
    localStorage.removeItem('gts_club_roles');
    window.dispatchEvent(new Event('gts-user-updated'));
    window.location.assign(`/${locale}`);
  };

  const handleDiscordLogin = () => {
    window.location.href = `/api/auth/discord/login?locale=${encodeURIComponent(locale)}`;
  };

  if (authState === 'loading') {
    return (
      <Center mih="100vh">
        <Loader size="lg" />
      </Center>
    );
  }

  // Already logged in (e.g. via Discord), but no club role or active license yet — never trap in password modal!
  if (authState === 'no_club_access') {
    return (
      <main className="gts-club-login-root">
        <AppHeader locale={locale} />
        <AnimatedBackground />
        <Center mih="calc(100vh - 64px)" px="md" className="gts-relative-layer">
          <Container size={460} w="100%">
            <Paper p="xl" radius="md" className="gts-army-panel gts-panel-header">
              <Stack align="center" gap="sm">
                <div className="gts-club-login-icon">
                  <IconBuildingStore size={32} className="gts-section-icon" />
                </div>
                <Badge variant="outline" className="gts-tier-badge">
                  {tMgr('layout.portalBadge')}
                </Badge>
                <Title order={2} className="brand-logo gts-army-title" ta="center">
                  {tMgr('layout.noClubAccessTitle')}
                </Title>
                <Text size="sm" ta="center" className="gts-text-muted">
                  {tMgr('layout.noClubAccessDesc', {
                    account: currentUser?.username || currentUser?.email || '',
                  })}
                </Text>
                <Button
                  component={Link}
                  href={`/${locale}`}
                  variant="default"
                  className="gts-btn-primary"
                  fullWidth
                  mt="sm"
                  leftSection={<IconArrowLeft size={16} />}
                >
                  {tMgr('layout.backToDashboardBtn')}
                </Button>
                <Button
                  component={Link}
                  href={`/${locale}/account`}
                  variant="default"
                  className="gts-btn-secondary"
                  fullWidth
                >
                  {tMgr('layout.openAccountBtn')}
                </Button>
                <Button
                  variant="subtle"
                  color="red"
                  size="xs"
                  leftSection={<IconLogout size={14} />}
                  onClick={handleLogout}
                >
                  {tMgr('layout.switchAccountBtn')}
                </Button>
              </Stack>
            </Paper>
          </Container>
        </Center>
      </main>
    );
  }

  // Unlisted Login Portal when genuinely logged out — supports BOTH Discord OAuth and Email/Password
  if (authState === 'unauthenticated') {
    return (
      <main className="gts-club-login-root">
        <AnimatedBackground />
        <Center mih="100vh" px="md" className="gts-relative-layer">
          <Container size={440} w="100%">
            <Paper p="xl" radius="md" className="gts-army-panel gts-panel-header gts-form">
              <Stack align="center" gap={6} mb="lg">
                <div className="gts-club-login-icon">
                  <IconBuildingStore size={32} className="gts-section-icon" />
                </div>
                <Badge variant="outline" className="gts-tier-badge">
                  {tMgr('layout.portalBadge')}
                </Badge>
                <Title order={2} className="brand-logo gts-army-title" ta="center">
                  {tMgr('layout.loginTitle')}
                </Title>
                <Text size="xs" ta="center" className="gts-text-muted">
                  {tMgr('layout.loginSubtitle')}
                </Text>
              </Stack>

              {loginError && (
                <Alert
                  className="gts-alert"
                  data-tone="danger"
                  mb="md"
                  icon={<IconAlertTriangle size={16} />}
                  withCloseButton
                  onClose={() => setLoginError(null)}
                >
                  {loginError}
                </Alert>
              )}

              <Stack gap="sm">
                {!isDemo && (
                  <>
                    <Button
                      variant="default"
                      className="gts-btn-discord"
                      fullWidth
                      leftSection={<IconBrandDiscord size={18} />}
                      onClick={handleDiscordLogin}
                    >
                      {tMgr('layout.loginWithDiscordBtn')}
                    </Button>

                    <Divider label={tMgr('layout.orEmailDivider')} labelPosition="center" className="gts-divider" />
                  </>
                )}

                <form onSubmit={handleClubLogin}>
                  <Stack gap="sm">
                    {pendingMfaToken ? (
                      <>
                        <Text size="xs" className="gts-text-secondary">
                          {tAuth('mfaDescription')}
                        </Text>
                        <TextInput
                          label={tAuth('mfaCodeLabel')}
                          placeholder={tAuth('mfaCodePlaceholder')}
                          leftSection={<IconShieldCheck size={16} />}
                          required
                          autoFocus
                          autoComplete="one-time-code"
                          value={mfaCode}
                          onChange={(e) => setMfaCode(e.currentTarget.value)}
                        />
                        <Button
                          type="submit"
                          variant="default"
                          className="gts-btn-primary"
                          fullWidth
                          mt="sm"
                          loading={loginLoading}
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
                          label={tMgr('layout.emailLabel')}
                          placeholder="store@gametablesync.com"
                          leftSection={<IconMail size={16} />}
                          required
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.currentTarget.value)}
                        />
                        <PasswordInput
                          label={tMgr('layout.passwordLabel')}
                          placeholder="••••••••"
                          leftSection={<IconLock size={16} />}
                          required
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.currentTarget.value)}
                        />
                        <Button
                          type="submit"
                          variant="default"
                          className="gts-btn-primary"
                          fullWidth
                          mt="sm"
                          loading={loginLoading}
                        >
                          {tMgr('layout.openCommandCenterBtn')}
                        </Button>
                      </>
                    )}
                  </Stack>
                </form>

                <Button
                  component={Link}
                  href={`/${locale}`}
                  variant="subtle"
                  size="xs"
                  leftSection={<IconArrowLeft size={14} />}
                >
                  {tMgr('layout.backToDashboardBtn')}
                </Button>
              </Stack>
            </Paper>
          </Container>
        </Center>
      </main>
    );
  }

  const clubsList: ClubShellClubSummary[] = clubRoles.map((r) => ({
    id: r.club_id,
    name: r.club_name,
    slug: r.club_slug,
    tier_label: r.tier_limits?.name || r.tier,
    role_label: r.is_sudo_takeover
      ? 'SUDO'
      : r.is_owner
        ? 'OWNER'
        : r.is_keymaster
          ? 'KEYMASTER'
          : r.role_title || 'STAFF',
  }));

  const activeClubSummary: ClubShellClubSummary | null = clubDetail
    ? {
        id: clubDetail.id,
        name: clubDetail.name,
        slug: clubDetail.slug,
        tier_label: clubDetail.tier_limits?.name || clubDetail.tier,
        role_label: isSudoTakeover
          ? 'SUDO'
          : isOwner
            ? 'OWNER'
            : isKeymaster
              ? 'KEYMASTER'
              : 'STAFF',
      }
    : clubsList.find((c) => c.id === selectedClubId) || null;

  const sudoTakeoverBanner = isSudoTakeover ? (
    <Alert
      className="gts-alert"
      data-tone="warning"
      icon={<IconShieldCheck size={18} />}
      title={tMgr('layout.sudoTakeoverTitle')}
    >
      <Group justify="space-between" align="center" wrap="wrap" gap="sm">
        <Text size="sm">
          {tMgr('layout.sudoTakeoverDesc', {
            club: activeClubSummary?.name || '',
            owner: takeoverOwnerName || '—',
          })}
        </Text>
        <Button
          component={Link}
          href={`/${locale}/sudo-admin/clubs`}
          size="xs"
          variant="default"
          className="gts-btn-ghost"
          leftSection={<IconArrowLeft size={14} />}
        >
          {tMgr('layout.sudoBackToAdminBtn')}
        </Button>
      </Group>
    </Alert>
  ) : undefined;

  return (
    <div className="gts-club-root">
      <AppHeader locale={locale} clubRoles={clubRoles} />
      <AnimatedBackground />

      <ClubShell
        locale={locale}
        activePath={pathname}
        club={activeClubSummary}
        clubs={clubsList}
        onSelectClub={setSelectedClubId}
        docsHref={getDocsPageUrl(locale, 'club-setup')}
        docsLabel={tClubNav('docsGuide')}
        sudoBanner={sudoTakeoverBanner}
        onLogout={handleLogout}
        labels={{
          title: tClubNav('title'),
          overview: tClubNav('overview'),
          publicPage: tClubNav('publicPage'),
          announcements: tAnn('navLabel'),
          events: tClubNav('events'),
          tournaments: tClubNav('tournaments'),
          campaigns: tCamp('navLabel'),
          leagues: tClubNav('leagues'),
          pictures: tClubNav('pictures'),
          banlist: tClubNav('banlist'),
          employees: tClubNav('employees'),
          licenses: tClubNav('licenses'),
          logout: tClubNav('logout'),
          mobileMenuButton: tClubNav('mobileMenuButton'),
          switchClubPlaceholder: tClubNav('switchClubPlaceholder'),
        }}
      >
        {children}
      </ClubShell>
    </div>
  );
}

export default function ClubLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClubManagementProvider>
      <ClubLayoutInner>{children}</ClubLayoutInner>
    </ClubManagementProvider>
  );
}
