'use client';

import React from 'react';
import {
  Badge,
  Box,
  Container,
  Grid,
  Group,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconBrandAndroid,
  IconBrandApple,
  IconDeviceMobile,
} from '@tabler/icons-react';

export interface MobileAppsTeaserLabels {
  badge: string;
  comingSoonTag: string;
  title: string;
  description: string;
  iosStoreLabel: string;
  iosPlatformLabel: string;
  androidStoreLabel: string;
  androidPlatformLabel: string;
}

export interface MobileAppsTeaserBannerProps {
  labels: MobileAppsTeaserLabels;
}

export function MobileAppsTeaserBanner({ labels }: MobileAppsTeaserBannerProps) {
  return (
    <Box component="section" pt={{ base: 30, md: 50 }} className="gts-landing-content-z">
      <Container size="lg" w="100%">
        <Paper p={{ base: 'lg', md: 'xl' }} radius="md" w="100%" className="gts-mobile-apps-banner">
          <Grid align="center" gap="xl">
            <Grid.Col span={{ base: 12, md: 7 }}>
              <Stack gap="xs">
                <Group gap="xs" wrap="wrap">
                  <ThemeIcon size="sm" radius="md" variant="light" color="brandBlue">
                    <IconDeviceMobile size={15} />
                  </ThemeIcon>
                  <Badge variant="outline" size="sm" color="brandBlue.5" className="brand-logo">
                    {labels.badge}
                  </Badge>
                  <Badge variant="light" size="sm" color="cyan" className="brand-logo">
                    {labels.comingSoonTag}
                  </Badge>
                </Group>

                <Title order={3} className="brand-logo gts-army-title">
                  {labels.title}
                </Title>

                <Text size="sm" className="gts-text-secondary">
                  {labels.description}
                </Text>
              </Stack>
            </Grid.Col>

            <Grid.Col span={{ base: 12, md: 5 }}>
              <Stack gap="sm">
                <Paper p="sm" px="md" className="gts-store-pill-card">
                  <Group gap="md" wrap="nowrap">
                    <ThemeIcon size="xl" radius="md" variant="light" color="gray">
                      <IconBrandApple size={24} />
                    </ThemeIcon>
                    <Stack gap={1}>
                      <Text size="xs" className="gts-text-muted">
                        {labels.comingSoonTag}
                      </Text>
                      <Text size="sm" fw={700} className="brand-logo gts-text-heading">
                        {labels.iosStoreLabel}
                      </Text>
                      <Text size="xs" className="gts-text-secondary">
                        {labels.iosPlatformLabel}
                      </Text>
                    </Stack>
                  </Group>
                </Paper>

                <Paper p="sm" px="md" className="gts-store-pill-card">
                  <Group gap="md" wrap="nowrap">
                    <ThemeIcon size="xl" radius="md" variant="light" color="teal">
                      <IconBrandAndroid size={24} />
                    </ThemeIcon>
                    <Stack gap={1}>
                      <Text size="xs" className="gts-text-muted">
                        {labels.comingSoonTag}
                      </Text>
                      <Text size="sm" fw={700} className="brand-logo gts-text-heading">
                        {labels.androidStoreLabel}
                      </Text>
                      <Text size="xs" className="gts-text-secondary">
                        {labels.androidPlatformLabel}
                      </Text>
                    </Stack>
                  </Group>
                </Paper>
              </Stack>
            </Grid.Col>
          </Grid>
        </Paper>
      </Container>
    </Box>
  );
}
