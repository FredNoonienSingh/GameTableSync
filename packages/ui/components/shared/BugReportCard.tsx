'use client';

import React, { useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconBrandGithub,
  IconBug,
  IconCheck,
  IconExternalLink,
  IconSend,
} from '@tabler/icons-react';
import { BugReportCategory, BugReportSeverity, BugReportSource } from '../types';
import { getNativePlatform, isNativeApp } from '../../utils/platform';

export interface BugReportItem {
  id: string;
  title: string;
  category: string;
  severity: string;
  source: string;
  github_issue_number: number | null;
  github_issue_url: string | null;
  github_sync_status: string;
  created_at: string | null;
}

export interface SubmitBugReportPayload {
  title: string;
  description: string;
  steps_to_reproduce?: string;
  category: BugReportCategory;
  severity: BugReportSeverity;
  source: BugReportSource;
  club_id?: string | null;
  page_url?: string;
  client_meta: {
    locale: string;
    viewport: string;
    platform: string;
    user_agent: string;
  };
}

export interface SubmitBugReportResult {
  ok: boolean;
  report?: BugReportItem;
  error?: string;
}

export interface BugReportCardLabels {
  badge: string;
  title: string;
  description: string;
  titleLabel: string;
  titlePlaceholder: string;
  categoryLabel: string;
  severityLabel: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  stepsLabel: string;
  stepsPlaceholder: string;
  diagnosticsHint: string;
  submitBtn: string;
  successGithubCreated: string;
  successSavedOnly: string;
  errorFallback: string;
  validationShortTitle: string;
  validationShortDesc: string;
  recentReportsTitle: string;
  viewOnGithubLabel: string;
  savedLocallyBadge: string;
  categories: Record<BugReportCategory, string>;
  severities: Record<BugReportSeverity, string>;
}

export interface BugReportCardProps {
  source: BugReportSource;
  locale: string;
  clubId?: string | null;
  clubName?: string | null;
  recentReports?: BugReportItem[];
  onSubmit: (payload: SubmitBugReportPayload) => Promise<SubmitBugReportResult>;
  labels: BugReportCardLabels;
}

const SEVERITY_TONE: Record<string, string> = {
  [BugReportSeverity.LOW]: 'muted',
  [BugReportSeverity.MEDIUM]: 'accent',
  [BugReportSeverity.HIGH]: 'warning',
  [BugReportSeverity.CRITICAL]: 'danger',
};

