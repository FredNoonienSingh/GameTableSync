'use client';

import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Modal, Stack, Text, TextInput, PasswordInput, Button, Divider, Box } from '@mantine/core';
import {
  IconShieldLock,
  IconUserPlus,
  IconBrandDiscord,
  IconMailForward,
  IconKey,
} from '@tabler/icons-react';
import { useIsDemoInstance } from '../../utils/platform';

export type AuthModalMode = 'login' | 'register' | 'forgot' | 'reset' | 'mfa';

export interface LoginModalLabels {
  loginTitle: string;
  registerTitle: string;
  forgotTitle: string;
  resetTitle: string;
  mfaTitle: string;
  mfaDescription: string;
  mfaCodeLabel: string;
  mfaCodePlaceholder: string;
  mfaSubmit: string;
  usernameLabel: string;
  usernamePlaceholder: string;
  discordLabel: string;
  discordPlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  passwordConfirmLabel: string;
  newPasswordLabel: string;
  newPasswordConfirmLabel: string;
  resetTokenLabel: string;
  resetTokenPlaceholder: string;
  forgotPasswordLink: string;
  forgotDescription: string;
  resetDescription: string;
  loginSubmit: string;
  registerSubmit: string;
  forgotSubmit: string;
  resetSubmit: string;
  orDivider: string;
  discordLogin: string;
  hasAccountLogin: string;
  noAccountRegister: string;
  haveResetToken: string;
  backToLogin: string;
  passwordMismatch: string;
  passwordTooShort: string;
  resetTokenRequired: string;
}

export interface LoginModalProps {
  opened: boolean;
  onClose: () => void;
  onLogin: (payload: { email: string; password: string }) => void;
  onRegister: (payload: {
    username: string;
    email: string;
    password: string;
    discord_account: string | null;
  }) => void;
  onRequestPasswordReset?: (payload: { email: string; locale: string }) => Promise<boolean> | void;
  onConfirmPasswordReset?: (payload: {
    token: string;
    new_password: string;
  }) => Promise<boolean> | void;
  onVerify2FA?: (code: string) => Promise<void> | void;
  onCancel2FA?: () => void;
  onClearFeedback?: () => void;
  onDiscordLogin?: () => void;
  initialMode?: AuthModalMode;
  initialResetToken?: string;
  locale?: string;
  labels?: Partial<LoginModalLabels>;
  isLoading?: boolean;
  errorMsg?: string | null;
  successMsg?: string | null;
}

const SUPPORTED_LOCALES = ['de', 'en', 'fr', 'pl'] as const;

const inputClassNames = {
  input: 'gts-input-field',
  label: 'gts-input-label',
};

