'use client';

import React, { useState } from 'react';
import {
  Alert,
  Badge,
  Box,
  Button,
  CopyButton,
  Divider,
  Group,
  Paper,
  PasswordInput,
  PinInput,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconCheck,
  IconCopy,
  IconDeviceMobile,
  IconKey,
  IconLockOpen,
  IconRefresh,
  IconShieldCheck,
  IconShieldLock,
} from '@tabler/icons-react';

export interface TwoFactorSetupPayload {
  secret: string;
  issuer: string;
  account_name: string;
  otpauth_uri: string;
  qr_svg_data_uri: string;
}

export interface TwoFactorSetupCardLabels {
  badge: string;
  title: string;
  description: string;
  mandatoryNotice: string;
  statusEnabled: string;
  statusDisabled: string;
  statusRequired: string;
  backupRemainingLabel: string;
  startSetupBtn: string;
  step1Title: string;
  step1Desc: string;
  manualKeyLabel: string;
  copyKeyBtn: string;
  copiedLabel: string;
  step2Title: string;
  step2Desc: string;
  confirmBtn: string;
  cancelBtn: string;
  backupCodesTitle: string;
  backupCodesDesc: string;
  copyAllCodesBtn: string;
  continueAfterBackupBtn: string;
  regenSectionTitle: string;
  regenCodePlaceholder: string;
  regenBtn: string;
  disableSectionTitle: string;
  disablePasswordLabel: string;
  disableCodeLabel: string;
  disableCodePlaceholder: string;
  disableBtn: string;
  mandatoryNoDisableHint: string;
}

export interface TwoFactorSetupCardProps {
  totpEnabled: boolean;
  totpRequired: boolean;
  hasPassword?: boolean;
  backupCodesRemaining?: number;
  forceSetupMode?: boolean;
  onStartSetup: () => Promise<TwoFactorSetupPayload | null>;
  onConfirmSetup: (code: string) => Promise<{
    ok: boolean;
    backupCodes?: string[];
    error?: string;
    message?: string;
  }>;
  onRegenerateBackupCodes?: (code: string) => Promise<{
    ok: boolean;
    backupCodes?: string[];
    error?: string;
    message?: string;
  }>;
  onDisable?: (payload: { password: string; code: string }) => Promise<{
    ok: boolean;
    error?: string;
    message?: string;
  }>;
  onContinueAfterBackup?: () => void;
  labels: TwoFactorSetupCardLabels;
}

