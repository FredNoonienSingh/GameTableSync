'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Stack, Text, Box } from '@mantine/core';
import { animate, motion, useMotionValue, useScroll, useTransform } from 'framer-motion';
import { gtsPureLogo } from '@gts/ui';

export interface BrandHeaderProps {
  logoSrc?: string | { src: string; height: number; width: number };
}

export function BrandHeader({ logoSrc = gtsPureLogo }: BrandHeaderProps) {
  const [imgError, setImgError] = useState(false);
  const { scrollY } = useScroll();

  // One-shot intro sweep on mount (plays once on load, then hands off seamlessly to scroll)
  const introShimmer = useMotionValue(0);
  const introPulse = useMotionValue(0);

  useEffect(() => {
    const shimmerCtrl = animate(introShimmer, 1, {
      duration: 1.4,
      delay: 0.2,
      ease: 'easeInOut',
      onComplete: () => {
        // Shimmer band is off-canvas at both 0 (180%) and 1 (-80%), so resetting to 0 is seamless
        introShimmer.set(0);
      },
    });
    const pulseCtrl = animate(introPulse, [0, 1, 0], {
      duration: 1.4,
      delay: 0.2,
      ease: 'easeInOut',
    });

    return () => {
      shimmerCtrl.stop();
      pulseCtrl.stop();
    };
  }, [introShimmer, introPulse]);

  const logoShimmerPos = useTransform(
    [scrollY, introShimmer],
    ([s, i]: number[]) => {
      const progress = Math.min(1, Math.max(s / 450, i));
      const pct = 180 - progress * 260;
      return `${pct}% ${pct}%`;
    }
  );

  const textShimmerPos = useTransform(
    [scrollY, introPulse],
    ([s, p]: number[]) => {
      const progress = Math.min(1, Math.max(s / 450, p));
      return `${progress * 100}% 50%`;
    }
  );

  const logoRotateX = useTransform(
    [scrollY, introPulse],
    ([s, p]: number[]) => Math.min(12, Math.max((s / 450) * 12, p * 10))
  );

  const logoScale = useTransform(
    [scrollY, introPulse],
    ([s, p]: number[]) => 1 + Math.min(0.05, Math.max((s / 450) * 0.05, p * 0.045))
  );

  const maskUrl = typeof logoSrc === 'string' ? logoSrc : logoSrc?.src;

  return (
    <Stack align="center" gap="xs" mb="md">
      {logoSrc && !imgError && (
        <motion.div
          className="gts-brand-logo-wrap"
          style={{
            rotateX: logoRotateX,
            scale: logoScale,
          }}
        >
          <Image
            src={logoSrc}
            alt="GameTableSync Icon"
            fill
            priority
            sizes="(max-width: 768px) 160px, 250px"
            className="gts-brand-logo-img"
            onError={() => setImgError(true)}
          />
          {maskUrl && (
            <motion.div
              className="gts-brand-logo-shimmer"
              style={{
                backgroundPosition: logoShimmerPos,
                WebkitMaskImage: `url(${maskUrl})`,
                maskImage: `url(${maskUrl})`,
              }}
            />
          )}
        </motion.div>
      )}

      <Box className="gts-brand-text-box">
        <motion.div
          className="gts-brand-text-shimmer"
          style={{ backgroundPosition: textShimmerPos }}
        >
          <Text component="span" className="brand-logo gts-brand-title">
            GameTableSync
          </Text>
        </motion.div>
      </Box>
    </Stack>
  );
}
