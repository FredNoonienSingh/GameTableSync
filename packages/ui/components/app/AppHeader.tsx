'use client';

import { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  Group,
  Box,
  Menu,
  Button,
  UnstyledButton,
  Text,
  ActionIcon,
  Avatar,
  Burger,
  Drawer,
  Stack,
  NavLink,
  Divider,
} from '@mantine/core';
import {
  IconUser,
  IconSwords,
  IconTrophy,
  IconCompass,
  IconChevronDown,
  IconMapPin,
  IconLogin,
  IconLogout,
  IconLockAccess,
  IconLayoutDashboard,
  IconBuildingStore,
  IconBook2,
} from '@tabler/icons-react';
import defaultPureLogo from '../../assets/gametablesync_pure.png';
import { LoginModal } from '@gts/ui';
import { ThemeToggle } from '@gts/ui';
import { LanguageSwitcher } from '@gts/ui';
import { markOnboardingTourPending } from './OnboardingTour';

export interface AppHeaderClubRole {
  club_id: string;
  club_name: string;
  club_slug?: string;
  tier?: string;
  is_owner?: boolean;
  is_keymaster?: boolean;
  role_title?: string;
}

export interface AppHeaderUserSummary {
  id?: string;
  username?: string;
  display_name?: string;
  email?: string;
  avatar_url?: string | null;
  has_active_license?: boolean;
}

export interface AppHeaderLabels {
  dashboard?: string;
  games?: string;
  tournaments?: string;
  competitive?: string;
  narrative?: string;
  locations?: string;
  account?: string;
  clubManagement?: string;
  login?: string;
  logout?: string;
  admin?: string;
  docs?: string;
}

export interface AppHeaderProps {
  logoSrc?: string | { src: string; height: number; width: number };
  locale?: string;
  labels?: AppHeaderLabels;
  /** Optional overrides if controlled via external AuthContext */
  isAuthenticated?: boolean;
  isAdmin?: boolean;
  user?: AppHeaderUserSummary | null;
  clubRoles?: AppHeaderClubRole[];
  onOpenLogin?: () => void;
  onLogout?: () => void;
}

const SUPPORTED_LOCALES = ['en', 'de', 'fr', 'pl'] as const;

const defaultLabelsByLocale: Record<'de' | 'en' | 'fr' | 'pl', Required<AppHeaderLabels>> = {
  de: {
    dashboard: 'Dashboard',
    games: 'Pickup Games',
    tournaments: 'Organized Play',
    competitive: 'Competitive',
    narrative: 'Narrative',
    locations: 'Locations',
    account: 'Benutzerkonto',
    clubManagement: 'Club Management',
    login: 'Anmelden',
    logout: 'Abmelden',
    admin: 'Sudo Admin',
    docs: 'Dokumentation',
  },
  en: {
    dashboard: 'Dashboard',
    games: 'Pickup Games',
    tournaments: 'Organized Play',
    competitive: 'Competitive',
    narrative: 'Narrative',
    locations: 'Locations',
    account: 'Account',
    clubManagement: 'Club Management',
    login: 'Login',
    logout: 'Logout',
    admin: 'Sudo Admin',
    docs: 'Documentation',
  },
  fr: {
    dashboard: 'Tableau de bord',
    games: 'Pickup Games',
    tournaments: 'Organized Play',
    competitive: 'Compétitif',
    narrative: 'Narratif',
    locations: 'Lieux',
    account: 'Mon compte',
    clubManagement: 'Gestion Club',
    login: 'Connexion',
    logout: 'Déconnexion',
    admin: 'Sudo Admin',
    docs: 'Documentation',
  },
  pl: {
    dashboard: 'Panel główny',
    games: 'Gry Pickup',
    tournaments: 'Organized Play',
    competitive: 'Turniejowe',
    narrative: 'Fabularne',
    locations: 'Lokalizacje',
    account: 'Konto',
    clubManagement: 'Zarządzanie klubem',
    login: 'Zaloguj',
    logout: 'Wyloguj',
    admin: 'Sudo Admin',
    docs: 'Dokumentacja',
  },
};

const menuClassNames = {
  dropdown: 'gts-app-menu-dropdown',
  item: 'gts-app-menu-item',
};

