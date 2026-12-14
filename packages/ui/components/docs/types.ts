import type { ReactNode } from 'react';

export interface DocsNavItem {
  key: string;
  href: string;
  label: string;
  description: string;
  icon: ReactNode;
  badge?: string;
  /** Optional category key for grouping items in the sidebar */
  categoryKey?: string;
  /** Localized category heading shown above the group in the sidebar */
  categoryLabel?: string;
}

export interface DocsStepItem {
  stepNumber: string;
  title: string;
  body: string;
  code?: string;
  tip?: string;
}

export interface DocsCommandItem {
  command: string;
  permission: string;
  description: string;
}

export interface DocsFeatureCardItem {
  title: string;
  badge: string;
  description: string;
  bullets: string[];
  accent?: 'primary' | 'accent' | 'gold' | 'success';
}

export type DocsCalloutTone = 'info' | 'tip' | 'warning';

export interface DocsPrevNextLink {
  href: string;
  label: string;
  eyebrow: string;
}