export function BugReportCard({
  source,
  locale,
  clubId = null,
  clubName = null,
  recentReports = [],
  onSubmit,
  labels,
}: BugReportCardProps) {
  const defaultCategory =
    source === BugReportSource.STORE_SETTINGS
      ? BugReportCategory.STORE
      : BugReportCategory.UI;

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<BugReportCategory>(defaultCategory);
  const [severity, setSeverity] = useState<BugReportSeverity>(BugReportSeverity.MEDIUM);
  const [description, setDescription] = useState('');
  const [steps, setSteps] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    issueUrl?: string | null;
    issueNumber?: number | null;
  } | null>(null);

  const categoryOptions = useMemo(
    () =>
      Object.values(BugReportCategory).map((val) => ({
        value: val,
        label: labels.categories[val] || val,
      })),
    [labels.categories]
  );

  const severityOptions = useMemo(
    () =>
      Object.values(BugReportSeverity).map((val) => ({
        value: val,
        label: labels.severities[val] || val,
      })),
    [labels.severities]
  );

  const inputClassNames = {
    input: 'gts-modal-input',
    label: 'gts-modal-label',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    if (trimmedTitle.length < 5) {
      setFeedback({ type: 'error', message: labels.validationShortTitle });
      return;
    }
    if (trimmedDesc.length < 10) {
      setFeedback({ type: 'error', message: labels.validationShortDesc });
      return;
    }

    const pageUrl =
      typeof window !== 'undefined' ? window.location.href.slice(0, 512) : '';
    const viewport =
      typeof window !== 'undefined'
        ? `${window.innerWidth}x${window.innerHeight}`
        : 'unknown';
    const platform = isNativeApp()
      ? `capacitor-${getNativePlatform()}`
      : typeof window !== 'undefined' &&
          window.matchMedia?.('(pointer: coarse)')?.matches
        ? 'mobile-web'
        : 'desktop-web';
    const userAgent =
      typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 240) : '';

    setSubmitting(true);
    try {
      const res = await onSubmit({
        title: trimmedTitle,
        description: trimmedDesc,
        steps_to_reproduce: steps.trim() || undefined,
        category,
        severity,
        source,
        club_id: clubId || null,
        page_url: pageUrl,
        client_meta: {
          locale,
          viewport,
          platform,
          user_agent: userAgent,
        },
      });

      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: res.error || labels.errorFallback,
        });
        return;
      }

      const report = res.report;
      const issueNum = report?.github_issue_number ?? null;
      const issueUrl = report?.github_issue_url ?? null;
      const msg = issueNum
        ? labels.successGithubCreated.replace('{number}', String(issueNum))
        : labels.successSavedOnly;

      setFeedback({
        type: 'success',
        message: msg,
        issueUrl,
        issueNumber: issueNum,
      });
      setTitle('');
      setDescription('');
      setSteps('');
      setSeverity(BugReportSeverity.MEDIUM);
    } catch {
      setFeedback({ type: 'error', message: labels.errorFallback });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Paper
      component="form"
      onSubmit={handleSubmit}
      p={{ base: 'lg', md: 'xl' }}
      radius="md"
      withBorder
      className="gts-panel-card"
    >
      <Stack gap="md">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Group gap="xs" wrap="nowrap">
            <IconBug size={20} className="gts-section-icon" />
            <Box>
              <Text fw={700} size="sm" className="brand-logo gts-text-heading">
                {labels.title}
              </Text>
              <Text size="xs" mt={2} className="gts-text-subtitle">
                {labels.description}
              </Text>
            </Box>
          </Group>
          <Group gap="xs">
            {clubName && (
              <Badge variant="outline" size="xs" className="gts-status-badge" data-tone="accent">
                {clubName}
              </Badge>
            )}
            <Badge
              variant="outline"
              size="xs"
              className="brand-logo gts-game-meta-tag"
              leftSection={<IconBrandGithub size={12} />}
            >
              {labels.badge}
            </Badge>
          </Group>
        </Group>

        <Divider className="gts-divider" />

        {feedback && (
          <Alert
            className="gts-alert"
            data-tone={feedback.type === 'success' ? 'success' : 'danger'}
            icon={
              feedback.type === 'success' ? (
                <IconCheck size={18} />
              ) : (
                <IconAlertTriangle size={18} />
              )
            }
            withCloseButton
            onClose={() => setFeedback(null)}
          >
            <Group justify="space-between" align="center" wrap="wrap" gap="xs">
              <Text size="sm">{feedback.message}</Text>
              {feedback.issueUrl && feedback.issueNumber && (
                <Button
                  component="a"
                  href={feedback.issueUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="xs"
                  variant="default"
                  className="gts-btn-ghost"
                  rightSection={<IconExternalLink size={14} />}
                >
                  #{feedback.issueNumber} · {labels.viewOnGithubLabel}
                </Button>
              )}
            </Group>
          </Alert>
        )}

        <TextInput
          label={labels.titleLabel}
          placeholder={labels.titlePlaceholder}
          value={title}
          onChange={(e) => setTitle(e.currentTarget.value)}
          required
          maxLength={180}
          classNames={inputClassNames}
        />

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <Select
            label={labels.categoryLabel}
            value={category}
            onChange={(val) => {
              if (val) setCategory(val as BugReportCategory);
            }}
            data={categoryOptions}
            classNames={inputClassNames}
          />
          <Select
            label={labels.severityLabel}
            value={severity}
            onChange={(val) => {
              if (val) setSeverity(val as BugReportSeverity);
            }}
            data={severityOptions}
            classNames={inputClassNames}
          />
        </SimpleGrid>

        <Textarea
          label={labels.descriptionLabel}
          placeholder={labels.descriptionPlaceholder}
          value={description}
          onChange={(e) => setDescription(e.currentTarget.value)}
          required
          minRows={3}
          autosize
          maxLength={4000}
          classNames={inputClassNames}
        />

        <Textarea
          label={labels.stepsLabel}
          placeholder={labels.stepsPlaceholder}
          value={steps}
          onChange={(e) => setSteps(e.currentTarget.value)}
          minRows={2}
          autosize
          maxLength={3000}
          classNames={inputClassNames}
        />

        <Group justify="space-between" align="center" wrap="wrap" gap="sm" mt="xs">
          <Text size="xs" className="gts-text-muted">
            {labels.diagnosticsHint}
          </Text>
          <Button
            type="submit"
            variant="default"
            loading={submitting}
            leftSection={<IconSend size={16} />}
            className="gts-btn-primary brand-logo"
          >
            {labels.submitBtn}
          </Button>
        </Group>

        {recentReports.length > 0 && (
          <>
            <Divider className="gts-divider" label={labels.recentReportsTitle} labelPosition="left" />
            <Stack gap="xs">
              {recentReports.slice(0, 5).map((item) => (
                <Paper key={item.id} p="xs" radius="md" className="gts-subcard">
                  <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                    <Group gap="xs" wrap="nowrap">
                      <Badge
                        size="xs"
                        variant="outline"
                        className="gts-status-badge"
                        data-tone={SEVERITY_TONE[item.severity] || 'muted'}
                      >
                        {labels.severities[item.severity as BugReportSeverity] || item.severity}
                      </Badge>
                      <Text size="xs" fw={600} className="gts-text-heading">
                        {item.title}
                      </Text>
                    </Group>
                    <Group gap="xs">
                      {item.github_issue_number && item.github_issue_url ? (
                        <Button
                          component="a"
                          href={item.github_issue_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          size="compact-xs"
                          variant="default"
                          className="gts-btn-ghost"
                          leftSection={<IconBrandGithub size={12} />}
                          rightSection={<IconExternalLink size={12} />}
                        >
                          #{item.github_issue_number}
                        </Button>
                      ) : (
                        <Badge size="xs" variant="outline" className="gts-status-badge" data-tone="muted">
                          {labels.savedLocallyBadge}
                        </Badge>
                      )}
                    </Group>
                  </Group>
                </Paper>
              ))}
            </Stack>
          </>
        )}
      </Stack>
    </Paper>
  );
}