export function AppHeader({
  logoSrc = defaultPureLogo,
  locale = 'en',
  labels,
  isAuthenticated,
  isAdmin,
  user: externalUser,
  clubRoles,
  onOpenLogin,
  onLogout,
}: AppHeaderProps) {
  const [imgError, setImgError] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const pathname = usePathname();

  const resolvedLocale = (SUPPORTED_LOCALES.includes(locale as any) ? locale : 'en') as 'de' | 'en' | 'fr' | 'pl';
  const baseDefaults = defaultLabelsByLocale[resolvedLocale];

  const [localToken, setLocalToken] = useState<string | null>(null);
  const [localAdmin, setLocalAdmin] = useState(false);
  const [localUser, setLocalUser] = useState<AppHeaderUserSummary | null>(null);
  const [localClubRoles, setLocalClubRoles] = useState<AppHeaderClubRole[]>([]);
  const [modalOpened, setModalOpened] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  useEffect(() => {
    const syncHeaderState = () => {
      const token = localStorage.getItem('token');
      setLocalToken(token);
      setLocalAdmin(
        localStorage.getItem('is_admin') === 'true' ||
          localStorage.getItem('is_app_admin') === 'true' ||
          localStorage.getItem('is_salesman') === 'true'
      );

      const rawUser = localStorage.getItem('gts_user');
      if (rawUser) {
        try {
          setLocalUser(JSON.parse(rawUser));
        } catch {
          setLocalUser(null);
        }
      } else {
        setLocalUser(null);
      }

      const rawRoles = localStorage.getItem('gts_club_roles');
      if (rawRoles) {
        try {
          setLocalClubRoles(JSON.parse(rawRoles));
        } catch {
          setLocalClubRoles([]);
        }
      } else {
        setLocalClubRoles([]);
      }

      if (token) {
        fetch('/api/account/me', {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data?.user) {
              setLocalUser(data.user);
              localStorage.setItem('gts_user', JSON.stringify(data.user));
              if (data.user.is_salesman) {
                localStorage.setItem('is_salesman', 'true');
                setLocalAdmin(true);
              }
            }
            if (data?.club_roles && Array.isArray(data.club_roles)) {
              setLocalClubRoles(data.club_roles);
              localStorage.setItem('gts_club_roles', JSON.stringify(data.club_roles));
            }
          })
          .catch(() => {});
      }
    };

    syncHeaderState();
    window.addEventListener('gts-user-updated', syncHeaderState);
    return () => {
      window.removeEventListener('gts-user-updated', syncHeaderState);
    };
  }, []);

  const loggedIn = isAuthenticated !== undefined ? isAuthenticated : Boolean(localToken);
  const adminUser = isAdmin !== undefined ? isAdmin : localAdmin;
  const activeUser = externalUser !== undefined ? externalUser : localUser;
  const activeClubRoles = clubRoles !== undefined ? clubRoles : localClubRoles;
  const hasClubManagement =
    activeClubRoles.length > 0 || Boolean(activeUser?.has_active_license);

  const userDisplayName = activeUser?.username || activeUser?.display_name || '';
  const userAvatarUrl = activeUser?.avatar_url || null;
  const userInitials = userDisplayName ? userDisplayName.slice(0, 2).toUpperCase() : '';

  const intl = useTranslations();
  const tr = (key: string, fallback: string) => (intl.has(key as any) ? intl(key as any) : fallback);
  const intlLabels: Required<AppHeaderLabels> = {
    dashboard: tr('App.nav.dashboard', baseDefaults.dashboard),
    games: tr('App.nav.pickupGames', tr('App.nav.gameFinder', baseDefaults.games)),
    tournaments: tr('App.nav.organizedPlay', tr('App.nav.tournaments', baseDefaults.tournaments)),
    competitive: tr('App.nav.competitive', baseDefaults.competitive),
    narrative: tr('App.nav.narrative', baseDefaults.narrative),
    locations: tr('App.nav.locations', baseDefaults.locations),
    account: tr('App.nav.account', baseDefaults.account),
    clubManagement: tr('App.nav.clubManagement', baseDefaults.clubManagement),
    login: tr('App.nav.login', baseDefaults.login),
    logout: tr('App.nav.logout', baseDefaults.logout),
    admin: tr('App.nav.admin', baseDefaults.admin),
    docs: tr('App.nav.docs', baseDefaults.docs),
  };
  const t = { ...intlLabels, ...labels };
  const p = (path: string) => `/${resolvedLocale}${path === '/' ? '' : path}`;
  const landingBaseUrl = (
    process.env.NEXT_PUBLIC_LANDING_URL || 'https://gametablesync.com'
  ).replace(/\/+$/, '');
  const docsUrl = `${landingBaseUrl}/${resolvedLocale}/documentation`;

  const currentPath = (pathname || '').replace(/\/$/, '');
  const isActive = (path: string) => {
    const target = p(path).replace(/\/$/, '');
    return path === '/'
      ? currentPath === target
      : currentPath === target || currentPath.startsWith(`${target}/`);
  };

  const tournamentsMenuActive = isActive('/tournaments') || isActive('/campaigns');

  const allNavItems = [
    { key: 'dashboard', href: p('/'), label: t.dashboard, icon: <IconLayoutDashboard size={16} />, active: isActive('/'), public: true },
    { key: 'games', href: p('/games'), label: t.games, icon: <IconSwords size={16} />, active: isActive('/games'), public: false },
    { key: 'tournaments', href: p('/tournaments'), label: t.tournaments, icon: <IconTrophy size={16} />, active: tournamentsMenuActive, public: false, isMenu: true },
    { key: 'locations', href: p('/locations'), label: t.locations, icon: <IconMapPin size={16} />, active: isActive('/locations'), public: true },
  ];
  const navItems = loggedIn ? allNavItems : allNavItems.filter((item) => item.public);

  const closeMobile = () => setMobileDrawerOpen(false);

  const handleTriggerLogin = () => {
    closeMobile();
    if (onOpenLogin) {
      onOpenLogin();
    } else {
      setAuthError(null);
      setAuthSuccess(null);
      setModalOpened(true);
    }
  };

  const handleTriggerLogout = () => {
    closeMobile();
    if (onLogout) {
      onLogout();
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('access_token');
      localStorage.removeItem('gts_token');
      localStorage.removeItem('is_admin');
      localStorage.removeItem('is_app_admin');
      localStorage.removeItem('is_salesman');
      localStorage.removeItem('gts_user');
      localStorage.removeItem('gts_club_roles');
      setLocalToken(null);
      setLocalAdmin(false);
      setLocalUser(null);
      setLocalClubRoles([]);
      window.dispatchEvent(new Event('gts-user-updated'));
      window.location.assign(`/${resolvedLocale}`);
    }
  };

  const handleLoginSubmit = async (payload: { email: string; password: string }) => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthSuccess(null);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.msg || tr('Auth.loginFailed', 'loginFailed'));
        return;
      }
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('is_admin', String(Boolean(data.is_app_admin)));
      if (data.user) {
        localStorage.setItem('gts_user', JSON.stringify(data.user));
        setLocalUser(data.user);
      }
      if (Array.isArray(data.club_roles)) {
        localStorage.setItem('gts_club_roles', JSON.stringify(data.club_roles));
        setLocalClubRoles(data.club_roles);
      }
      setLocalToken(data.access_token);
      setLocalAdmin(Boolean(data.is_app_admin));
      setModalOpened(false);
      window.location.reload();
    } catch {
      setAuthError(tr('Auth.serverUnreachable', 'serverUnreachable'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegisterSubmit = async (payload: {
    username: string;
    email: string;
    password: string;
    discord_account: string | null;
  }) => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthSuccess(null);
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.msg || tr('Auth.registerFailed', 'registerFailed'));
        return;
      }
      setAuthSuccess(data.msg || tr('Auth.registerSuccess', 'registerSuccess'));
      markOnboardingTourPending();
      await handleLoginSubmit({ email: payload.email, password: payload.password });
    } catch {
      setAuthError(tr('Auth.serverUnreachable', 'serverUnreachable'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRequestPasswordReset = async (payload: { email: string; locale: string }) => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthSuccess(null);
    try {
      const res = await fetch('/api/auth/password-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.msg || tr('Auth.resetRequestFailed', 'resetRequestFailed'));
        return false;
      }
      setAuthSuccess(data.msg || tr('Auth.resetRequestSuccess', 'resetRequestSuccess'));
      return true;
    } catch {
      setAuthError(tr('Auth.serverUnreachable', 'serverUnreachable'));
      return false;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleConfirmPasswordReset = async (payload: {
    token: string;
    new_password: string;
  }) => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthSuccess(null);
    try {
      const res = await fetch('/api/auth/password-reset/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.msg || tr('Auth.resetConfirmFailed', 'resetConfirmFailed'));
        return false;
      }
      setAuthSuccess(data.msg || tr('Auth.resetConfirmSuccess', 'resetConfirmSuccess'));
      return true;
    } catch {
      setAuthError(tr('Auth.serverUnreachable', 'serverUnreachable'));
      return false;
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <>
      <Box component="header" className="gts-app-navbar">
        <Group justify="space-between" h="100%" px={{ base: 'md', lg: 'xl' }} wrap="nowrap">
          {/* LEFT: Brand + Clean Landing-Style Nav Links */}
          <Group gap="xl" wrap="nowrap">
            <Link href={p('/')} className="gts-app-header-brand-link">
              <Group gap="sm" wrap="nowrap">
                {logoSrc && !imgError && (
                  <Image
                    src={logoSrc}
                    alt="GameTableSync"
                    width={32}
                    height={32}
                    className="gts-app-header-logo"
                    onError={() => setImgError(true)}
                    priority
                  />
                )}
                <Text className="brand-logo gts-app-header-title" size="sm">
                  GameTableSync
                </Text>
              </Group>
            </Link>

            <Group gap="lg" visibleFrom="sm" wrap="nowrap" component="nav">
              {navItems.map((item) =>
                item.isMenu ? (
                  <Menu
                    key={item.key}
                    shadow="md"
                    width={210}
                    position="bottom-start"
                    offset={12}
                    zIndex={1100}
                    withinPortal
                    floatingStrategy="fixed"
                    transitionProps={{ transition: 'fade', duration: 120 }}
                    classNames={menuClassNames}
                  >
                    <Menu.Target>
                      <UnstyledButton
                        className="gts-nav-link gts-nav-menu-btn"
                        data-tour={`nav-${item.key}`}
                        data-active={item.active ? 'true' : undefined}
                        c={item.active ? 'brandBlue.4' : undefined}
                        fw={item.active ? 700 : undefined}
                      >
                        <span>{item.label}</span>
                        <IconChevronDown size={14} />
                      </UnstyledButton>
                    </Menu.Target>
                    <Menu.Dropdown>
                      <Menu.Item
                        component={Link}
                        href={p('/tournaments')}
                        leftSection={<IconTrophy size={16} className="gts-text-accent" />}
                      >
                        {t.competitive}
                      </Menu.Item>
                      <Menu.Item
                        component={Link}
                        href={p('/campaigns')}
                        leftSection={<IconCompass size={16} className="gts-text-primary" />}
                      >
                        {t.narrative}
                      </Menu.Item>
                    </Menu.Dropdown>
                  </Menu>
                ) : (
                  <UnstyledButton
                    key={item.key}
                    component={Link}
                    href={item.href}
                    className="gts-nav-link"
                    data-tour={`nav-${item.key}`}
                    data-active={item.active ? 'true' : undefined}
                    aria-current={item.active ? 'page' : undefined}
                    c={item.active ? 'brandBlue.4' : undefined}
                    fw={item.active ? 700 : undefined}
                  >
                    {item.label}
                  </UnstyledButton>
                )
              )}
            </Group>
          </Group>

          {/* RIGHT: Shared LanguageSwitcher + ThemeToggle + Auth Button / Avatar Menu + Mobile Burger */}
          <Group gap="sm" wrap="nowrap">
            <Suspense fallback={null}>
              <LanguageSwitcher />
            </Suspense>

            <ThemeToggle />

            {loggedIn ? (
              <Menu
                shadow="md"
                width={230}
                position="bottom-end"
                offset={12}
                zIndex={1100}
                withinPortal
                floatingStrategy="fixed"
                transitionProps={{ transition: 'fade', duration: 120 }}
                classNames={menuClassNames}
              >
                <Menu.Target>
                  <ActionIcon
                    variant="default"
                    size="lg"
                    radius="md"
                    p={0}
                    className="gts-theme-toggle-btn"
                    data-tour="nav-account"
                    title={userDisplayName ? `${userDisplayName} (${t.account})` : t.account}
                    aria-label={t.account}
                  >
                    {userAvatarUrl ? (
                      <Avatar
                        src={userAvatarUrl}
                        alt={userDisplayName || t.account}
                        size={32}
                        radius="md"
                      />
                    ) : userInitials ? (
                      <Avatar size={32} radius="md" className="gts-logo-fallback">
                        {userInitials}
                      </Avatar>
                    ) : (
                      <IconUser size={18} />
                    )}
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  {userDisplayName && (
                    <>
                      <Menu.Label>
                        <Group gap="xs" wrap="nowrap">
                          <Avatar
                            src={userAvatarUrl}
                            alt={userDisplayName}
                            size={26}
                            radius="sm"
                            className={userAvatarUrl ? 'gts-logo-frame' : 'gts-logo-fallback'}
                          >
                            {userInitials}
                          </Avatar>
                          <Box className="gts-grow">
                            <Text size="xs" fw={700} className="gts-text-heading" truncate="end">
                              {userDisplayName}
                            </Text>
                            {activeUser?.email && (
                              <Text size="xs" className="gts-text-muted" truncate="end">
                                {activeUser.email}
                              </Text>
                            )}
                          </Box>
                        </Group>
                      </Menu.Label>
                      <Menu.Divider />
                    </>
                  )}
                  <Menu.Item
                    component={Link}
                    href={p('/account')}
                    leftSection={<IconUser size={16} className="gts-text-primary" />}
                  >
                    {t.account}
                  </Menu.Item>
                  {hasClubManagement && (
                    <Menu.Item
                      component={Link}
                      href={p('/club')}
                      leftSection={<IconBuildingStore size={16} className="gts-text-accent" />}
                    >
                      {t.clubManagement}
                    </Menu.Item>
                  )}
                  {activeClubRoles.length > 0 && (
                    <Menu.Item
                      component={Link}
                      href={p('/staff')}
                      leftSection={<IconLayoutDashboard size={16} className="gts-text-primary" />}
                    >
                      {tr('Staff.navLabel', 'Staff Portal')}
                    </Menu.Item>
                  )}
                  {adminUser && (
                    <Menu.Item
                      component={Link}
                      href={p('/sudo-admin')}
                      leftSection={<IconLockAccess size={16} className="gts-text-gold" />}
                    >
                      {t.admin}
                    </Menu.Item>
                  )}
                  <Menu.Item
                    component="a"
                    href={docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    leftSection={<IconBook2 size={16} className="gts-text-accent" />}
                  >
                    {t.docs}
                  </Menu.Item>
                  <Menu.Divider />
                  <Menu.Item
                    className="gts-app-menu-item-danger"
                    leftSection={<IconLogout size={16} />}
                    onClick={handleTriggerLogout}
                  >
                    {t.logout}
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>
            ) : (
              <Button
                variant="outline"
                color="brandBlue.5"
                radius="md"
                onClick={handleTriggerLogin}
              >
                {t.login}
              </Button>
            )}

            <Burger
              opened={mobileDrawerOpen}
              onClick={() => setMobileDrawerOpen((o) => !o)}
              hiddenFrom="sm"
              size="sm"
              color="var(--gts-text-secondary)"
              aria-label="Navigation"
            />
          </Group>
        </Group>
      </Box>

      {/* MOBILE NAVIGATION DRAWER */}
      <Drawer
        opened={mobileDrawerOpen}
        onClose={closeMobile}
        position="right"
        size="290px"
        padding="md"
        title={
          <Text className="brand-logo" fw={700} size="sm">
            GAMETABLESYNC
          </Text>
        }
        hiddenFrom="sm"
        zIndex={1150}
        classNames={{
          content: 'gts-modal-content',
          header: 'gts-modal-header',
          title: 'gts-modal-title',
          close: 'gts-modal-close',
        }}
      >
        <Stack gap="xs">
          {loggedIn && userDisplayName && (
            <>
              <Group gap="sm" px="xs" py={4} wrap="nowrap">
                <Avatar
                  src={userAvatarUrl}
                  alt={userDisplayName}
                  size={36}
                  radius="md"
                  className={userAvatarUrl ? 'gts-logo-frame' : 'gts-logo-fallback'}
                >
                  {userInitials}
                </Avatar>
                <Box className="gts-grow">
                  <Text size="sm" fw={700} className="gts-text-heading" truncate="end">
                    {userDisplayName}
                  </Text>
                  {activeUser?.email && (
                    <Text size="xs" className="gts-text-muted" truncate="end">
                      {activeUser.email}
                    </Text>
                  )}
                </Box>
              </Group>
              <Divider my="xs" className="gts-divider" />
            </>
          )}

          {navItems.map((item) =>
            item.isMenu ? (
              <NavLink
                key={item.key}
                label={item.label}
                leftSection={item.icon}
                defaultOpened
                variant="light"
                className="gts-shell-navlink"
              >
                <Stack gap="xs" py={4}>
                  <Button
                    component={Link}
                    href={p('/tournaments')}
                    variant="default"
                    size="xs"
                    fullWidth
                    className={isActive('/tournaments') ? 'gts-btn-primary' : 'gts-btn-secondary'}
                    leftSection={<IconTrophy size={14} />}
                    onClick={closeMobile}
                  >
                    {t.competitive}
                  </Button>
                  <Button
                    component={Link}
                    href={p('/campaigns')}
                    variant="default"
                    size="xs"
                    fullWidth
                    className={isActive('/campaigns') ? 'gts-btn-primary' : 'gts-btn-secondary'}
                    leftSection={<IconCompass size={14} />}
                    onClick={closeMobile}
                  >
                    {t.narrative}
                  </Button>
                </Stack>
              </NavLink>
            ) : (
              <NavLink
                key={item.key}
                component={Link}
                href={item.href}
                label={item.label}
                leftSection={item.icon}
                active={item.active}
                onClick={closeMobile}
                variant="light"
                className="gts-shell-navlink"
              />
            )
          )}

          <Divider my="sm" className="gts-divider" />

          <NavLink
            component="a"
            href={docsUrl}
            target="_blank"
            rel="noopener noreferrer"
            label={t.docs}
            leftSection={<IconBook2 size={18} className="gts-text-accent" />}
            onClick={closeMobile}
          />

          {loggedIn ? (
            <>
              <NavLink
                component={Link}
                href={p('/account')}
                label={t.account}
                leftSection={<IconUser size={18} className="gts-text-primary" />}
                onClick={closeMobile}
              />
              {hasClubManagement && (
                <NavLink
                  component={Link}
                  href={p('/club')}
                  label={t.clubManagement}
                  leftSection={<IconBuildingStore size={18} className="gts-text-accent" />}
                  onClick={closeMobile}
                />
              )}
              {activeClubRoles.length > 0 && (
                <NavLink
                  component={Link}
                  href={p('/staff')}
                  label={tr('Staff.navLabel', 'Staff Portal')}
                  leftSection={<IconLayoutDashboard size={18} className="gts-text-primary" />}
                  onClick={closeMobile}
                />
              )}
              {adminUser && (
                <NavLink
                  component={Link}
                  href={p('/sudo-admin')}
                  label={t.admin}
                  leftSection={<IconLockAccess size={18} className="gts-text-gold" />}
                  onClick={closeMobile}
                />
              )}
              <Button
                variant="default"
                className="gts-btn-danger"
                fullWidth
                mt="xs"
                leftSection={<IconLogout size={16} />}
                onClick={handleTriggerLogout}
              >
                {t.logout}
              </Button>
            </>
          ) : (
            <Button
              variant="outline"
              color="brandBlue.5"
              fullWidth
              radius="md"
              leftSection={<IconLogin size={16} />}
              onClick={handleTriggerLogin}
            >
              {t.login}
            </Button>
          )}
        </Stack>
      </Drawer>

      {/* EMBEDDED LOGIN MODAL */}
      <LoginModal
        opened={modalOpened}
        onClose={() => setModalOpened(false)}
        onLogin={handleLoginSubmit}
        onRegister={handleRegisterSubmit}
        onRequestPasswordReset={handleRequestPasswordReset}
        onConfirmPasswordReset={handleConfirmPasswordReset}
        onClearFeedback={() => {
          setAuthError(null);
          setAuthSuccess(null);
        }}
        locale={resolvedLocale}
        isLoading={authLoading}
        errorMsg={authError}
        successMsg={authSuccess}
      />
    </>
  );
} 