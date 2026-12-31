// Terms Page

'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Container, Title, Text, Paper, Stack, Divider, Box } from '@mantine/core';
import { AnimatedBackground, LandingNavbar, SimpleHeader, Footer } from '@gts/ui';

export default function TermsPage() {
  const t = useTranslations('TermsPage');
  const tFooter = useTranslations('Common.footer');
  const locale = useLocale();

  const sections = [
    'scope',
    'services',
    'conduct',
    'suspension',
    'pricing',
    'liability',
    'final',
  ] as const;

  return (
    <main className="gts-landing-main">
      <LandingNavbar />
      <AnimatedBackground />
      <SimpleHeader href={`/${locale}`} />

      <Container size="md" py={{ base: 60, md: 100 }} className="gts-legal-container">
        <Stack gap="xl">
          <Box>
            <Title order={1} className="brand-logo gts-legal-title">
              {t('title')}
            </Title>
            <Text size="sm" c="gray.4" mt="xs">
              {t('lastUpdated')}
            </Text>
          </Box>

          <Paper
            p={{ base: 'lg', sm: 'xl' }}
            radius="md"
            className="gts-legal-paper"
            data-accent="warning"
          >
            <Stack gap="lg">
              <Text c="gray.3" size="sm" lh={1.7}>
                {t('intro')}
              </Text>

              {sections.map((key) => (
                <Box key={key}>
                  <Divider color="rgba(255, 255, 255, 0.08)" mb="lg" />
                  <Title order={3}   size="h4" mb="xs" className="brand-logo">
                    {t(`${key}.title`)}
                  </Title>
                  <Text c="gray.3" size="sm" lh={1.7} className="gts-pre-line">
                    {t(`${key}.text`)}
                  </Text>
                </Box>
              ))}
            </Stack>
          </Paper>
        </Stack>
      </Container>

      <Footer
        imprintHref={`/${locale}/imprint`}
        privacyHref={`/${locale}/privacy`}
        termsHref={`/${locale}/terms`}
        labels={{
          rights: tFooter('copyright'),
          imprint: tFooter('imprint'),
          privacy: tFooter('privacy'),
          terms: tFooter('terms'),
        }}
      />
    </main>
  );
}