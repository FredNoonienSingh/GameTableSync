'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  BugReportCard,
  BugReportCategory,
  BugReportSeverity,
  BugReportSource,
  type BugReportItem,
  type SubmitBugReportPayload,
  type SubmitBugReportResult,
} from '@gts/ui';
import { getAuthJsonHeaders, getBearerHeader } from '../lib/apiClient';

interface BugReportSectionProps {
  source: BugReportSource;
  clubId?: string | null;
  clubName?: string | null;
}

export function BugReportSection({
  source,
  clubId = null,
  clubName = null,
}: BugReportSectionProps) {
  const locale = useLocale();
  const t = useTranslations('BugReport');
  const [recentReports, setRecentReports] = useState<BugReportItem[]>([]);

  const loadReports = useCallback(async () => {
    const query = clubId ? `?club_id=${encodeURIComponent(clubId)}` : '';
    try {
      const res = await fetch(`/api/bug-reports/mine${query}`, {
        headers: getBearerHeader(),
      });
      if (res.ok) {
        const data = await res.json();
        setRecentReports(Array.isArray(data.reports) ? data.reports : []);
      }
    } catch {
      // Ignore silent load errors
    }
  }, [clubId]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleSubmit = async (
    payload: SubmitBugReportPayload
  ): Promise<SubmitBugReportResult> => {
    const res = await fetch('/api/bug-reports', {
      method: 'POST',
      headers: getAuthJsonHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data.msg || t('errorFallback') };
    }
    const created = data.report as BugReportItem | undefined;
    if (created) {
      setRecentReports((prev) =>
        [created, ...prev.filter((r) => r.id !== created.id)].slice(0, 10)
      );
    } else {
      await loadReports();
    }
    return { ok: true, report: created };
  };

  return (
    <BugReportCard
      source={source}
      locale={locale}
      clubId={clubId}
      clubName={clubName}
      recentReports={recentReports}
      onSubmit={handleSubmit}
      labels={{
        badge: t('badge'),
        title: t('title'),
        description:
          source === BugReportSource.STORE_SETTINGS
            ? t('descriptionStore')
            : t('descriptionUser'),
        typeBugTab: t('typeBugTab'),
        typeFeatureTab: t('typeFeatureTab'),
        typeBugBadge: t('typeBugBadge'),
        typeFeatureBadge: t('typeFeatureBadge'),
        titleLabel: t('titleLabel'),
        titlePlaceholder: t('titlePlaceholder'),
        featureTitleLabel: t('featureTitleLabel'),
        featureTitlePlaceholder: t('featureTitlePlaceholder'),
        categoryLabel: t('categoryLabel'),
        severityLabel: t('severityLabel'),
        descriptionLabel: t('descriptionLabel'),
        descriptionPlaceholder: t('descriptionPlaceholder'),
        featureDescriptionLabel: t('featureDescriptionLabel'),
        featureDescriptionPlaceholder: t('featureDescriptionPlaceholder'),
        stepsLabel: t('stepsLabel'),
        stepsPlaceholder: t('stepsPlaceholder'),
        featureBenefitLabel: t('featureBenefitLabel'),
        featureBenefitPlaceholder: t('featureBenefitPlaceholder'),
        diagnosticsHint: t('diagnosticsHint'),
        submitBugBtn: t('submitBugBtn'),
        submitFeatureBtn: t('submitFeatureBtn'),
        successTicketCreated: String(t.raw('successTicketCreated')),
        successSavedOnly: t('successSavedOnly'),
        errorFallback: t('errorFallback'),
        validationShortTitle: t('validationShortTitle'),
        validationShortDesc: t('validationShortDesc'),
        recentReportsTitle: t('recentReportsTitle'),
        submittedBadge: t('submittedBadge'),
        categories: {
          [BugReportCategory.UI]: t('categories.ui'),
          [BugReportCategory.BOOKING]: t('categories.booking'),
          [BugReportCategory.TOURNAMENTS]: t('categories.tournaments'),
          [BugReportCategory.CAMPAIGNS]: t('categories.campaigns'),
          [BugReportCategory.LEAGUES]: t('categories.leagues'),
          [BugReportCategory.DISCORD]: t('categories.discord'),
          [BugReportCategory.MOBILE]: t('categories.mobile'),
          [BugReportCategory.ACCOUNT]: t('categories.account'),
          [BugReportCategory.STORE]: t('categories.store'),
          [BugReportCategory.OTHER]: t('categories.other'),
        },
        severities: {
          [BugReportSeverity.LOW]: t('severities.low'),
          [BugReportSeverity.MEDIUM]: t('severities.medium'),
          [BugReportSeverity.HIGH]: t('severities.high'),
          [BugReportSeverity.CRITICAL]: t('severities.critical'),
        },
      }}
    />
  );
}
