'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import {
  DocsCallout,
  DocsHubGrid,
  DocsSectionHeader,
  DocsShell,
} from '@gts/ui';
import { useDocsShellProps } from './docsNav';

export default function DocumentationHubPage() {
  const locale = useLocale();
  const { t, navItems, shellProps } = useDocsShellProps(locale);

  return (
    <DocsShell {...shellProps} activeKey="overview">
      <DocsSectionHeader
        badge={t('hub.badge')}
        title={t('hub.title')}
        subtitle={t('hub.subtitle')}
      />

      <DocsCallout
        tone="tip"
        title={t('hub.calloutTitle')}
        body={t('hub.calloutBody')}
      />

      <DocsHubGrid items={navItems} readMoreLabel={t('shell.readMore')} />
    </DocsShell>
  );
}
