export type LegalSlug = 'imprint' | 'privacy' | 'terms';

export function getLandingBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_LANDING_URL;
  if (configured && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  return 'https://gametablesync.com';
}

export function getLegalPageUrl(locale: string, slug: LegalSlug): string {
  const safeLocale = locale || 'de';
  const base = getLandingBaseUrl();
  return base ? `${base}/${safeLocale}/${slug}` : `/${safeLocale}/${slug}`;
}

export type DocsChapterSlug =
  | 'getting-started'
  | 'pickup-games'
  | 'organized-play'
  | 'deckbuilders'
  | 'companions'
  | 'club-setup'
  | 'club-tables'
  | 'club-storefront'
  | 'club-operations'
  | 'discord-bot'
  | 'features';

export function getDocsPageUrl(locale: string, chapter?: DocsChapterSlug): string {
  const safeLocale = locale || 'de';
  const base = getLandingBaseUrl();
  const suffix = chapter ? `/documentation/${chapter}` : '/documentation';
  return `${base}/${safeLocale}${suffix}`;
}
