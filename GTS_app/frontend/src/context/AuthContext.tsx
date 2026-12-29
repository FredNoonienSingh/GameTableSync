'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  LoginModal,
  isDemoHost,
  isPreLaunch,
  markOnboardingTourPending,
  type AuthModalMode,
} from '@gts/ui';

function stripLocalePrefix(pathname: string): string {
  const cleaned = (pathname || '/').replace(/^\/(de|en|fr|pl)(?=\/|$)/, '');
  return cleaned || '/';
}

function isProtectedAppPath(pathname: string): boolean {
  const path = stripLocalePrefix(pathname);

  // Allow direct shared links to public detail pages (tournaments, campaigns, pickup matches)
  // so recipients opening a shared link can preview the event before signing in to join.
  if (path.startsWith('/games/match/')) return false;
  const publicCollectionSubpages = new Set(['live', 'archive', 'mine']);
  const tourneyMatch = path.match(/^\/tournaments\/([^/]+)$/);
  if (tourneyMatch && !publicCollectionSubpages.has(tourneyMatch[1])) return false;
  const campMatch = path.match(/^\/campaigns\/([^/]+)$/);
  if (campMatch && !publicCollectionSubpages.has(campMatch[1])) return false;

  const protectedPrefixes = [
    '/account',
    '/games',
    '/tournaments',
    '/campaigns',
    '/deckbuilder',
    '/rpg-builder',
    '/necromunda',
    '/wargaming-campaign',
    '/catalog',
    '/dashboard',
    '/staff',
  ];
  return protectedPrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  discord_id?: string | null;
  discord_account?: string | null;
  avatar_url?: string | null;
}

interface AuthContextType {
  token: string | null;
  user: AuthUser | null;
  isAdmin: boolean;
  loginOpened: boolean;
  openLogin: () => void;
  openResetPassword: (token?: string) => void;
  closeLogin: () => void;
  login: (token: string, isAdmin: boolean, user?: AuthUser | null) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const locale = useLocale();
  const pathname = usePathname() || `/${locale}`;
  const router = useRouter();
  const tAuth = useTranslations('Auth');

  const [authReady, setAuthReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loginOpened, setLoginOpened] = useState(false);
  const [modalMode, setModalMode] = useState<AuthModalMode>('login');
  const [resetToken, setResetToken] = useState('');
  const [pendingMfaToken, setPendingMfaToken] = useState<string | null>(null);

  // Modal request state
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const readStoredAuth = () => {
      const savedToken = localStorage.getItem('token');
      const savedAdmin = localStorage.getItem('is_admin') === 'true';
      const savedUser = localStorage.getItem('gts_user');
      setToken(savedToken);
      setIsAdmin(savedAdmin);
      if (savedUser) {
        try {
          setUser(JSON.parse(savedUser));
        } catch {
          setUser(null);
        }
      } else {
        setUser(null);
      }
      return savedToken;
    };

    const syncAuth = () => {
      readStoredAuth();
      setAuthReady(true);
    };

    const initAuth = async () => {
      const savedToken = readStoredAuth();
      const manualLogout =
        typeof window !== 'undefined' &&
        window.sessionStorage.getItem('gts_demo_manual_logout') === '1';

      if (!savedToken && isDemoHost() && isPreLaunch() && !manualLogout) {
        try {
          const res = await fetch('/api/auth/demo-session', { method: 'POST' });
          if (res.ok && !cancelled) {
            const data = await res.json();
            if (data?.access_token) {
              localStorage.setItem('token', data.access_token);
              localStorage.setItem('is_admin', String(Boolean(data.is_app_admin)));
              if (data.user) {
                localStorage.setItem('gts_user', JSON.stringify(data.user));
                setUser(data.user);
              }
              if (Array.isArray(data.club_roles)) {
                localStorage.setItem('gts_club_roles', JSON.stringify(data.club_roles));
              }
              setToken(data.access_token);
              setIsAdmin(Boolean(data.is_app_admin));
              window.dispatchEvent(new Event('gts-user-updated'));
            }
          }
        } catch {
          // Fall through cleanly if demo-session endpoint is unavailable
        }
      }

      if (!cancelled) {
        setAuthReady(true);
      }
    };

