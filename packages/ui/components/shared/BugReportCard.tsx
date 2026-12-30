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
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconBug,
  IconBulb,
  IconCheck,
  IconSend,
} from '@tabler/icons-react';
import {
  BugReportCategory,
  BugReportSeverity,
  BugReportSource,
  BugReportType,
} from '../types';
import { getNativePlatform, isNativeApp } from '../../utils/platform';

export interface BugReportItem {
  id: string;
  report_type?: BugReportType | string;
  title: string;
  category: string;
  severity: string;
  source: string;
  ticket_number?: number | null;
  status?: string;
  created_at: string | null;
}

export interface SubmitBugReportPayload {
  report_type: BugReportType;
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
  typeBugTab: string;
  typeFeatureTab: string;
  typeBugBadge: string;
  typeFeatureBadge: string;
  titleLabel: string;
  titlePlaceholder: string;
  featureTitleLabel: string;
  featureTitlePlaceholder: string;
  categoryLabel: string;
  severityLabel: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  featureDescriptionLabel: string;
  featureDescriptionPlaceholder: string;
  stepsLabel: string;
  stepsPlaceholder: string;
  featureBenefitLabel: string;
  featureBenefitPlaceholder: string;
  diagnosticsHint: string;
  submitBugBtn: string;
  submitFeatureBtn: string;
  successTicketCreated: string;
  successSavedOnly: string;
  errorFallback: string;
  validationShortTitle: string;
  validationShortDesc: string;
  recentReportsTitle: string;
  submittedBadge: string;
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

  const [reportType, setReportType] = useState<BugReportType>(BugReportType.BUG);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<BugReportCategory>(defaultCategory);
  const [severity, setSeverity] = useState<BugReportSeverity>(BugReportSeverity.MEDIUM);
  const [description, setDescription] = useState('');
  const [steps, setSteps] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const isFeature = reportType === BugReportType.FEATURE;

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
        report_type: reportType,
        title: trimmedTitle,
        description: trimmedDesc,
        steps_to_reproduce: steps.trim() || undefined,
        category,
        severity: isFeature ? BugReportSeverity.LOW : severity,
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

      const ticketNum = res.report?.ticket_number ?? null;
      const msg = ticketNum
        ? labels.successTicketCreated.replace('{number}', String(ticketNum))
        : labels.successSavedOnly;

      setFeedback({ type: 'success', message: msg });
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
            {isFeature ? (
              <IconBulb size={20} className="gts-section-icon" />
            ) : (
              <IconBug size={20} className="gts-section-icon" />
            )}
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
            <Badge variant="outline" size="xs" className="brand-logo gts-game-meta-tag">
              {labels.badge}
            </Badge>
          </Group>
        </Group>

        <SegmentedControl
          fullWidth
          size="sm"
          className="gts-segmented"
          value={reportType}
          onChange={(val) => {
            setReportType(val as BugReportType);
            setFeedback(null);
          }}
          data={[
            {
              value: BugReportType.BUG,
              label: (
                <Group gap={6} justify="center" wrap="nowrap">
                  <IconBug size={15} />
                  <span>{labels.typeBugTab}</span>
                </Group>
              ),
            },
            {
              value: BugReportType.FEATURE,
              label: (
                <Group gap={6} justify="center" wrap="nowrap">
                  <IconBulb size={15} />
                  <span>{labels.typeFeatureTab}</span>
                </Group>
              ),
            },
          ]}
        />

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
            {feedback.message}
          </Alert>
        )}

        <TextInput
          label={isFeature ? labels.featureTitleLabel : labels.titleLabel}
          placeholder={isFeature ? labels.featureTitlePlaceholder : labels.titlePlaceholder}
          value={title}
          onChange={(e) => setTitle(e.currentTarget.value)}
          required
          maxLength={180}
          classNames={inputClassNames}
        />

        <SimpleGrid cols={{ base: 1, sm: isFeature ? 1 : 2 }} spacing="md">
          <Select
            label={labels.categoryLabel}
            value={category}
            onChange={(val) => {
              if (val) setCategory(val as BugReportCategory);
            }}
            data={categoryOptions}
            classNames={inputClassNames}
          />
          {!isFeature && (
            <Select
              label={labels.severityLabel}
              value={severity}
              onChange={(val) => {
                if (val) setSeverity(val as BugReportSeverity);
              }}
              data={severityOptions}
              classNames={inputClassNames}
            />
          )}
        </SimpleGrid>

        <Textarea
          label={isFeature ? labels.featureDescriptionLabel : labels.descriptionLabel}
          placeholder={
            isFeature ? labels.featureDescriptionPlaceholder : labels.descriptionPlaceholder
          }
          value={description}
          onChange={(e) => setDescription(e.currentTarget.value)}
          required
          minRows={3}
          autosize
          maxLength={4000}
          classNames={inputClassNames}
        />

        <Textarea
          label={isFeature ? labels.featureBenefitLabel : labels.stepsLabel}
          placeholder={isFeature ? labels.featureBenefitPlaceholder : labels.stepsPlaceholder}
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
            {isFeature ? labels.submitFeatureBtn : labels.submitBugBtn}
          </Button>
        </Group>

        {recentReports.length > 0 && (
          <>
            <Divider
              className="gts-divider"
              label={labels.recentReportsTitle}
              labelPosition="left"
            />
            <Stack gap="xs">
              {recentReports.slice(0, 5).map((item) => {
                const itemIsFeature = item.report_type === BugReportType.FEATURE;
                return (
                  <Paper key={item.id} p="xs" radius="md" className="gts-subcard">
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                      <Group gap="xs" wrap="nowrap">
                        <Badge
                          size="xs"
                          variant="outline"
                          className="gts-status-badge"
                          data-tone={itemIsFeature ? 'accent' : SEVERITY_TONE[item.severity] || 'muted'}
                        >
                          {itemIsFeature
                            ? labels.typeFeatureBadge
                            : labels.typeBugBadge}
                        </Badge>
                        <Text size="xs" fw={600} className="gts-text-heading">
                          {item.title}
                        </Text>
                      </Group>
                      <Badge
                        size="xs"
                        variant="outline"
                        className="gts-status-badge"
                        data-tone="muted"
                      >
                        {item.ticket_number ? `#${item.ticket_number}` : labels.submittedBadge}
                      </Badge>
                    </Group>
                  </Paper>
                );
              })}
            </Stack>
          </>
        )}
      </Stack>
    </Paper>
  );
}
