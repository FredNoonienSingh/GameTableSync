import '@mantine/core/styles.css';
import '@gts/ui/styles.css'; // Ensure global tokens load in SSR head, not lazily via client components
import type { Metadata, Viewport } from 'next';
import { routing } from '@/i18n/routing';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { MantineProvider, mantineHtmlProps } from '@mantine/core';
import { theme } from '@gts/ui';
import { Orbitron } from 'next/font/google';
import { buildPageMetadata, SITE_URL } from '@/lib/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const base = buildPageMetadata(locale, 'home', '');
  return {
    ...base,
    manifest: '/manifest.webmanifest',
    appleWebApp: {
      capable: true,
      title: 'GameTableSync',
      statusBarStyle: 'black-translucent',
    },
    icons: {
      icon: [{ url: '/icon.png', sizes: '512x512', type: 'image/png' }],
      apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
    },
  };
}

export const viewport: Viewport = {
  themeColor: '#070d1a',
};

const orbitron = Orbitron({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  variable: '--font-orbitron',
});

const WEBSITE_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'GameTableSync',
  alternateName: 'GTS',
  url: `${SITE_URL}/`,
};

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
    notFound();
  }

  const messages = await getMessages();

  return (
    <html
      {...mantineHtmlProps}
      lang={locale}
      data-mantine-color-scheme="dark"
      data-locales={routing.locales.join(',')}
      className={`${orbitron.className} ${orbitron.variable}`}
    >
      <head>
        {/* Critical First-Paint Style: Guarantees #0f100c before external CSS chunks parse */}
        <style>{`
          :root, html[data-mantine-color-scheme="dark"], html:not([data-mantine-color-scheme="light"]) {
            --gts-bg-canvas: #0f100c;
            --gts-text-body: #e9ecef;
            background-color: #0f100c;
            color-scheme: dark;
          }
          html[data-mantine-color-scheme="light"] {
            --gts-bg-canvas: #f4f6fb;
            --gts-text-body: #1e293b;
            background-color: #f4f6fb;
            color-scheme: light;
          }
          body {
            background-color: var(--gts-bg-canvas) !important;
            color: var(--gts-text-body) !important;
            margin: 0;
          }
          .brand-logo {
            font-family: var(--font-orbitron), 'Orbitron', sans-serif;
          }
        `}</style>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_JSON_LD) }}
        />
      </head>
      <body>
        <NextIntlClientProvider messages={messages}>
          <MantineProvider theme={theme} defaultColorScheme="dark">
            {children}
          </MantineProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
