'use client';

import React, { useCallback, useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  Paper,
  Progress,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconSparkles,
  IconX,
} from '@tabler/icons-react';

export const ONBOARDING_TOUR_PENDING_KEY = 'gts_pending_onboarding_tour';
export const ONBOARDING_TOUR_PREVIEW_EVENT = 'gts-onboarding-tour-preview';

export function markOnboardingTourPending(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ONBOARDING_TOUR_PENDING_KEY, '1');
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function triggerOnboardingTourPreview(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(ONBOARDING_TOUR_PREVIEW_EVENT));
}

export interface OnboardingTourStep {
  key: string;
  /** Optional CSS selector (e.g. '[data-tour="nav-games"]') to spotlight on desktop */
  selector?: string;
  badge: string;
  title: string;
  description: string;
  icon?: ReactNode;
}

export interface OnboardingTourLabels {
  stepOf: string;
  skip: string;
  back: string;
  next: string;
  finish: string;
  closeAria: string;
}

export interface OnboardingTourProps {
  opened: boolean;
  steps: OnboardingTourStep[];
  labels: OnboardingTourLabels;
  onClose: () => void;
  onComplete: () => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
  cardTop: number;
  cardLeft: number;
}

const CARD_MAX_WIDTH = 400;
const VIEWPORT_MARGIN = 16;
const SPOTLIGHT_PAD = 8;

