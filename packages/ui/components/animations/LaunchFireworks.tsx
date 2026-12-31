'use client';

import { useEffect, useRef } from 'react';

export interface LaunchFireworksProps {
  /** Whether the fireworks celebration is currently active. */
  active: boolean;
  /** Duration in milliseconds before launching new rockets stops (existing particles still fade out). */
  durationMs?: number;
  /** Called once all rockets and particles have finished fading out. */
  onComplete?: () => void;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  radius: number;
  color: string;
  twinkle: boolean;
}

const PALETTE = [
  '#1864ff', // GTS Primary Blue
  '#29d4ff', // GTS Tactical Cyan
  '#e5c158', // GTS Gold
  '#ffffff', // Starburst White
  '#60a5fa', // Electric Sky
  '#fbbf24', // Warm Spark Amber
];

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function LaunchFireworks({
  active,
  durationMs = 18000,
  onComplete,
}: LaunchFireworksProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const startTime = performance.now();
    let lastLaunch = 0;
    let nextLaunchDelay = 120;
    let rafId = 0;

    const spawnRocket = (forcedX?: number) => {
      const x = forcedX ?? rand(width * 0.14, width * 0.86);
      const targetY = rand(height * 0.14, height * 0.44);
      const travelY = height - targetY;
      const flightFrames = rand(36, 52);
      const gravity = 0.14;
      const vy = -(travelY / flightFrames + 0.5 * gravity * flightFrames);
      const vx = rand(-1.3, 1.3);
      const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      rockets.push({ x, y: height + 8, vx, vy, targetY, color, trail: [] });
    };

    const explode = (x: number, y: number, primaryColor: string) => {
      const secondaryColor = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      const count = Math.floor(rand(44, 68));
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + rand(-0.08, 0.08);
        const speed = rand(1.6, 6.4);
        const isInner = i % 3 === 0;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed * (isInner ? 0.62 : 1),
          vy: Math.sin(angle) * speed * (isInner ? 0.62 : 1),
          alpha: 1,
          decay: rand(0.011, 0.022),
          radius: isInner ? rand(1.4, 2.2) : rand(1.8, 3.1),
          color: isInner ? secondaryColor : primaryColor,
          twinkle: Math.random() < 0.35,
        });
      }
      // Bright core flash ring
      for (let j = 0; j < 14; j += 1) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(0.5, 2.2);
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 0.95,
          decay: rand(0.028, 0.045),
          radius: rand(1.2, 2.0),
          color: '#ffffff',
          twinkle: false,
        });
      }
    };

    // Immediate opening salvo across left, center, and right
    spawnRocket(width * 0.28);
    spawnRocket(width * 0.5);
    spawnRocket(width * 0.72);

    const frame = (now: number) => {
      const elapsed = now - startTime;

      // Soft transparent trail fade (never darkens the page behind)
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      // Launch new rockets during the active celebration window
      if (elapsed < durationMs && now - lastLaunch > nextLaunchDelay) {
        spawnRocket();
        if (elapsed < 3500 && Math.random() < 0.45) {
          spawnRocket();
        }
        lastLaunch = now;
        nextLaunchDelay = elapsed < 4000 ? rand(280, 560) : rand(550, 1100);
      }

      // Update & draw ascending rockets
      for (let i = rockets.length - 1; i >= 0; i -= 1) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 8) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.14;

        // Draw glowing tail
        for (let t = 0; t < r.trail.length; t += 1) {
          const pt = r.trail[t];
          const frac = (t + 1) / r.trail.length;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.8 * frac, 0, Math.PI * 2);
          ctx.fillStyle = r.color;
          ctx.globalAlpha = frac * 0.65;
          ctx.fill();
        }

        // Rocket head
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.95;
        ctx.fill();

        if (r.vy >= -0.6 || r.y <= r.targetY) {
          explode(r.x, r.y, r.color);
          rockets.splice(i, 1);
        }
      }

      // Update & draw starburst sparks
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const s = sparks[i];
        s.vx *= 0.975;
        s.vy *= 0.975;
        s.vy += 0.055;
        s.x += s.vx;
        s.y += s.vy;
        s.alpha -= s.decay;

        if (s.alpha <= 0.01) {
          sparks.splice(i, 1);
          continue;
        }

        const flicker = s.twinkle ? rand(0.45, 1) : 1;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.globalAlpha = Math.max(0, Math.min(1, s.alpha * flicker));
        ctx.fill();
      }

      ctx.globalAlpha = 1;

      if (elapsed < durationMs || rockets.length > 0 || sparks.length > 0) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, width, height);
        onComplete?.();
      }
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, width, height);
    };
  }, [active, durationMs, onComplete]);

  if (!active) return null;

  return <canvas ref={canvasRef} className="gts-fireworks-canvas" aria-hidden="true" />;
}
