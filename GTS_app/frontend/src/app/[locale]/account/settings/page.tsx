'use client';

import React, { useEffect, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Stack } from '@mantine/core';
import {
  AccountSettingsPanel,
  BugReportSource,
  TwoFactorSetupCard,
  type AccountSettingsUser,
  type AccountSettingsProfilePayload,
  type AccountSettingsPasswordPayload,
  type TwoFactorSetupPayload,
} from '@gts/ui';
import { getAuthJsonHeaders } from '../../../../lib/apiClient';
import { BugReportSection } from '../../../../components/BugReportSection';

export default function AccountSettingsPage() {
  const t = useTranslations('Account.settings');
  const t2fa = useTranslations('Account.settings.twoFactor');
  const locale = useLocale();

  const [user, setUser] = useState<AccountSettingsUser | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    const rawUser = localStorage.getItem('gts_user');
    if (rawUser) {
      try {
        setUser(JSON.parse(rawUser));
      } catch {
        // Ignore parse error
      }
    }

    const token = localStorage.getItem('token');
    if (token) {
      fetch('/api/account/me', {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.user) {
            setUser(data.user);
            localStorage.setItem('gts_user', JSON.stringify(data.user));
          }
        })
        .catch(() => {});
    }
  }, []);

  const syncUserToStorageAndSidebar = (updatedUser: AccountSettingsUser) => {
    setUser(updatedUser);
    localStorage.setItem('gts_user', JSON.stringify(updatedUser));
    window.dispatchEvent(new Event('gts-user-updated'));
  };

  const handleSaveProfile = async (payload: AccountSettingsProfilePayload) => {
    setIsSavingProfile(true);
    setStatusMessage(null);
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('/api/account/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage({
          type: 'error',
          text: data.msg || 'Fehler beim Speichern des Profils.',
        });
        return;
      }
      if (data.user) {
        syncUserToStorageAndSidebar(data.user);
      }
      setStatusMessage({
        type: 'success',
        text: data.msg || 'Profil erfolgreich aktualisiert!',
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Server nicht erreichbar. Bitte versuche es erneut.',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleUploadAvatar = async (file: File) => {
    setIsUploadingAvatar(true);
    setStatusMessage(null);
    const token = localStorage.getItem('token');
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/account/avatar', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage({
          type: 'error',
          text: data.msg || 'Profilbild konnte nicht hochgeladen werden.',
        });
        return;
      }
      if (data.user) {
        syncUserToStorageAndSidebar(data.user);
      }
      setStatusMessage({
        type: 'success',
        text: data.msg || 'Profilbild erfolgreich aktualisiert!',
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Upload fehlgeschlagen. Bitte überprüfe deine Verbindung.',
      });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleConnectDiscord = () => {
    window.location.href = `/api/auth/discord/login?locale=${encodeURIComponent(locale)}`;
  };

  const handleSavePassword = async (payload: AccountSettingsPasswordPayload) => {
    setIsSavingPassword(true);
    setStatusMessage(null);
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('/api/account/password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage({
          type: 'error',
          text: data.msg || 'Passwort-Änderung fehlgeschlagen.',
        });
        return;
      }
      setStatusMessage({
        type: 'success',
        text: data.msg,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Server nicht erreichbar.',
      });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleStart2faSetup = async (): Promise<TwoFactorSetupPayload | null> => {
    const res = await fetch('/api/auth/2fa/setup', {
      method: 'POST',
      headers: getAuthJsonHeaders(),
    });
    if (!res.ok) return null;
    return res.json();
  };

  const handleConfirm2faSetup = async (code: string) => {
    const res = await fetch('/api/auth/2fa/confirm', {
      method: 'POST',
      headers: getAuthJsonHeaders(),
      body: JSON.stringify({ code }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data.msg || t2fa('verifyError') };
    }
    if (data.access_token) {
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('access_token', data.access_token);
    }
    if (data.user) {
      syncUserToStorageAndSidebar(data.user);
    }
    return {
      ok: true,
      backupCodes: Array.isArray(data.backup_codes) ? data.backup_codes : [],
      message: data.msg,
    };
  };

  const handleRegenerateBackupCodes = async (code: string) => {
    const res = await fetch('/api/auth/2fa/backup-codes', {
      method: 'POST',
      headers: getAuthJsonHeaders(),
      body: JSON.stringify({ code }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data.msg || t2fa('verifyError') };
    }
    if (user && typeof data.backup_codes_remaining === 'number') {
      syncUserToStorageAndSidebar({
        ...user,
        backup_codes_remaining: data.backup_codes_remaining,
      });
    }
    return {
      ok: true,
      backupCodes: Array.isArray(data.backup_codes) ? data.backup_codes : [],
      message: data.msg,
    };
  };

  const handleDisable2fa = async (payload: { password: string; code: string }) => {
    const res = await fetch('/api/auth/2fa/disable', {
      method: 'POST',
      headers: getAuthJsonHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data.msg || t2fa('disableError') };
    }
    if (data.user) {
      syncUserToStorageAndSidebar(data.user);
    }
    return { ok: true, message: data.msg };
  };

  return (
    <AccountSettingsPanel
      user={user}
      onSaveProfile={handleSaveProfile}
      onUploadAvatar={handleUploadAvatar}
      onConnectDiscord={handleConnectDiscord}
      onSavePasswordMock={handleSavePassword}
      isSavingProfile={isSavingProfile}
      isUploadingAvatar={isUploadingAvatar}
      isSavingPassword={isSavingPassword}
      statusMessage={statusMessage}
      extraSecuritySlot={
        <Stack gap="lg">
          <TwoFactorSetupCard
            totpEnabled={Boolean(user?.totp_enabled)}
            totpRequired={Boolean(user?.totp_required)}
            hasPassword={user?.has_password !== false}
            backupCodesRemaining={user?.backup_codes_remaining ?? 0}
            onStartSetup={handleStart2faSetup}
            onConfirmSetup={handleConfirm2faSetup}
            onRegenerateBackupCodes={handleRegenerateBackupCodes}
            onDisable={handleDisable2fa}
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
          <BugReportSection source={BugReportSource.USER_SETTINGS} />
        </Stack>
      }
      labels={{
        badge: t('badge'),
        title: t('title'),
        subtitle: t('subtitle'),
        avatarBadge: t('avatar.badge'),
        avatarTitle: t('avatar.title'),
        avatarDescription: t('avatar.description'),
        avatarUploadBtn: t('avatar.uploadBtn'),
        avatarHint: t('avatar.hint'),
        profileBadge: t('profile.badge'),
        profileTitle: t('profile.title'),
        profileDescription: t('profile.description'),
        usernameLabel: t('profile.usernameLabel'),
        usernamePlaceholder: t('profile.usernamePlaceholder'),
        emailLabel: t('profile.emailLabel'),
        realNameLabel: t('profile.realNameLabel'),
        realNamePlaceholder: t('profile.realNamePlaceholder'),
        ageLabel: t('profile.ageLabel'),
        agePlaceholder: t('profile.agePlaceholder'),
        cityLabel: t('profile.cityLabel'),
        cityPlaceholder: t('profile.cityPlaceholder'),
        cityHint: t('profile.cityHint'),
        bioLabel: t('profile.bioLabel'),
        bioPlaceholder: t('profile.bioPlaceholder'),
        bioHint: t('profile.bioHint'),
        saveProfileBtn: t('profile.saveBtn'),
        discordBadge: t('discord.badge'),
        discordTitle: t('discord.title'),
        discordDescription: t('discord.description'),
        discordConnectedBadge: t('discord.connectedBadge'),
        discordNotConnectedBadge: t('discord.notConnectedBadge'),
        discordConnectedAs: t('discord.connectedAs'),
        discordConnectBtn: t('discord.connectBtn'),
        discordResyncBtn: t('discord.resyncBtn'),
        securityBadge: t('security.badge'),
        securityTitle: t('security.title'),
        securityDescription: t('security.description'),
        securityMockBadge: t('security.mockBadge'),
        currentPasswordLabel: t('security.currentPasswordLabel'),
        newPasswordLabel: t('security.newPasswordLabel'),
        confirmPasswordLabel: t('security.confirmPasswordLabel'),
        passwordMismatchError: t('security.passwordMismatchError'),
        savePasswordBtn: t('security.saveBtn'),
      }}
    />
  );
}