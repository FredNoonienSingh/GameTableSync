'use client';

import { useTranslations, useLocale } from 'next-intl';
import { Container, Title, Text, Badge, Stack, Paper, Button, Group } from '@mantine/core';
import { motion } from 'framer-motion';
import { IconArrowLeft, IconSettings } from '@tabler/icons-react';
import { AnimatedBackground, LandingNavbar, SimpleHeader, CommandForgeGraphic, Footer } from '@gts/ui';

export default function DemoPage() {
  const t = useTranslations('Common.DemoPage');
  const tFooter = useTranslations('Common.footer');
  const locale = useLocale();

  return (
    <main className="gts-landing-main">
      <LandingNavbar />
      <AnimatedBackground />
      <SimpleHeader href={`/${locale}`} />

      <Container size="md" py={{ base: 40, md: 80 }} className="gts-demo-container">
        <Paper p={{ base: 'xl', sm: '3.5rem' }} radius="md" w="100%" className="gts-demo-paper">
          <Stack align="center" ta="center" gap="lg">
            <CommandForgeGraphic />

            <Badge color="cyan" variant="outline" size="lg" className="gts-demo-badge">
              {t('badge')}
            </Badge>

            <Title order={1} className="brand-logo gts-demo-title">
              {t('title')}
            </Title>

            <Text size="md" c="gray.3" maw={560} lh={1.6}>
              {t('description')}
            </Text>

            <Group gap="xs" px="md" py={8} className="gts-demo-status-pill">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
                className="gts-demo-spinner"
              >
                <IconSettings size={16} />
              </motion.div>
              <Text size="xs" c="cyan.3" className="brand-logo gts-demo-status-text">
                {t('status')}
              </Text>
            </Group>

            <Button
              component="a"
              href={`/${locale}`}
              variant="outline"
              color="brandBlue.5"
              size="md"
              leftSection={<IconArrowLeft size={18} />}
              mt="sm"
            >
              {t('back')}
            </Button>
          </Stack>
        </Paper>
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