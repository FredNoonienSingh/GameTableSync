'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionIcon, Button, Tooltip } from '@mantine/core';
import { IconCheck, IconShare } from '@tabler/icons-react';

export interface ShareButtonProps {
  /** Absolute URL or relative path (e.g. `/de/tournaments/123`). Defaults to current page URL. */
  url?: string;
  /** Title shown in the OS share sheet */
  title: string;
  /** Short descriptive text passed to the OS share sheet */
  text?: string;
  /** Button label / tooltip text */
  label: string;
  /** Label shown briefly after falling back to clipboard copy */
  copiedLabel: string;
  /** Visual variant: labeled button or compact icon */
  mode?: 'button' | 'icon';
  size?: 'xs' | 'sm' | 'md';
  className?: string;
  stopPropagation?: boolean;
}

function resolveShareUrl(rawUrl?: string): string {
  if (typeof window === 'undefined') return rawUrl || '';
  if (!rawUrl) return window.location.href;
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  const normalizedPath = rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`;
  return `${window.location.origin}${normalizedPath}`;
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea fallback
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Triggers the native OS share sheet (`navigator.share`) on mobile & supported desktop browsers,
 * with a clean automatic clipboard-copy fallback everywhere else.
 */
export function ShareButton({
  url,
  title,
  text,
  label,
  copiedLabel,
  mode = 'button',
  size = 'xs',
  className,
  stopPropagation = true,
}: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const flashCopied = () => {
    setCopied(true);
    if (typeof window !== 'undefined') {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleShare = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (stopPropagation) {
      e.stopPropagation();
    }
    const resolvedUrl = resolveShareUrl(url);

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title,
          text: text || title,
          url: resolvedUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // If native share fails (e.g. desktop permission/policy), fall through to clipboard copy
      }
    }

    const ok = await copyToClipboard(resolvedUrl);
    if (ok) {
      flashCopied();
    }
  };

  const iconSize = size === 'md' ? 16 : 14;

  if (mode === 'icon') {
    return (
      <Tooltip label={copied ? copiedLabel : label}>
        <ActionIcon
          variant="default"
          size={size === 'md' ? 'lg' : size === 'sm' ? 'md' : 'sm'}
          className={className || 'gts-icon-btn'}
          aria-label={copied ? copiedLabel : label}
          onClick={handleShare}
        >
          {copied ? <IconCheck size={iconSize} /> : <IconShare size={iconSize} />}
        </ActionIcon>
      </Tooltip>
    );
  }

  return (
    <Button
      size={size}
      variant="default"
      className={className || 'gts-btn-ghost'}
      leftSection={copied ? <IconCheck size={iconSize} /> : <IconShare size={iconSize} />}
      onClick={handleShare}
    >
      {copied ? copiedLabel : label}
    </Button>
  );
}
