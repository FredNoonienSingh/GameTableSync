'use client';

import React from 'react';
import { Badge, Group, Paper, Stack, Text } from '@mantine/core';
import { IconAlertTriangle, IconCheck, IconShieldCheck } from '@tabler/icons-react';
import type {
  TcgDeckValidationResult,
  TcgDeckbuilderLabels,
  TcgFormatSpec,
  TcgRuleViolation,
} from './types';

export interface DeckValidationBarProps {
  format: TcgFormatSpec;
  validation: TcgDeckValidationResult;
  labels: TcgDeckbuilderLabels;
}

function formatViolationText(v: TcgRuleViolation, labels: TcgDeckbuilderLabels): string {
  const template = labels.violations[v.code] || v.code;
  return template
    .replace('{card}', v.cardName || '')
    .replace('{zone}', v.zone ? labels.zones[v.zone] || v.zone : '')
    .replace('{current}', String(v.current ?? ''))
    .replace('{limit}', String(v.limit ?? ''))
    .replace('{detail}', v.detail || '');
}

export function DeckValidationBar({
  format,
  validation,
  labels,
}: DeckValidationBarProps) {
  return (
    <Paper
      p="md"
      radius="md"
      className="gts-panel-card gts-deckbuilder-validation-bar"
      data-valid={validation.isValid ? 'true' : 'false'}
    >
      <Stack gap="sm">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Group gap="xs" wrap="wrap">
            {validation.isValid ? (
              <IconShieldCheck size={20} className="gts-section-icon" />
            ) : (
              <IconAlertTriangle size={20} className="gts-section-icon" />
            )}
            <Badge
              size="md"
              variant="filled"
              color={validation.isValid ? 'teal' : 'red'}
              className="brand-logo"
            >
              {validation.isValid ? labels.legalBadge : labels.illegalBadge}
            </Badge>
            <Text size="xs" fw={700} className="gts-text-secondary">
              {labels.rulesSummaryHeading}
            </Text>
          </Group>

          <Group gap="xs" wrap="wrap">
            {format.zones.map((zr) => {
              const count = validation.zoneCounts[zr.zone] || 0;
              const ok = count >= zr.min && (zr.max === null || count <= zr.max);
              const rangeStr =
                zr.max === null
                  ? `${zr.min}+`
                  : zr.min === zr.max
                    ? `${zr.min}`
                    : `${zr.min}–${zr.max}`;
              return (
                <Badge
                  key={zr.zone}
                  size="sm"
                  variant={ok ? 'light' : 'outline'}
                  color={ok ? 'teal' : 'orange'}
                >
                  {labels.zones[zr.zone]}: {count} / {rangeStr}
                </Badge>
              );
            })}

            {format.system === 'Lorcana' && (
              <Badge size="sm" variant="outline" color="violet">
                {labels.inkableStatsLabel}: {validation.inkableCount} / {validation.uninkableCount}
              </Badge>
            )}

            {validation.activeColors.length > 0 && (
              <Badge
                size="sm"
                variant="outline"
                color={
                  format.maxDeckColors && validation.activeColors.length > format.maxDeckColors
                    ? 'red'
                    : 'cyan'
                }
              >
                {labels.activeColorsLabel}: {validation.activeColors.join(', ')}
              </Badge>
            )}
          </Group>
        </Group>

        {validation.isValid ? (
          <Group gap="xs">
            <IconCheck size={15} className="gts-section-icon" />
            <Text size="xs" className="gts-text-secondary">
              {labels.allRulesPassed}
            </Text>
          </Group>
        ) : (
          <Stack gap={6}>
            {validation.errors.map((err, idx) => (
              <Paper
                key={`${err.code}-${err.cardName || err.zone || idx}`}
                p="xs"
                radius="sm"
                className="gts-deckbuilder-violation-item"
              >
                <Group gap="xs" align="flex-start" wrap="nowrap">
                  <IconAlertTriangle size={14} className="gts-section-icon" />
                  <Text size="xs" fw={600} className="gts-text-heading">
                    {formatViolationText(err, labels)}
                  </Text>
                </Group>
              </Paper>
            ))}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