export function TwoFactorSetupCard({
  totpEnabled,
  totpRequired,
  hasPassword = true,
  backupCodesRemaining = 0,
  forceSetupMode = false,
  onStartSetup,
  onConfirmSetup,
  onRegenerateBackupCodes,
  onDisable,
  onContinueAfterBackup,
  labels,
}: TwoFactorSetupCardProps) {
  const [setupData, setSetupData] = useState<TwoFactorSetupPayload | null>(null);
  const [starting, setStarting] = useState(false);
  const [confirmCode, setConfirmCode] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [freshBackupCodes, setFreshBackupCodes] = useState<string[] | null>(null);

  const [regenCode, setRegenCode] = useState('');
  const [regening, setRegening] = useState(false);

  const [disableOpen, setDisableOpen] = useState(false);
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [disabling, setDisabling] = useState(false);

  const [feedback, setFeedback] = useState<{ tone: 'success' | 'danger'; text: string } | null>(
    null
  );

  const handleStart = async () => {
    setStarting(true);
    setFeedback(null);
    setFreshBackupCodes(null);
    try {
      const res = await onStartSetup();
      if (res) {
        setSetupData(res);
        setConfirmCode('');
      }
    } finally {
      setStarting(false);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmCode.trim().length < 6) return;
    setConfirming(true);
    setFeedback(null);
    try {
      const res = await onConfirmSetup(confirmCode.trim());
      if (!res.ok) {
        setFeedback({ tone: 'danger', text: res.error || '2FA verification failed.' });
        return;
      }
      setSetupData(null);
      setConfirmCode('');
      if (Array.isArray(res.backupCodes) && res.backupCodes.length > 0) {
        setFreshBackupCodes(res.backupCodes);
      }
      if (res.message) {
        setFeedback({ tone: 'success', text: res.message });
      }
    } finally {
      setConfirming(false);
    }
  };

  const handleRegen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onRegenerateBackupCodes || regenCode.trim().length < 6) return;
    setRegening(true);
    setFeedback(null);
    try {
      const res = await onRegenerateBackupCodes(regenCode.trim());
      if (!res.ok) {
        setFeedback({ tone: 'danger', text: res.error || 'Failed.' });
        return;
      }
      setRegenCode('');
      if (Array.isArray(res.backupCodes)) {
        setFreshBackupCodes(res.backupCodes);
      }
      if (res.message) {
        setFeedback({ tone: 'success', text: res.message });
      }
    } finally {
      setRegening(false);
    }
  };

  const handleDisableSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onDisable || !disableCode.trim()) return;
    setDisabling(true);
    setFeedback(null);
    try {
      const res = await onDisable({
        password: disablePassword,
        code: disableCode.trim(),
      });
      if (!res.ok) {
        setFeedback({ tone: 'danger', text: res.error || 'Disable failed.' });
        return;
      }
      setDisableOpen(false);
      setDisablePassword('');
      setDisableCode('');
      setFreshBackupCodes(null);
      if (res.message) {
        setFeedback({ tone: 'success', text: res.message });
      }
    } finally {
      setDisabling(false);
    }
  };

  return (
    <Paper p={{ base: 'lg', md: 'xl' }} radius="md" withBorder className="gts-panel-card">
      <Stack gap="md">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
          <Group gap="xs" align="flex-start" wrap="nowrap">
            <IconShieldLock size={22} className="gts-section-icon" />
            <Box>
              <Title order={4} className="brand-logo gts-text-heading">
                {labels.title}
              </Title>
              <Text size="xs" mt={2} className="gts-text-secondary">
                {labels.description}
              </Text>
            </Box>
          </Group>

          <Group gap="xs" wrap="wrap">
            {totpRequired && (
              <Badge variant="outline" size="xs" className="gts-status-badge" data-tone="danger">
                {labels.statusRequired}
              </Badge>
            )}
            <Badge
              variant="outline"
              size="xs"
              className="gts-status-badge"
              data-tone={totpEnabled ? 'success' : 'muted'}
            >
              {totpEnabled ? labels.statusEnabled : labels.statusDisabled}
            </Badge>
            <Badge variant="outline" size="xs" className="brand-logo gts-game-meta-tag">
              {labels.badge}
            </Badge>
          </Group>
        </Group>

        <Divider className="gts-divider" />

        {totpRequired && !totpEnabled && (
          <Alert
            className="gts-alert"
            data-tone="warning"
            icon={<IconAlertTriangle size={18} />}
          >
            {labels.mandatoryNotice}
          </Alert>
        )}

        {feedback && (
          <Alert
            className="gts-alert"
            data-tone={feedback.tone}
            icon={
              feedback.tone === 'danger' ? (
                <IconAlertTriangle size={16} />
              ) : (
                <IconCheck size={16} />
              )
            }
            withCloseButton
            onClose={() => setFeedback(null)}
          >
            {feedback.text}
          </Alert>
        )}

        {/* Fresh Backup Codes (shown once after confirmation or regeneration) */}
        {freshBackupCodes && freshBackupCodes.length > 0 && (
          <Paper p="md" radius="md" className="gts-subcard">
            <Stack gap="sm">
              <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                <Group gap="xs">
                  <IconKey size={18} className="gts-section-icon" />
                  <Text size="sm" fw={700} className="gts-text-heading">
                    {labels.backupCodesTitle}
                  </Text>
                </Group>
                <CopyButton value={freshBackupCodes.join('\n')}>
                  {({ copied, copy }) => (
                    <Button
                      size="xs"
                      variant="default"
                      className="gts-btn-ghost"
                      leftSection={copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                      onClick={copy}
                    >
                      {copied ? labels.copiedLabel : labels.copyAllCodesBtn}
                    </Button>
                  )}
                </CopyButton>
              </Group>

              <Text size="xs" className="gts-text-secondary">
                {labels.backupCodesDesc}
              </Text>

              <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
                {freshBackupCodes.map((code) => (
                  <div key={code} className="gts-backup-code-chip">
                    {code}
                  </div>
                ))}
              </SimpleGrid>

              {onContinueAfterBackup && (
                <Group justify="flex-end" mt="xs">
                  <Button
                    variant="default"
                    className="gts-btn-primary"
                    leftSection={<IconShieldCheck size={16} />}
                    onClick={onContinueAfterBackup}
                  >
                    {labels.continueAfterBackupBtn}
                  </Button>
                </Group>
              )}
            </Stack>
          </Paper>
        )}

        {/* Setup Wizard (QR Code + Manual Key + 6-Digit Confirm) */}
        {setupData ? (
          <Paper p="md" radius="md" className="gts-subcard gts-form">
            <form onSubmit={handleConfirm}>
              <Stack gap="md">
                <Stack gap={4}>
                  <Text size="sm" fw={700} className="gts-text-heading">
                    {labels.step1Title}
                  </Text>
                  <Text size="xs" className="gts-text-secondary">
                    {labels.step1Desc}
                  </Text>
                </Stack>

                <Group align="flex-start" gap="lg" wrap="wrap">
                  <div className="gts-qr-frame">
                    <img
                      src={setupData.qr_svg_data_uri}
                      alt={labels.title}
                      className="gts-qr-image"
                    />
                  </div>

                  <Stack gap="xs" className="gts-flex-1">
                    <Text size="xs" fw={600} className="gts-text-muted">
                      {labels.manualKeyLabel}
                    </Text>
                    <Paper p="sm" radius="sm" className="gts-panel-card">
                      <Text size="sm" fw={700} className="gts-totp-secret-code gts-text-heading">
                        {setupData.secret}
                      </Text>
                    </Paper>
                    <CopyButton value={setupData.secret}>
                      {({ copied, copy }) => (
                        <Button
                          size="xs"
                          variant="default"
                          className="gts-btn-ghost"
                          leftSection={copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                          onClick={copy}
                        >
                          {copied ? labels.copiedLabel : labels.copyKeyBtn}
                        </Button>
                      )}
                    </CopyButton>
                  </Stack>
                </Group>

                <Divider className="gts-divider" />

                <Stack gap="xs">
                  <Text size="sm" fw={700} className="gts-text-heading">
                    {labels.step2Title}
                  </Text>
                  <Text size="xs" className="gts-text-secondary">
                    {labels.step2Desc}
                  </Text>
                  <PinInput
                    length={6}
                    type="number"
                    oneTimeCode
                    value={confirmCode}
                    onChange={setConfirmCode}
                    size="md"
                  />
                </Stack>

                <Group justify="flex-end" gap="xs">
                  {!forceSetupMode && (
                    <Button
                      variant="default"
                      className="gts-btn-ghost"
                      onClick={() => {
                        setSetupData(null);
                        setConfirmCode('');
                      }}
                    >
                      {labels.cancelBtn}
                    </Button>
                  )}
                  <Button
                    type="submit"
                    variant="default"
                    className="gts-btn-primary"
                    loading={confirming}
                    disabled={confirmCode.trim().length < 6}
                    leftSection={<IconShieldCheck size={16} />}
                  >
                    {labels.confirmBtn}
                  </Button>
                </Group>
              </Stack>
            </form>
          </Paper>
        ) : !totpEnabled ? (
          <Group justify="flex-start">
            <Button
              variant="default"
              className="gts-btn-primary"
              loading={starting}
              leftSection={<IconDeviceMobile size={18} />}
              onClick={handleStart}
            >
              {labels.startSetupBtn}
            </Button>
          </Group>
        ) : (
          !forceSetupMode && (
            <Stack gap="md">
              <Text size="xs" className="gts-text-secondary">
                {labels.backupRemainingLabel.replace('{count}', String(backupCodesRemaining))}
              </Text>

              {onRegenerateBackupCodes && (
                <form onSubmit={handleRegen}>
                  <Group align="flex-end" gap="sm" wrap="wrap" className="gts-form">
                    <TextInput
                      label={labels.regenSectionTitle}
                      placeholder={labels.regenCodePlaceholder}
                      value={regenCode}
                      onChange={(e) => setRegenCode(e.currentTarget.value)}
                      maxLength={8}
                    />
                    <Button
                      type="submit"
                      variant="default"
                      className="gts-btn-secondary"
                      loading={regening}
                      disabled={regenCode.trim().length < 6}
                      leftSection={<IconRefresh size={15} />}
                    >
                      {labels.regenBtn}
                    </Button>
                  </Group>
                </form>
              )}

              {totpRequired ? (
                <Text size="xs" className="gts-text-muted">
                  {labels.mandatoryNoDisableHint}
                </Text>
              ) : (
                onDisable && (
                  <Stack gap="sm">
                    {!disableOpen ? (
                      <Group justify="flex-start">
                        <Button
                          size="xs"
                          variant="default"
                          className="gts-btn-danger"
                          leftSection={<IconLockOpen size={14} />}
                          onClick={() => setDisableOpen(true)}
                        >
                          {labels.disableBtn}
                        </Button>
                      </Group>
                    ) : (
                      <Paper p="md" radius="md" className="gts-subcard gts-form">
                        <form onSubmit={handleDisableSubmit}>
                          <Stack gap="sm">
                            <Text size="sm" fw={700} className="gts-text-heading">
                              {labels.disableSectionTitle}
                            </Text>
                            <SimpleGrid cols={{ base: 1, sm: hasPassword ? 2 : 1 }} spacing="sm">
                              {hasPassword && (
                                <PasswordInput
                                  label={labels.disablePasswordLabel}
                                  value={disablePassword}
                                  onChange={(e) => setDisablePassword(e.currentTarget.value)}
                                  required
                                />
                              )}
                              <TextInput
                                label={labels.disableCodeLabel}
                                placeholder={labels.disableCodePlaceholder}
                                value={disableCode}
                                onChange={(e) => setDisableCode(e.currentTarget.value)}
                                required
                              />
                            </SimpleGrid>
                            <Group justify="flex-end" gap="xs">
                              <Button
                                size="xs"
                                variant="default"
                                className="gts-btn-ghost"
                                onClick={() => {
                                  setDisableOpen(false);
                                  setDisablePassword('');
                                  setDisableCode('');
                                }}
                              >
                                {labels.cancelBtn}
                              </Button>
                              <Button
                                type="submit"
                                size="xs"
                                variant="default"
                                className="gts-btn-danger"
                                loading={disabling}
                              >
                                {labels.disableBtn}
                              </Button>
                            </Group>
                          </Stack>
                        </form>
                      </Paper>
                    )}
                  </Stack>
                )
              )}
            </Stack>
          )
        )}
      </Stack>
    </Paper>
  );
}