export function LoginModal({
  opened,
  onClose,
  onLogin,
  onRegister,
  onRequestPasswordReset,
  onConfirmPasswordReset,
  onVerify2FA,
  onCancel2FA,
  onClearFeedback,
  onDiscordLogin,
  initialMode = 'login',
  initialResetToken = '',
  locale,
  labels,
  isLoading,
  errorMsg,
  successMsg,
}: LoginModalProps) {
  const intl = useTranslations();

  const t = (key: keyof LoginModalLabels): string => {
    if (labels?.[key]) return labels[key] as string;
    const appKey = `Auth.${key}`;
    if (intl.has(appKey as never)) return intl(appKey as never);
    const commonKey = `Common.Auth.${key}`;
    if (intl.has(commonKey as never)) return intl(commonKey as never);
    return key;
  };

  const isDemo = useIsDemoInstance();
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [discordAccount, setDiscordAccount] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [resetToken, setResetToken] = useState(initialResetToken);
  const [mfaCode, setMfaCode] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (opened) {
      setMode(initialMode);
      setResetToken(initialResetToken || '');
      setMfaCode('');
      setLocalError('');
    }
  }, [opened, initialMode, initialResetToken]);

  const resolveLocale = (): string => {
    if (locale && SUPPORTED_LOCALES.includes(locale as (typeof SUPPORTED_LOCALES)[number])) {
      return locale;
    }
    const pathSegment =
      typeof window !== 'undefined' ? window.location.pathname.split('/')[1] : '';
    if (SUPPORTED_LOCALES.includes(pathSegment as (typeof SUPPORTED_LOCALES)[number])) {
      return pathSegment;
    }
    return 'de';
  };

  const switchMode = (nextMode: AuthModalMode) => {
    setMode(nextMode);
    setLocalError('');
    setPassword('');
    setPasswordConfirm('');
    onClearFeedback?.();
  };

  const handleModalClose = () => {
    onClose();
    setTimeout(() => {
      setMode('login');
      setLocalError('');
      setPassword('');
      setPasswordConfirm('');
      setResetToken('');
    }, 200);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');

    if (mode === 'register') {
      if (password.length < 8) {
        setLocalError(t('passwordTooShort'));
        return;
      }
      if (password !== passwordConfirm) {
        setLocalError(t('passwordMismatch'));
        return;
      }
      onRegister({
        username,
        email,
        password,
        discord_account: discordAccount.trim() || null,
      });
      return;
    }

    if (mode === 'forgot') {
      if (onRequestPasswordReset) {
        await onRequestPasswordReset({ email, locale: resolveLocale() });
      }
      return;
    }

    if (mode === 'reset') {
      const cleanToken = resetToken.trim();
      if (!cleanToken) {
        setLocalError(t('resetTokenRequired'));
        return;
      }
      if (password.length < 8) {
        setLocalError(t('passwordTooShort'));
        return;
      }
      if (password !== passwordConfirm) {
        setLocalError(t('passwordMismatch'));
        return;
      }
      if (onConfirmPasswordReset) {
        const ok = await onConfirmPasswordReset({
          token: cleanToken,
          new_password: password,
        });
        if (ok) {
          setPassword('');
          setPasswordConfirm('');
          setResetToken('');
          setMode('login');
        }
      }
      return;
    }

    if (mode === 'mfa') {
      if (onVerify2FA && mfaCode.trim()) {
        await onVerify2FA(mfaCode.trim());
      }
      return;
    }

    onLogin({ email, password });
  };

  const handleDiscordClick = () => {
    if (onDiscordLogin) {
      onDiscordLogin();
      return;
    }
    window.location.href = `/api/auth/discord/login?locale=${encodeURIComponent(resolveLocale())}`;
  };

  const displayError = localError || errorMsg;

  const modalTitle =
    mode === 'mfa'
      ? t('mfaTitle')
      : mode === 'register'
        ? t('registerTitle')
        : mode === 'forgot'
          ? t('forgotTitle')
          : mode === 'reset'
            ? t('resetTitle')
            : t('loginTitle');

  const submitLabel =
    mode === 'mfa'
      ? t('mfaSubmit')
      : mode === 'register'
        ? t('registerSubmit')
        : mode === 'forgot'
          ? t('forgotSubmit')
          : mode === 'reset'
            ? t('resetSubmit')
            : t('loginSubmit');

  const submitIcon =
    mode === 'register' ? (
      <IconUserPlus size={18} />
    ) : mode === 'forgot' ? (
      <IconMailForward size={18} />
    ) : mode === 'reset' ? (
      <IconKey size={18} />
    ) : (
      <IconShieldLock size={18} />
    );

  return (
    <Modal
      opened={opened}
      onClose={handleModalClose}
      title={modalTitle}
      centered
      zIndex={1200}
      classNames={{
        content: 'gts-modal-content',
        header: 'gts-modal-header',
        title: 'gts-modal-title',
        close: 'gts-modal-close',
      }}
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="md" pt="sm">
          {displayError && (
            <Text c="red.5" fw={700} size="sm" ta="center">
              {displayError}
            </Text>
          )}
          {successMsg && (
            <Text c="teal.4" fw={700} size="sm" ta="center">
              {successMsg}
            </Text>
          )}

          {mode === 'forgot' && (
            <Text size="sm" className="gts-modal-description">
              {t('forgotDescription')}
            </Text>
          )}

          {mode === 'reset' && (
            <Text size="sm" className="gts-modal-description">
              {t('resetDescription')}
            </Text>
          )}

          {mode === 'register' && (
            <>
              <TextInput
                label={t('usernameLabel')}
                placeholder={t('usernamePlaceholder')}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                classNames={inputClassNames}
              />
              <TextInput
                label={t('discordLabel')}
                placeholder={t('discordPlaceholder')}
                value={discordAccount}
                onChange={(e) => setDiscordAccount(e.target.value)}
                classNames={inputClassNames}
              />
            </>
          )}

          {mode === 'mfa' && (
            <>
              <Text size="sm" className="gts-modal-description">
                {t('mfaDescription')}
              </Text>
              <TextInput
                label={t('mfaCodeLabel')}
                placeholder={t('mfaCodePlaceholder')}
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                required
                autoFocus
                autoComplete="one-time-code"
                classNames={inputClassNames}
              />
            </>
          )}

          {mode !== 'reset' && mode !== 'mfa' && (
            <TextInput
              label={t('emailLabel')}
              type="email"
              placeholder={t('emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              classNames={inputClassNames}
            />
          )}

          {mode === 'reset' && !initialResetToken && (
            <TextInput
              label={t('resetTokenLabel')}
              placeholder={t('resetTokenPlaceholder')}
              value={resetToken}
              onChange={(e) => setResetToken(e.target.value)}
              required
              classNames={inputClassNames}
            />
          )}

          {(mode === 'login' || mode === 'register' || mode === 'reset') && (
            <PasswordInput
              label={mode === 'reset' ? t('newPasswordLabel') : t('passwordLabel')}
              placeholder={t('passwordPlaceholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              classNames={inputClassNames}
            />
          )}

          {mode === 'login' && onRequestPasswordReset && (
            <Box className="gts-modal-forgot-row">
              <button
                type="button"
                className="gts-modal-forgot-link"
                onClick={() => switchMode('forgot')}
              >
                {t('forgotPasswordLink')}
              </button>
            </Box>
          )}

          {(mode === 'register' || mode === 'reset') && (
            <PasswordInput
              label={mode === 'reset' ? t('newPasswordConfirmLabel') : t('passwordConfirmLabel')}
              placeholder={t('passwordPlaceholder')}
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              required
              classNames={inputClassNames}
            />
          )}

          <Button
            type="submit"
            variant="default"
            loading={isLoading}
            fullWidth
            mt="xs"
            leftSection={submitIcon}
            className="brand-logo gts-modal-submit-btn"
          >
            {submitLabel}
          </Button>

          {!isDemo && (mode === 'login' || mode === 'register') && (
            <>
              <Divider label={t('orDivider')} labelPosition="center" my={4} />

              <Button
                type="button"
                fullWidth
                variant="filled"
                color="indigo"
                leftSection={<IconBrandDiscord size={18} />}
                onClick={handleDiscordClick}
              >
                {t('discordLogin')}
              </Button>
            </>
          )}

          {mode === 'forgot' && onConfirmPasswordReset && (
            <Text
              size="xs"
              ta="center"
              className="gts-modal-toggle-link"
              onClick={() => switchMode('reset')}
            >
              {t('haveResetToken')}
            </Text>
          )}

          <Text
            size="xs"
            ta="center"
            className="gts-modal-toggle-link"
            onClick={() => {
              if (mode === 'mfa') {
                setMfaCode('');
                onCancel2FA?.();
                switchMode('login');
                return;
              }
              switchMode(mode === 'login' ? 'register' : 'login');
            }}
          >
            {mode === 'login'
              ? t('noAccountRegister')
              : mode === 'register'
                ? t('hasAccountLogin')
                : t('backToLogin')}
          </Text>
        </Stack>
      </form>
    </Modal>
  );
}
