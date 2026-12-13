'use client';

import React from 'react';
import { useIsDemoInstance } from '../../utils/platform';

export interface DemoWatermarkProps {
  /** Short pill label, e.g. "DEMO SANDBOX" */
  badge: string;
  /** Subtle background watermark text, e.g. "DEMO" */
  watermarkText: string;
  /** Optional helper hint, e.g. "demo@demo.de / demo" */
  hint?: string;
  /** Force rendering regardless of hostname (e.g. for /dev showcase) */
  forceShow?: boolean;
}

/**
 * Non-blocking watermark & floating status badge shown exclusively on
 * demo.gametablesync.com so visitors always know they are in the mock sandbox.
 */
export function DemoWatermark({
  badge,
  watermarkText,
  hint,
  forceShow = false,
}: DemoWatermarkProps) {
  const isDemo = useIsDemoInstance();

  if (!forceShow && !isDemo) {
    return null;
  }

  const watermarkTiles = Array.from({ length: 18 }, (_, index) => index);

  return (
    <>
      <div className="gts-demo-watermark-layer" aria-hidden="true">
        {watermarkTiles.map((idx) => (
          <span key={idx} className="gts-demo-watermark-text brand-logo">
            {watermarkText}
          </span>
        ))}
      </div>
      <aside className="gts-demo-watermark-pill" aria-label={badge}>
        <span className="gts-demo-watermark-dot" aria-hidden="true" />
        <span className="gts-demo-watermark-badge brand-logo">{badge}</span>
        {hint ? <span className="gts-demo-watermark-hint">{hint}</span> : null}
      </aside>
    </>
  );
}
