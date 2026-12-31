'use client';

import { useEffect } from 'react';
import { isNativeApp } from '../../utils/platform';

function detectMobileMode(): boolean {
  if (typeof window === 'undefined') return false;
  if (isNativeApp()) return true;
  if (window.matchMedia?.('(display-mode: standalone)')?.matches) return true;
  if (Boolean((navigator as Navigator & { standalone?: boolean }).standalone)) return true;
  if (window.matchMedia?.('(pointer: coarse)')?.matches) return true;
  if (window.matchMedia?.('(max-width: 900px)')?.matches) return true;
  return false;
}

/**
 * Blocks pinch-to-zoom, double-tap zoom, and iOS input-focus zoom
 * whenever the app is running in mobile mode (native Capacitor shell,
 * standalone PWA, touch devices, or mobile viewports <= 900px).
 * Desktop browsers with fine pointers remain unaffected.
 */
export function MobileZoomGuard() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const root = document.documentElement;
    let active = false;

    const applyModeAttribute = () => {
      active = detectMobileMode();
      if (active) {
        root.setAttribute('data-gts-mobile-mode', 'true');
      } else {
        root.removeAttribute('data-gts-mobile-mode');
      }
    };

    const preventGesture = (event: Event) => {
      if (!active) return;
      event.preventDefault();
    };

    const preventMultiTouch = (event: TouchEvent) => {
      if (!active) return;
      if (event.touches.length > 1) {
        event.preventDefault();
      }
    };

    const preventCtrlWheelZoom = (event: WheelEvent) => {
      if (!active) return;
      if (event.ctrlKey) {
        event.preventDefault();
      }
    };

    // Recover from iOS Safari visual-viewport drift after dismissing the
    // virtual keyboard on inputs so sticky top bars never remain nudged off-screen.
    const handleFocusOut = (event: FocusEvent) => {
      if (!active) return;
      const target = event.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') return;
      window.setTimeout(() => {
        const activeEl = document.activeElement as HTMLElement | null;
        if (
          activeEl &&
          (activeEl.tagName === 'INPUT' ||
            activeEl.tagName === 'TEXTAREA' ||
            activeEl.tagName === 'SELECT')
        ) {
          return;
        }
        const vv = window.visualViewport;
        if (vv && vv.offsetTop > 0) {
          window.scrollBy({ top: -vv.offsetTop, left: 0, behavior: 'auto' });
        }
      }, 120);
    };

    applyModeAttribute();

    const coarseMq = window.matchMedia?.('(pointer: coarse)');
    const widthMq = window.matchMedia?.('(max-width: 900px)');
    const standaloneMq = window.matchMedia?.('(display-mode: standalone)');

    coarseMq?.addEventListener?.('change', applyModeAttribute);
    widthMq?.addEventListener?.('change', applyModeAttribute);
    standaloneMq?.addEventListener?.('change', applyModeAttribute);
    window.addEventListener('resize', applyModeAttribute, { passive: true });
    document.addEventListener('focusout', handleFocusOut, { passive: true });

    // iOS Safari & WKWebView proprietary pinch gesture events
    document.addEventListener('gesturestart', preventGesture, { passive: false });
    document.addEventListener('gesturechange', preventGesture, { passive: false });
    document.addEventListener('gestureend', preventGesture, { passive: false });

    // Multi-finger pinch zoom across iOS & Android
    document.addEventListener('touchstart', preventMultiTouch, { passive: false });
    document.addEventListener('touchmove', preventMultiTouch, { passive: false });

    // Trackpad/browser pinch-to-zoom while in mobile viewport
    window.addEventListener('wheel', preventCtrlWheelZoom, { passive: false });

    return () => {
      root.removeAttribute('data-gts-mobile-mode');
      coarseMq?.removeEventListener?.('change', applyModeAttribute);
      widthMq?.removeEventListener?.('change', applyModeAttribute);
      standaloneMq?.removeEventListener?.('change', applyModeAttribute);
      window.removeEventListener('resize', applyModeAttribute);
      document.removeEventListener('focusout', handleFocusOut);
      document.removeEventListener('gesturestart', preventGesture);
      document.removeEventListener('gesturechange', preventGesture);
      document.removeEventListener('gestureend', preventGesture);
      document.removeEventListener('touchstart', preventMultiTouch);
      document.removeEventListener('touchmove', preventMultiTouch);
      window.removeEventListener('wheel', preventCtrlWheelZoom);
    };
  }, []);

  return null;
}
