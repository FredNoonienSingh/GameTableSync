import type { Metadata } from 'next';
import deSeo from '../../messages/de/seo.json';
import enSeo from '../../messages/en/seo.json';
import frSeo from '../../messages/fr/seo.json';
import plSeo from '../../messages/pl/seo.json';

export const SEO_LOCALES = ['de', 'en', 'fr', 'pl'] as const;
export type SeoLocale = (typeof SEO_LOCALES)[number];
export type SeoPageKey = keyof typeof deSeo;

const SEO_CATALOGS: Record<SeoLocale, typeof deSeo> = {
  de: deSeo,
  en: enSeo,
  fr: frSeo,
  pl: plSeo,
};

const OG_LOCALE_MAP: Record<SeoLocale, string> = {
  de: 'de_DE',
  en: 'en_US',
  fr: 'fr_FR',
  pl: 'pl_PL',
};

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://gametablesync.com'
).replace(/\/+$/, '');

export function resolveSeoLocale(rawLocale: string): SeoLocale {
  return (SEO_LOCALES as readonly string[]).includes(rawLocale)
    ? (rawLocale as SeoLocale)
    : 'en';
}

/**
 * Builds complete, localized Next.js Metadata (title, description, canonical,
 * 5 hreflang alternates, og:site_name, OpenGraph, and Twitter card) for any landing route.
 */
export function buildPageMetadata(
  rawLocale: string,
  pageKey: SeoPageKey,
  routePath: string
): Metadata {
  const loc = resolveSeoLocale(rawLocale);
  const entry = SEO_CATALOGS[loc][pageKey] || SEO_CATALOGS.en[pageKey];
  const normalizedPath = routePath ? (routePath.startsWith('/') ? routePath : `/${routePath}`) : '';
  const canonicalUrl = `${SITE_URL}/${loc}${normalizedPath}`;

  const languages: Record<string, string> = {};
  for (const l of SEO_LOCALES) {
    languages[l] = `${SITE_URL}/${l}${normalizedPath}`;
  }
  languages['x-default'] = `${SITE_URL}/en${normalizedPath}`;

  return {
    metadataBase: new URL(SITE_URL),
    title: entry.title,
    description: entry.description,
    applicationName: 'GameTableSync',
    alternates: {
      canonical: canonicalUrl,
      languages,
    },
    openGraph: {
      title: entry.title,
      description: entry.description,
      url: canonicalUrl,
      siteName: 'GameTableSync',
      locale: OG_LOCALE_MAP[loc],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: entry.title,
      description: entry.description,
    },
  };
}
