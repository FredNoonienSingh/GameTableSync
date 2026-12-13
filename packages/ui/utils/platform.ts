'use client';

import { useEffect, useState } from 'react';

export type NativePlatform = 'ios' | 'android' | 'web';

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
}

function getCapacitor(): CapacitorGlobal | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
}

/**
 * Returns true only when running inside the Capacitor iOS or Android native shell.
 * Safe to call during SSR and on regular web browsers (always returns false).
 */
export function isNativeApp(): boolean {
  try {
    return Boolean(getCapacitor()?.isNativePlatform?.());
  } catch {
    return false;
  }
}

/**
 * Returns 'ios', 'android', or 'web'. Safe during SSR (returns 'web').
 */
export function getNativePlatform(): NativePlatform {
  try {
    const cap = getCapacitor();
    if (!cap?.isNativePlatform?.()) return 'web';
    const platform = cap.getPlatform?.();
    if (platform === 'ios' || platform === 'android') return platform;
    return 'web';
  } catch {
    return 'web';
  }
}

/**
 * Hydration-safe React hook for conditionally hiding web-only UI
 * (e.g. CookieBanner, marketing Footer, in-app Stripe checkout) inside the native app.
 */
export function useIsNativeApp(): boolean {
  const [native, setNative] = useState(false);

  useEffect(() => {
    setNative(isNativeApp());
  }, []);

  return native;
}

/**
 * Resolves the canonical GameTableSync web platform base URL.
 * Priority: NEXT_PUBLIC_APP_URL env var -> local dev (:3001) -> https://app.gametablesync.com
 */
export function getPlatformBaseUrl(): string {
  const envUrl =
    typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_APP_URL
      ? process.env.NEXT_PUBLIC_APP_URL.trim().replace(/\/+$/, '')
      : '';
  if (envUrl) return envUrl;

  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return `http://${host}:3001`;
    }
  }
  return 'https://app.gametablesync.com';
}

/**
 * Hydration-safe hook returning the GameTableSync platform base URL.
 */
export function usePlatformBaseUrl(): string {
  const [url, setUrl] = useState<string>(() => {
    const envUrl =
      typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_APP_URL
        ? process.env.NEXT_PUBLIC_APP_URL.trim().replace(/\/+$/, '')
        : '';
    return envUrl || 'https://app.gametablesync.com';
  });

  useEffect(() => {
    setUrl(getPlatformBaseUrl());
  }, []);

  return url;
}

/**
 * Official commercial launch timestamp (01.01.2027 00:00:00 UTC).
 * License purchases / buy buttons remain greyed out until this date.
 */
export const LAUNCH_DATE_UTC_MS = Date.UTC(2027, 0, 1, 0, 0, 0);

/**
 * Returns true while we are before the 01.01.2027 commercial launch date.
 */
export function isPreLaunch(nowMs: number = Date.now()): boolean {
  return nowMs < LAUNCH_DATE_UTC_MS;
}

/**
 * Resolves the GameTableSync public demo instance base URL.
 * Priority: NEXT_PUBLIC_DEMO_URL env var -> local dev (:3001) -> https://demo.gametablesync.com
 */
export function getDemoPlatformBaseUrl(): string {
  const envUrl =
    typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_DEMO_URL
      ? process.env.NEXT_PUBLIC_DEMO_URL.trim().replace(/\/+$/, '')
      : '';
  if (envUrl) return envUrl;

  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return `http://${host}:3001`;
    }
  }
  return 'https://demo.gametablesync.com';
}

/**
 * Hydration-safe hook returning the GameTableSync demo platform base URL.
 */
export function useDemoPlatformBaseUrl(): string {
  const [url, setUrl] = useState<string>(() => {
    const envUrl =
      typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_DEMO_URL
        ? process.env.NEXT_PUBLIC_DEMO_URL.trim().replace(/\/+$/, '')
        : '';
    return envUrl || 'https://demo.gametablesync.com';
  });

  useEffect(() => {
    setUrl(getDemoPlatformBaseUrl());
  }, []);

  return url;
}

/**
 * Returns the active platform target URL for marketing CTAs:
 * - Before 01.01.2027 (pre-launch): routes to demo.gametablesync.com
 * - From 01.01.2027 onward (live launch): automatically switches to app.gametablesync.com
 */
export function getActivePlatformBaseUrl(nowMs: number = Date.now()): string {
  return isPreLaunch(nowMs) ? getDemoPlatformBaseUrl() : getPlatformBaseUrl();
}

/**
 * Hydration-safe hook returning the active platform target URL
 * (demo.gametablesync.com before 01.01.2027, app.gametablesync.com once live).
 */
export function useActivePlatformBaseUrl(): string {
  const [url, setUrl] = useState<string>(() => {
    if (isPreLaunch()) {
      const demoEnv =
        typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_DEMO_URL
          ? process.env.NEXT_PUBLIC_DEMO_URL.trim().replace(/\/+$/, '')
          : '';
      return demoEnv || 'https://demo.gametablesync.com';
    }
    const appEnv =
      typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_APP_URL
        ? process.env.NEXT_PUBLIC_APP_URL.trim().replace(/\/+$/, '')
        : '';
    return appEnv || 'https://app.gametablesync.com';
  });

  useEffect(() => {
    setUrl(getActivePlatformBaseUrl());
  }, []);

  return url;
}

/**
 * Detects whether the current browser session is running on the public demo host
 * (demo.gametablesync.com, demo.localhost, or NEXT_PUBLIC_DEMO_MODE=true).
 */
export function isDemoHost(): boolean {
  if (
    typeof process !== 'undefined' &&
    process.env?.NEXT_PUBLIC_DEMO_MODE?.toLowerCase() === 'true'
  ) {
    return true;
  }
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host === 'demo.gametablesync.com' || host === 'demo.localhost';
}

/**
 * Hydration-safe hook that returns true only on the demo instance.
 */
export function useIsDemoInstance(): boolean {
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    setIsDemo(isDemoHost());
  }, []);

  return isDemo;
}
