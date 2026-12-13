'use client';

import React, { useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Container,
  Group,
  Paper,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import {
  IconCompass,
  IconDice5,
  IconHome,
} from '@tabler/icons-react';

export interface NotFoundViewLabels {
  eyebrow: string;
  title: string;
  subtitle: string;
  homeBtn: string;
  secondaryBtn?: string;
  rerollBtn: string;
  critFailMsg: string;
  critSuccessMsg: string;
  normalRollPrefix: string;
}

export interface NotFoundViewProps {
  homeHref: string;
  secondaryHref?: string;
  labels: NotFoundViewLabels;
}

export function NotFoundView({
  homeHref,
  secondaryHref,
  labels,
}: NotFoundViewProps) {
  const [roll, setRoll] = useState<number>(1);
  const [rolling, setRolling] = useState<boolean>(false);

  const handleReroll = () => {
    setRolling(true);
    const next = Math.floor(Math.random() * 20) + 1;
    setRoll(next);
    window.setTimeout(() => setRolling(false), 380);
  };

  const rollState = roll === 1 ? 'crit-fail' : roll === 20 ? 'crit-success' : 'normal';
  const rollMessage =
    roll === 1
      ? labels.critFailMsg
      : roll === 20
        ? labels.critSuccessMsg
        : `${labels.normalRollPrefix}: ${roll} / 20`;

  return (
    <Container size="sm" py="xl" className="gts-not-found-wrap gts-landing-content-z">
      <Paper p="xl" radius="lg" className="gts-panel-card gts-not-found-card">
        <Stack align="center" gap="lg" ta="center">
          <Badge
            variant="outline"
            size="sm"
            color={rollState === 'crit-success' ? 'teal' : rollState === 'crit-fail' ? 'red' : 'brandBlue'}
            className="gts-tier-badge"
          >
            {labels.eyebrow}
          </Badge>

          {/* Interactive D20 + Glowing 404 Emblem */}
          <Group justify="center" align="center" gap="xl" wrap="wrap">
            <Text className="gts-not-found-code brand-logo" aria-hidden="true">
              4
            </Text>

            <Box
              component="button"
              type="button"
              onClick={handleReroll}
              className={`gts-not-found-d20-btn ${rolling ? 'gts-not-found-d20-spin' : ''}`}
              data-state={rollState}
              aria-label={labels.rerollBtn}
            >
              <svg viewBox="0 0 200 200" className="gts-not-found-d20-svg">
                <polygon
                  points="100,10 182,55 182,145 100,190 18,145 18,55"
                  className="gts-not-found-d20-outer"
                />
                <polygon
                  points="100,40 156,136 44,136"
                  className="gts-not-found-d20-inner"
                />
                <line x1="100" y1="10" x2="100" y2="40" className="gts-not-found-d20-facet" />
                <line x1="182" y1="55" x2="156" y2="136" className="gts-not-found-d20-facet" />
                <line x1="18" y1="55" x2="44" y2="136" className="gts-not-found-d20-facet" />
                <line x1="100" y1="190" x2="156" y2="136" className="gts-not-found-d20-facet" />
                <line x1="100" y1="190" x2="44" y2="136" className="gts-not-found-d20-facet" />
                <text
                  x="100"
                  y="112"
                  textAnchor="middle"
                  className="gts-not-found-d20-num"
                >
                  {roll}
                </text>
              </svg>
            </Box>

            <Text className="gts-not-found-code brand-logo" aria-hidden="true">
              4
            </Text>
          </Group>

          <Badge
            size="md"
            variant="light"
            color={rollState === 'crit-success' ? 'teal' : rollState === 'crit-fail' ? 'red' : 'cyan'}
          >
            {rollMessage}
          </Badge>

          <Stack gap="xs" maw={480}>
            <Title order={1} className="brand-logo">
              {labels.title}
            </Title>
            <Text size="sm" c="dimmed">
              {labels.subtitle}
            </Text>
          </Stack>

          <Group justify="center" gap="sm" wrap="wrap" mt="xs">
            <Button
              component="a"
              href={homeHref}
              size="md"
              color="brandBlue"
              leftSection={<IconHome size={17} />}
            >
              {labels.homeBtn}
            </Button>

            {secondaryHref && labels.secondaryBtn && (
              <Button
                component="a"
                href={secondaryHref}
                size="md"
                variant="default"
                leftSection={<IconCompass size={17} />}
              >
                {labels.secondaryBtn}
              </Button>
            )}

            <Button
              size="md"
              variant="light"
              color={rollState === 'crit-success' ? 'teal' : 'cyan'}
              leftSection={<IconDice5 size={17} />}
              onClick={handleReroll}
            >
              {labels.rerollBtn}
            </Button>
          </Group>
        </Stack>
      </Paper>
    </Container>
  );
}