export function OnboardingTour({
  opened,
  steps,
  labels,
  onClose,
  onComplete,
}: OnboardingTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);

  const totalSteps = steps.length;
  const activeStep = steps[stepIndex] || steps[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex >= totalSteps - 1;

  useEffect(() => {
    if (opened) {
      setStepIndex(0);
    }
  }, [opened]);

  const measureTarget = useCallback(() => {
    if (!opened || typeof window === 'undefined' || !activeStep?.selector) {
      setRect(null);
      return;
    }

    const el = document.querySelector<HTMLElement>(activeStep.selector);
    if (!el) {
      setRect(null);
      return;
    }

    const box = el.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) {
      setRect(null);
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const spotTop = Math.max(4, box.top - SPOTLIGHT_PAD);
    const spotLeft = Math.max(4, box.left - SPOTLIGHT_PAD);
    const spotWidth = Math.min(vw - spotLeft - 4, box.width + SPOTLIGHT_PAD * 2);
    const spotHeight = Math.min(vh - spotTop - 4, box.height + SPOTLIGHT_PAD * 2);

    const cardWidth = Math.min(CARD_MAX_WIDTH, vw - VIEWPORT_MARGIN * 2);
    const estimatedCardHeight = 250;
    const spaceBelow = vh - (spotTop + spotHeight);
    const placeBelow = spaceBelow >= estimatedCardHeight || spotTop < estimatedCardHeight;

    const cardTop = placeBelow
      ? Math.min(vh - estimatedCardHeight - VIEWPORT_MARGIN, spotTop + spotHeight + 14)
      : Math.max(VIEWPORT_MARGIN, spotTop - estimatedCardHeight - 14);

    const centeredLeft = spotLeft + spotWidth / 2 - cardWidth / 2;
    const cardLeft = Math.max(
      VIEWPORT_MARGIN,
      Math.min(vw - cardWidth - VIEWPORT_MARGIN, centeredLeft)
    );

    setRect({
      top: spotTop,
      left: spotLeft,
      width: spotWidth,
      height: spotHeight,
      cardTop: Math.max(VIEWPORT_MARGIN, cardTop),
      cardLeft,
    });
  }, [opened, activeStep]);

  useLayoutEffect(() => {
    measureTarget();
  }, [measureTarget, stepIndex]);

  useEffect(() => {
    if (!opened || typeof window === 'undefined') return;
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [opened, measureTarget]);

  const handleNext = useCallback(() => {
    if (isLast) {
      onComplete();
    } else {
      setStepIndex((i) => Math.min(totalSteps - 1, i + 1));
    }
  }, [isLast, onComplete, totalSteps]);

  const handleBack = useCallback(() => {
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  useEffect(() => {
    if (!opened || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft' && !isFirst) {
        handleBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [opened, onClose, handleNext, handleBack, isFirst]);

  if (!opened || !activeStep) {
    return null;
  }

  const progressPct = totalSteps > 0 ? Math.round(((stepIndex + 1) / totalSteps) * 100) : 100;
  const stepCounterText = labels.stepOf
    .replace('{current}', String(stepIndex + 1))
    .replace('{total}', String(totalSteps));

  const dynamicSpotlightStyle: CSSProperties | undefined = rect
    ? ({
        '--tour-top': `${rect.top}px`,
        '--tour-left': `${rect.left}px`,
        '--tour-width': `${rect.width}px`,
        '--tour-height': `${rect.height}px`,
      } as CSSProperties)
    : undefined;

  const dynamicCardStyle: CSSProperties | undefined = rect
    ? ({
        '--tour-card-top': `${rect.cardTop}px`,
        '--tour-card-left': `${rect.cardLeft}px`,
      } as CSSProperties)
    : undefined;

  return (
    <Box className="gts-tour-root" role="dialog" aria-modal="true" aria-label={activeStep.title}>
      {rect ? (
        <>
          <Box className="gts-tour-click-shield" onClick={onClose} />
          <Box className="gts-tour-spotlight" style={dynamicSpotlightStyle} />
        </>
      ) : (
        <Box className="gts-tour-backdrop" onClick={onClose} />
      )}

      <Paper
        p="lg"
        radius="md"
        className={rect ? 'gts-panel-card gts-tour-card gts-tour-card-anchored' : 'gts-panel-card gts-tour-card gts-tour-card-centered'}
        style={dynamicCardStyle}
      >
        <Stack gap="sm">
          <Group justify="space-between" align="center" wrap="nowrap">
            <Group gap="xs" wrap="nowrap">
              <ThemeIcon size={28} radius="md" variant="default" className="gts-tour-icon">
                {activeStep.icon || <IconSparkles size={15} />}
              </ThemeIcon>
              <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                {activeStep.badge}
              </Badge>
            </Group>

            <Group gap="xs" wrap="nowrap">
              <Text size="xs" fw={700} className="brand-logo gts-text-muted">
                {stepCounterText}
              </Text>
              <ActionIcon
                variant="subtle"
                size="sm"
                className="gts-icon-btn"
                onClick={onClose}
                aria-label={labels.closeAria}
              >
                <IconX size={14} />
              </ActionIcon>
            </Group>
          </Group>

          <Progress value={progressPct} size="xs" radius="xl" className="gts-tour-progress" />

          <Title order={3} className="brand-logo gts-tour-title">
            {activeStep.title}
          </Title>

          <Text size="sm" className="gts-tour-description">
            {activeStep.description}
          </Text>

          <Group justify="space-between" align="center" mt="xs" wrap="wrap" gap="xs">
            <Button
              variant="subtle"
              size="xs"
              className="gts-btn-ghost"
              onClick={onClose}
            >
              {labels.skip}
            </Button>

            <Group gap="xs" wrap="nowrap">
              {!isFirst && (
                <Button
                  variant="default"
                  size="xs"
                  className="gts-btn-secondary"
                  leftSection={<IconArrowLeft size={14} />}
                  onClick={handleBack}
                >
                  {labels.back}
                </Button>
              )}
              <Button
                variant="default"
                size="xs"
                className="gts-btn-primary"
                rightSection={isLast ? <IconCheck size={14} /> : <IconArrowRight size={14} />}
                onClick={handleNext}
              >
                {isLast ? labels.finish : labels.next}
              </Button>
            </Group>
          </Group>
        </Stack>
      </Paper>
    </Box>
  );
}
