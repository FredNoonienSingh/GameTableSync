import React from 'react';
import { ImageResponse } from 'next/og';

export const OG_IMAGE_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = 'image/png';

export function getPublicSiteOrigin(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.FRONTEND_URL ||
    'https://app.gametablesync.com';
  return raw.trim().replace(/\/+$/, '');
}

function getBackendInternalOrigin(): string {
  const raw = process.env.BACKEND_INTERNAL_URL || 'http://app-backend:5000';
  return raw.trim().replace(/\/+$/, '');
}

export async function fetchBackendJson<T>(apiPath: string): Promise<T | null> {
  const url = `${getBackendInternalOrigin()}${apiPath.startsWith('/') ? apiPath : `/${apiPath}`}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function formatOgDate(iso?: string | null, locale = 'de'): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const loc =
    locale === 'de' ? 'de-DE' : locale === 'fr' ? 'fr-FR' : locale === 'pl' ? 'pl-PL' : 'en-GB';
  try {
    return new Intl.DateTimeFormat(loc, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}

export function truncateText(text: string | null | undefined, maxLen: number): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(0, maxLen - 1)).trimEnd()}…`;
}

export interface OgCardOptions {
  accentColor: string;
  eyebrow: string;
  statusBadge?: string | null;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  chips?: string[];
  highlightRow?: { left: string; center?: string; right: string } | null;
  footerLeft?: string | null;
}

export function renderOgCard(opts: OgCardOptions): ImageResponse {
  const chips = (opts.chips || []).filter(Boolean).slice(0, 5);
  const titleText = truncateText(opts.title || 'GameTableSync', 64);
  const subtitleText = opts.subtitle ? truncateText(opts.subtitle, 84) : null;
  const descText = opts.description ? truncateText(opts.description, 155) : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(135deg, #070d1a 0%, #0d1629 55%, #09111f 100%)',
          color: '#f8fafc',
          padding: '48px 56px',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
          position: 'relative',
          borderTop: `10px solid ${opts.accentColor}`,
        }}
      >
        {/* Top Brand + Category Row */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '8px 16px',
                borderRadius: '8px',
                background: 'rgba(24, 100, 255, 0.18)',
                border: '1px solid rgba(41, 212, 255, 0.4)',
                fontSize: '20px',
                fontWeight: 800,
                letterSpacing: '0.12em',
                color: '#29d4ff',
              }}
            >
              GAMETABLESYNC
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '8px 16px',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.06)',
                border: `1px solid ${opts.accentColor}`,
                fontSize: '19px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                color: '#e2e8f0',
              }}
            >
              {opts.eyebrow}
            </div>
          </div>

          {opts.statusBadge && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '8px 18px',
                borderRadius: '999px',
                background: 'rgba(15, 23, 42, 0.9)',
                border: `2px solid ${opts.accentColor}`,
                fontSize: '19px',
                fontWeight: 700,
                color: opts.accentColor,
                letterSpacing: '0.06em',
              }}
            >
              {opts.statusBadge.toUpperCase()}
            </div>
          )}
        </div>

        {/* Center Main Content */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
            marginTop: '12px',
            marginBottom: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: titleText.length > 34 ? '48px' : '58px',
              fontWeight: 800,
              lineHeight: 1.1,
              color: '#ffffff',
              letterSpacing: '-0.01em',
            }}
          >
            {titleText}
          </div>

          {subtitleText && (
            <div
              style={{
                display: 'flex',
                fontSize: '26px',
                fontWeight: 600,
                color: opts.accentColor,
              }}
            >
              {subtitleText}
            </div>
          )}

          {opts.highlightRow && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '18px 26px',
                borderRadius: '14px',
                background: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid rgba(148, 163, 184, 0.28)',
                fontSize: '24px',
                fontWeight: 700,
                marginTop: '4px',
              }}
            >
              <span style={{ color: '#ffffff' }}>{truncateText(opts.highlightRow.left, 28)}</span>
              <span
                style={{
                  color: opts.accentColor,
                  fontSize: '22px',
                  fontWeight: 800,
                  letterSpacing: '0.12em',
                }}
              >
                {opts.highlightRow.center || 'VS'}
              </span>
              <span style={{ color: '#cbd5e1' }}>{truncateText(opts.highlightRow.right, 28)}</span>
            </div>
          )}

          {descText && !opts.highlightRow && (
            <div
              style={{
                display: 'flex',
                fontSize: '23px',
                lineHeight: 1.4,
                color: '#cbd5e1',
              }}
            >
              {descText}
            </div>
          )}

          {chips.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '6px' }}>
              {chips.map((chip, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '9px 18px',
                    borderRadius: '10px',
                    background: 'rgba(30, 41, 59, 0.85)',
                    border: '1px solid rgba(148, 163, 184, 0.3)',
                    fontSize: '20px',
                    fontWeight: 600,
                    color: '#f1f5f9',
                  }}
                >
                  {truncateText(chip, 34)}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Footer Row */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: '18px',
            borderTop: '1px solid rgba(148, 163, 184, 0.22)',
            fontSize: '21px',
            color: '#94a3b8',
          }}
        >
          <div style={{ display: 'flex', fontWeight: 600, color: '#e2e8f0' }}>
            {truncateText(opts.footerLeft || 'Tabletop · TCG · Pen & Paper RPG', 52)}
          </div>
          <div style={{ display: 'flex', color: '#29d4ff', fontWeight: 700 }}>
            app.gametablesync.com
          </div>
        </div>
      </div>
    ),
    {
      ...OG_IMAGE_SIZE,
    }
  );
}
