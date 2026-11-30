export type LegalSlug = 'imprint' | 'privacy' | 'terms';

export function getLandingBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_LANDING_URL;
  if (configured && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}

export function getLegalPageUrl(locale: string, slug: LegalSlug): string {
  const safeLocale = locale || 'de';
  return `${getLandingBaseUrl()}/${safeLocale}/${slug}`;
}
