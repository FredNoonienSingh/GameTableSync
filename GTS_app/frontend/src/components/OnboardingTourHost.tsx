'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  IconLayoutDashboard,
  IconMapPin,
  IconSparkles,
  IconSwords,
  IconTrophy,
  IconUserCircle,
} from '@tabler/icons-react';
import {
  OnboardingTour,
  ONBOARDING_TOUR_PENDING_KEY,
  ONBOARDING_TOUR_PREVIEW_EVENT,
  type OnboardingTourStep,
} from '@gts/ui';
import { useAuth } from '../context/AuthContext';

export function OnboardingTourHost() {
  const { token } = useAuth();
  const t = useTranslations('App.onboardingTour');
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPreview = () => setOpened(true);
    window.addEventListener(ONBOARDING_TOUR_PREVIEW_EVENT, onPreview);
    return () => {
      window.removeEventListener(ONBOARDING_TOUR_PREVIEW_EVENT, onPreview);
    };
  }, []);

  useEffect(() => {
    if (!token || typeof window === 'undefined') return;
    const pending = window.localStorage.getItem(ONBOARDING_TOUR_PENDING_KEY) === '1';
    if (!pending) return;

    let cancelled = false;
    fetch('/api/platform/features')
      .then((res) => (res.ok ? res.json() : { onboarding_tour_enabled: true }))
      .then((data) => {
        if (cancelled) return;
        if (data?.onboarding_tour_enabled) {
          setOpened(true);
        } else {
          window.localStorage.removeItem(ONBOARDING_TOUR_PENDING_KEY);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setOpened(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const dismissTour = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(ONBOARDING_TOUR_PENDING_KEY);
    }
    setOpened(false);
  }, []);

  const steps: OnboardingTourStep[] = useMemo(
    () => [
      {
        key: 'welcome',
        badge: t('steps.welcome.badge'),
        title: t('steps.welcome.title'),
        description: t('steps.welcome.description'),
        icon: <IconSparkles size={15} />,
      },
      {
        key: 'dashboard',
        selector: '[data-tour="nav-dashboard"]',
        badge: t('steps.dashboard.badge'),
        title: t('steps.dashboard.title'),
        description: t('steps.dashboard.description'),
        icon: <IconLayoutDashboard size={15} />,
      },
      {
        key: 'games',
        selector: '[data-tour="nav-games"]',
        badge: t('steps.games.badge'),
        title: t('steps.games.title'),
        description: t('steps.games.description'),
        icon: <IconSwords size={15} />,
      },
      {
        key: 'tournaments',
        selector: '[data-tour="nav-tournaments"]',
        badge: t('steps.tournaments.badge'),
        title: t('steps.tournaments.title'),
        description: t('steps.tournaments.description'),
        icon: <IconTrophy size={15} />,
      },
      {
        key: 'locations',
        selector: '[data-tour="nav-locations"]',
        badge: t('steps.locations.badge'),
        title: t('steps.locations.title'),
        description: t('steps.locations.description'),
        icon: <IconMapPin size={15} />,
      },
      {
        key: 'account',
        selector: '[data-tour="nav-account"]',
        badge: t('steps.account.badge'),
        title: t('steps.account.title'),
        description: t('steps.account.description'),
        icon: <IconUserCircle size={15} />,
      },
    ],
    [t]
  );

  return (
    <OnboardingTour
      opened={opened}
      steps={steps}
      labels={{
        stepOf: String(t.raw('stepOf')),
        skip: t('skip'),
        back: t('back'),
        next: t('next'),
        finish: t('finish'),
        closeAria: t('closeAria'),
      }}
      onClose={dismissTour}
      onComplete={dismissTour}
    />
  );
}
