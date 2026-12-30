import type { Metadata, Viewport } from 'next';
import '@mantine/core/styles.css';
import '@mantine/dates/styles.css';
import '@gts/ui/styles.css';
import { MantineProvider, mantineHtmlProps } from '@mantine/core';
import { DemoWatermark, Footer, MobileZoomGuard, theme } from '@gts/ui';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Orbitron } from 'next/font/google';
import { routing } from '../../i18n/routing';
import { AuthProvider } from '../../context/AuthContext';
import { OnboardingTourHost } from '../../components/OnboardingTourHost';
import { getLegalPageUrl } from '../../lib/legalUrl';
import { getPublicSiteOrigin } from '../../lib/ogHelpers';

const orbitron = Orbitron({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-orbitron',
});

export const metadata: Metadata = {
  metadataBase: new URL(getPublicSiteOrigin()),
  title: 'GameTableSync | Command Hub',
  description: 'Club, Store, Pickup Game, Tournament & Campaign Command Hub',
  applicationName: 'GameTableSync',
  openGraph: {
    siteName: 'GameTableSync',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
  },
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

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#070d1a',
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as any)) {
    notFound();
  }

  const [messages, tApp] = await Promise.all([
    getMessages(),
    getTranslations({ locale, namespace: 'App' }),
  ]);

  return (
    <html
      lang={locale}
      {...mantineHtmlProps}
      data-locales={routing.locales.join(',')}
      className={orbitron.variable}
      data-mantine-color-scheme="dark"
    >
      <body>
        <NextIntlClientProvider messages={messages}>
          <MantineProvider theme={theme} defaultColorScheme="dark">
            <AuthProvider>
              <div className="gts-app-frame">
                <MobileZoomGuard />
                <DemoWatermark
                  badge={tApp('demoWatermark.badge')}
                  watermarkText={tApp('demoWatermark.watermarkText')}
                  hint={tApp('demoWatermark.hint')}
                />
                <OnboardingTourHost />
                <div className="gts-app-frame-main">{children}</div>
                <Footer
                  imprintHref={getLegalPageUrl(locale, 'imprint')}
                  privacyHref={getLegalPageUrl(locale, 'privacy')}
                  termsHref={getLegalPageUrl(locale, 'terms')}
                  labels={{
                    rights: tApp('footer.copyright'),
                    imprint: tApp('footer.imprint'),
                    privacy: tApp('footer.privacy'),
                    terms: tApp('footer.terms'),
                  }}
                />
              </div>
            </AuthProvider>
          </MantineProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}