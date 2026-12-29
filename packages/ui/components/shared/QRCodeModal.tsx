'use client';

import React, { useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Center,
  CopyButton,
  Group,
  Loader,
  Modal,
  Paper,
  Stack,
  Text,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconCheck,
  IconCopy,
  IconDownload,
  IconPhoto,
  IconQrcode,
} from '@tabler/icons-react';

export type QRCodeEntityKind = 'store' | 'tournament' | 'campaign';

export interface QRCodeModalLabels {
  modalTitle: string;
  kindStore: string;
  kindTournament: string;
  kindCampaign: string;
  scanHint: string;
  copyLinkBtn: string;
  copiedLabel: string;
  downloadPngBtn: string;
  downloadSvgBtn: string;
  loadError: string;
}

export interface QRCodeModalProps {
  opened: boolean;
  onClose: () => void;
  kind: QRCodeEntityKind;
  target: string | null;
  title: string;
  subtitle?: string | null;
  locale: string;
  labels: QRCodeModalLabels;
}

interface QrApiResponse {
  url: string;
  title: string;
  filename: string;
  svg_data_uri: string;
}

export function QRCodeModal({
  opened,
  onClose,
  kind,
  target,
  title,
  subtitle,
  locale,
  labels,
}: QRCodeModalProps) {
  const [loading, setLoading] = useState(false);
  const [qrData, setQrData] = useState<QrApiResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [downloadingPng, setDownloadingPng] = useState(false);

  useEffect(() => {
    if (!opened || !target) return;
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);
    setQrData(null);

    const qs = new URLSearchParams({
      kind,
      target,
      locale,
    });
    fetch(`/api/qr?${qs.toString()}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.msg || labels.loadError);
        }
        if (!cancelled) {
          setQrData(data as QrApiResponse);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : labels.loadError);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [opened, kind, target, locale, labels.loadError]);

  const kindLabel =
    kind === 'store'
      ? labels.kindStore
      : kind === 'tournament'
        ? labels.kindTournament
        : labels.kindCampaign;

  const handleDownloadSvg = () => {
    if (!target) return;
    const qs = new URLSearchParams({
      kind,
      target,
      locale,
      download: 'svg',
    });
    const link = document.createElement('a');
    link.href = `/api/qr?${qs.toString()}`;
    link.download = `${qrData?.filename || `gts-${kind}`}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadPng = async () => {
    if (!qrData?.svg_data_uri || typeof window === 'undefined') return;
    setDownloadingPng(true);
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('QR image decode failed'));
        img.src = qrData.svg_data_uri;
      });

      const size = 1024;
      const footerHeight = 140;
      const pad = 72;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size + footerHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Crisp white print-ready background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw crisp QR code
      const qrSize = size - pad * 2;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, pad, pad, qrSize, qrSize);

      // Draw title + GameTableSync footer caption
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
      const displayTitle = (title || qrData.title || 'GameTableSync').slice(0, 42);
      ctx.fillText(displayTitle, size / 2, size + 46);

      ctx.fillStyle = '#475569';
      ctx.font = '500 22px system-ui, -apple-system, sans-serif';
      ctx.fillText(`${kindLabel} · GameTableSync`, size / 2, size + 92);

      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = `${qrData.filename || `gts-${kind}`}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // Fallback to SVG download if canvas export fails
      handleDownloadSvg();
    } finally {
      setDownloadingPng(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      centered
      size="md"
      title={
        <Group gap="xs">
          <IconQrcode size={18} />
          <Text fw={700} className="brand-logo">
            {labels.modalTitle}
          </Text>
        </Group>
      }
      classNames={{
        content: 'gts-modal-content',
        header: 'gts-modal-header',
        title: 'gts-modal-title',
        close: 'gts-modal-close',
      }}
    >
      <Stack gap="md" align="center" py="xs">
        <Stack gap={4} align="center">
          <Badge variant="outline" size="xs" className="gts-status-badge" data-tone="accent">
            {kindLabel}
          </Badge>
          <Text size="md" fw={700} className="gts-text-heading" ta="center">
            {title}
          </Text>
          {subtitle && (
            <Text size="xs" className="gts-text-muted" ta="center">
              {subtitle}
            </Text>
          )}
        </Stack>

        {loading && (
          <Center py="xl">
            <Loader size="md" />
          </Center>
        )}

        {errorMsg && (
          <Alert
            className="gts-alert gts-full-width"
            data-tone="danger"
            icon={<IconAlertTriangle size={16} />}
          >
            {errorMsg}
          </Alert>
        )}

        {qrData && !loading && (
          <>
            <div className="gts-qr-frame">
              <img
                src={qrData.svg_data_uri}
                alt={title}
                className="gts-qr-image"
              />
            </div>

            <Text size="xs" className="gts-text-secondary" ta="center">
              {labels.scanHint}
            </Text>

            <Paper p="xs" radius="md" className="gts-subcard gts-full-width">
              <Group justify="space-between" align="center" wrap="nowrap" gap="xs">
                <Text size="xs" className="gts-text-muted" truncate="end">
                  {qrData.url}
                </Text>
                <CopyButton value={qrData.url}>
                  {({ copied, copy }) => (
                    <Button
                      size="xs"
                      variant="default"
                      className="gts-btn-ghost gts-shrink-0"
                      leftSection={copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                      onClick={copy}
                    >
                      {copied ? labels.copiedLabel : labels.copyLinkBtn}
                    </Button>
                  )}
                </CopyButton>
              </Group>
            </Paper>

            <Group justify="center" gap="sm" wrap="wrap" className="gts-full-width">
              <Button
                variant="default"
                className="gts-btn-primary"
                leftSection={<IconPhoto size={16} />}
                loading={downloadingPng}
                onClick={handleDownloadPng}
              >
                {labels.downloadPngBtn}
              </Button>
              <Button
                variant="default"
                className="gts-btn-secondary"
                leftSection={<IconDownload size={16} />}
                onClick={handleDownloadSvg}
              >
                {labels.downloadSvgBtn}
              </Button>
            </Group>
          </>
        )}
      </Stack>
    </Modal>
  );
}
