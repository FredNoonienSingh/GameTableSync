'use client';

import React from 'react';
import { Box } from '@mantine/core';

export type FeedGraphicKind = 'global' | 'announcement' | 'event' | 'tournament' | 'campaign' | 'game';

export interface FeedTypeGraphicProps {
  kind: FeedGraphicKind;
  size?: 'sm' | 'md';
}

export function FeedTypeGraphic({ kind, size = 'md' }: FeedTypeGraphicProps) {
  return (
    <Box
      className="gts-feed-graphic-frame"
      data-size={size}
      data-graphic-kind={kind}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="gts-feed-graphic-svg"
      >
        {/* Subtle HUD corner brackets */}
        <path
          d="M6 14V6H14M50 6H58V14M58 50V58H50M14 58H6V50"
          className="gts-feed-graphic-reticle"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {kind === 'global' && (
          <>
            {/* Broadcast tower / platform transmission */}
            <circle cx="32" cy="24" r="4" className="gts-feed-graphic-accent" strokeWidth="2" />
            <path
              d="M23 17C19 21 19 27 23 31M41 17C45 21 45 27 41 31"
              className="gts-feed-graphic-accent"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M17 12C11 18 11 30 17 36M47 12C53 18 53 30 47 36"
              className="gts-feed-graphic-primary"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M32 28L23 52H41L32 28ZM26.5 43H37.5"
              className="gts-feed-graphic-primary"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </>
        )}

        {kind === 'announcement' && (
          <>
            {/* Tactical megaphone / store broadcast */}
            <path
              d="M15 28H24L40 17V47L24 36H15C13.3 36 12 34.7 12 33V31C12 29.3 13.3 28 15 28Z"
              className="gts-feed-graphic-primary"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <path
              d="M21 36L24 48H29L26 36"
              className="gts-feed-graphic-primary"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M46 25C49 28 49 36 46 39M51 20C56 26 56 38 51 44"
              className="gts-feed-graphic-accent"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </>
        )}

        {kind === 'event' && (
          <>
            {/* Calendar grid + event star beacon */}
            <rect
              x="13"
              y="16"
              width="38"
              height="35"
              rx="4"
              className="gts-feed-graphic-primary"
              strokeWidth="1.8"
            />
            <path
              d="M13 26H51M22 11V19M42 11V19"
              className="gts-feed-graphic-primary"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M32 31L34.3 36.2L40 36.7L35.6 40.4L37 46L32 43L27 46L28.4 40.4L24 36.7L29.7 36.2L32 31Z"
              className="gts-feed-graphic-accent"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </>
        )}

        {kind === 'tournament' && (
          <>
            {/* Championship chalice + bracket lines */}
            <path
              d="M21 15H43V25C43 31.5 38 36 32 36C26 36 21 31.5 21 25V15Z"
              className="gts-feed-graphic-primary"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <path
              d="M21 19H14C14 25 16.5 29 21 29M43 19H50C50 25 47.5 29 43 29"
              className="gts-feed-graphic-accent"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M32 36V46M23 50H41M26 46H38"
              className="gts-feed-graphic-primary"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <path
              d="M32 20L33.5 23.5L37 24L34.4 26.4L35.1 30L32 28.2L28.9 30L29.6 26.4L27 24L30.5 23.5L32 20Z"
              className="gts-feed-graphic-accent"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </>
        )}

        {kind === 'campaign' && (
          <>
            {/* Narrative compass star inside tactical ring */}
            <circle cx="32" cy="32" r="18" className="gts-feed-graphic-primary" strokeWidth="1.8" />
            <path
              d="M32 16L36.5 27.5L48 32L36.5 36.5L32 48L27.5 36.5L16 32L27.5 27.5L32 16Z"
              className="gts-feed-graphic-accent"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <circle cx="32" cy="32" r="3" className="gts-feed-graphic-primary" strokeWidth="1.6" />
          </>
        )}

        {kind === 'game' && (
          <>
            {/* Crossed tactical blades over hex emblem */}
            <polygon
              points="32,12 49,22 49,42 32,52 15,42 15,22"
              className="gts-feed-graphic-primary"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M22 42L42 22M36 22H42V28M42 42L22 22M28 22H22V28"
              className="gts-feed-graphic-accent"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="32" cy="32" r="3" className="gts-feed-graphic-primary" strokeWidth="1.6" />
          </>
        )}
      </svg>
    </Box>
  );
}
