'use client';

import { useEffect, useRef, useState } from 'react';
import { Badge, Group, Paper, Stack, Text } from '@mantine/core';
import { LaunchFireworks } from '../animations/LaunchFireworks';

export interface CountdownLabels {
  label: string;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  launchedBadge?: string;
  launchedTitle?: string;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const TARGET_DATE = new Date('2027-01-01T00:00:00').getTime();
const LAUNCH_DAY_WINDOW_MS = 24 * 60 * 60 * 1000;

export function LaunchCountdown({
  labels,
  forceCelebrate = false,
}: {
  labels: CountdownLabels;
  forceCelebrate?: boolean;
}) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [mounted, setMounted] = useState(false);
  const [isLaunched, setIsLaunched] = useState(false);
  const [showFireworks, setShowFireworks] = useState(false);
  const triggeredRef = useRef(false);

  useEffect(() => {
    setMounted(true);

    const isLocalHost =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

    const urlCelebrate = isLocalHost && params?.get('celebrate') === '1';
    const rawCelebrateIn = isLocalHost ? Number(params?.get('celebrateIn')) : NaN;
    const effectiveTarget =
      Number.isFinite(rawCelebrateIn) && rawCelebrateIn > 0 && rawCelebrateIn <= 3600
        ? Date.now() + Math.floor(rawCelebrateIn * 1000)
        : TARGET_DATE;

    if (forceCelebrate || urlCelebrate) {
      setIsLaunched(true);
      if (!triggeredRef.current) {
        triggeredRef.current = true;
        setShowFireworks(true);
      }
      return;
    }

    const updateTimer = () => {
      const now = Date.now();
      const rawDiff = effectiveTarget - now;

      if (rawDiff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        setIsLaunched(true);
        // Fire fireworks immediately on rollover or during the 24h launch day
        if (!triggeredRef.current && Math.abs(rawDiff) <= LAUNCH_DAY_WINDOW_MS) {
          triggeredRef.current = true;
          setShowFireworks(true);
        }
        return;
      }

      setTimeLeft({
        days: Math.floor(rawDiff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((rawDiff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((rawDiff / 1000 / 60) % 60),
        seconds: Math.floor((rawDiff / 1000) % 60),
      });
    };

    updateTimer();
    const timerId = setInterval(updateTimer, 250);
    return () => clearInterval(timerId);
  }, [forceCelebrate]);

  const units = [
    { value: timeLeft.days, label: labels.days },
    { value: timeLeft.hours, label: labels.hours },
    { value: timeLeft.minutes, label: labels.minutes },
    { value: timeLeft.seconds, label: labels.seconds },
  ];

  return (
    <>
      <LaunchFireworks
        active={showFireworks}
        onComplete={() => setShowFireworks(false)}
      />

      {mounted && isLaunched ? (
        <Stack align="center" gap="xs" mt="lg">
          <Paper radius="md" className="gts-countdown-launched-banner">
            <Stack align="center" gap={6}>
              <Badge
                variant="outline"
                size="sm"
                className="brand-logo gts-status-badge"
                data-tone="accent"
              >
                {labels.launchedBadge || 'SYSTEM ONLINE'}
              </Badge>
              <Text fw={900} ta="center" className="brand-logo gts-countdown-launched-title">
                {labels.launchedTitle || 'GAMETABLESYNC IS LIVE!'}
              </Text>
            </Stack>
          </Paper>
        </Stack>
      ) : (
        <Stack align="center" gap="sm" mt="lg">
          <Text size="xs" c="brandCyan.4" className="brand-logo gts-countdown-header">
            {labels.label} — 01.01.2027
          </Text>

          <Group gap="sm" justify="center" wrap="wrap">
            {units.map((unit) => (
              <Paper
                key={unit.label}
                px={{ base: 'md', sm: 'lg' }}
                py="sm"
                radius="md"
                className="gts-countdown-box"
              >
                <Stack gap={2} align="center">
                  <Text className="brand-logo gts-countdown-value">
                    {mounted ? String(unit.value).padStart(2, '0') : '--'}
                  </Text>
                  <Text size="xs" c="brandBlue.4" className="brand-logo gts-countdown-unit">
                    {unit.label}
                  </Text>
                </Stack>
              </Paper>
            ))}
          </Group>
        </Stack>
      )}
    </>
  );
}