    void initAuth();
    window.addEventListener('gts-user-updated', syncAuth);
    return () => {
      cancelled = true;
      window.removeEventListener('gts-user-updated', syncAuth);
    };
  }, []);

  const routeAllowedWhenLoggedOut = !isProtectedAppPath(pathname);

  useEffect(() => {
    if (!authReady) return;
    if (!token && !routeAllowedWhenLoggedOut) {
      router.replace(`/${locale}`);
      setModalMode('login');
      setLoginOpened(true);
    }
  }, [authReady, token, routeAllowedWhenLoggedOut, router, locale]);

  const clearFeedback = useCallback(() => {
    setErrorMsg(null);
    setSuccessMsg(null);
  }, []);

  const openLogin = useCallback(() => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setModalMode('login');
    setResetToken('');
    setLoginOpened(true);
  }, []);

  const openResetPassword = useCallback((initialToken?: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setModalMode('reset');
    setResetToken(initialToken || '');
    setLoginOpened(true);
  }, []);

  const closeLogin = useCallback(() => {
    setLoginOpened(false);
    setErrorMsg(null);
    setSuccessMsg(null);
    setModalMode('login');
    setResetToken('');
    setPendingMfaToken(null);
  }, []);

  const login = (
    newToken: string,
    newIsAdmin: boolean,
    newUser?: AuthUser | null,
    clubRoles?: unknown[],
    newIsSalesman?: boolean
  ) => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem('gts_demo_manual_logout');
    }
    localStorage.setItem('token', newToken);
    localStorage.setItem('access_token', newToken);
    localStorage.setItem('is_admin', String(newIsAdmin));
    localStorage.setItem('is_app_admin', String(newIsAdmin));
    if (typeof newIsSalesman === 'boolean') {
      localStorage.setItem('is_salesman', String(newIsSalesman));
    }
    if (newUser) {
      localStorage.setItem('gts_user', JSON.stringify(newUser));
      setUser(newUser);
    }
    if (Array.isArray(clubRoles)) {
      localStorage.setItem('gts_club_roles', JSON.stringify(clubRoles));
    }
    setToken(newToken);
    setIsAdmin(newIsAdmin);
    setPendingMfaToken(null);
    setLoginOpened(false);
    window.location.reload();
  };

  const logout = () => {
    if (typeof window !== 'undefined' && isDemoHost()) {
      window.sessionStorage.setItem('gts_demo_manual_logout', '1');
    }
    localStorage.removeItem('token');
    localStorage.removeItem('access_token');
    localStorage.removeItem('gts_token');
    localStorage.removeItem('is_admin');
    localStorage.removeItem('is_app_admin');
    localStorage.removeItem('is_salesman');
    localStorage.removeItem('gts_user');
    localStorage.removeItem('gts_club_roles');
    setToken(null);
    setUser(null);
    setIsAdmin(false);
    window.dispatchEvent(new Event('gts-user-updated'));
    window.location.assign(`/${locale}`);
  };

  const handleApiLogin = async (payload: { email: string; password: string }) => {
    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.msg || tAuth('loginFailed'));
        return;
      }
      if (data.requires_2fa && data.mfa_token) {
        setPendingMfaToken(String(data.mfa_token));
        setModalMode('mfa');
        return;
      }
      login(
        data.access_token,
        Boolean(data.is_app_admin),
        data.user || null,
        data.club_roles,
        Boolean(data.is_salesman)
      );
    } catch {
      setErrorMsg(tAuth('serverUnreachable'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify2FA = async (code: string) => {
    if (!pendingMfaToken) return;
    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/login/2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mfa_token: pendingMfaToken, code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.msg || tAuth('loginFailed'));
        return;
      }
      login(
        data.access_token,
        Boolean(data.is_app_admin),
        data.user || null,
        data.club_roles,
        Boolean(data.is_salesman)
      );
    } catch {
      setErrorMsg(tAuth('serverUnreachable'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleApiRegister = async (payload: {
    username: string;
    email: string;
    password: string;
    discord_account: string | null;
  }) => {
    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.msg || tAuth('registerFailed'));
        return;
      }
      setSuccessMsg(data.msg || tAuth('registerSuccess'));
      markOnboardingTourPending();
      await handleApiLogin({ email: payload.email, password: payload.password });
    } catch {
      setErrorMsg(tAuth('serverUnreachable'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestPasswordReset = async (payload: { email: string; locale: string }) => {
    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/auth/password-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.msg || tAuth('resetRequestFailed'));
        return false;
      }
      setSuccessMsg(data.msg || tAuth('resetRequestSuccess'));
      return true;
    } catch {
      setErrorMsg(tAuth('serverUnreachable'));
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmPasswordReset = async (payload: {
    token: string;
    new_password: string;
  }) => {
    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/auth/password-reset/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.msg || tAuth('resetConfirmFailed'));
        return false;
      }
      setSuccessMsg(data.msg || tAuth('resetConfirmSuccess'));
      return true;
    } catch {
      setErrorMsg(tAuth('serverUnreachable'));
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAdmin,
        loginOpened,
        openLogin,
        openResetPassword,
        closeLogin,
        login,
        logout,
      }}
    >
      {routeAllowedWhenLoggedOut || (authReady && Boolean(token)) ? children : null}
      <LoginModal
        opened={loginOpened}
        onClose={closeLogin}
        onLogin={handleApiLogin}
        onRegister={handleApiRegister}
        onRequestPasswordReset={handleRequestPasswordReset}
        onConfirmPasswordReset={handleConfirmPasswordReset}
        onVerify2FA={handleVerify2FA}
        onCancel2FA={() => {
          setPendingMfaToken(null);
          setModalMode('login');
          setErrorMsg(null);
        }}
        onClearFeedback={clearFeedback}
        initialMode={modalMode}
        initialResetToken={resetToken}
        locale={locale}
        isLoading={isLoading}
        errorMsg={errorMsg}
        successMsg={successMsg}
      />
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
