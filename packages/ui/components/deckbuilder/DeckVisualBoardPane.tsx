'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Group,
  Paper,
  ScrollArea,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconCards,
  IconChevronDown,
  IconChevronUp,
  IconMinus,
  IconShieldCheck,
} from '@tabler/icons-react';
import type { TcgCardItem } from '../companions/TcgCardDatabasePanel';
import { getCardLimitInfo } from './rulesEngine';
import type {
  TcgBanStatus,
  TcgDeckCardEntry,
  TcgDeckValidationResult,
  TcgDeckZone,
  TcgDeckbuilderLabels,
  TcgFormatSpec,
  TcgRuleViolation,
} from './types';

export interface DeckVisualBoardPaneProps {
  format: TcgFormatSpec;
  entries: TcgDeckCardEntry[];
  validation: TcgDeckValidationResult;
  selectedCardId: string | null;
  onSelectCard: (card: TcgCardItem) => void;
  onChangeQuantity: (cardId: string, zone: TcgDeckZone, delta: number) => void;
  labels: TcgDeckbuilderLabels;
}

function getFrameSortRank(card: TcgCardItem): number {
  const frame = (card.frame_type || '').toLowerCase();
  const tl = (card.type_line || '').toLowerCase();
  if (frame === 'spell' || tl.includes('spell')) return 50;
  if (frame === 'trap' || tl.includes('trap')) return 60;
  if (frame.includes('fusion')) return 21;
  if (frame.includes('synchro')) return 22;
  if (frame.includes('xyz')) return 23;
  if (frame.includes('link')) return 24;
  if (frame.includes('ritual')) return 15;
  if (frame === 'normal') return 10;
  return 12;
}

function getBanCircleText(status: TcgBanStatus): string | null {
  if (status === 'banned') return '0';
  if (status === 'limited') return '1';
  if (status === 'semi_limited') return '2';
  return null;
}

function formatViolationText(
  v: TcgRuleViolation,
  labels: TcgDeckbuilderLabels
): string {
  const template = labels.violations[v.code] || v.code;
  const zoneLabel = v.zone ? labels.zones[v.zone] || v.zone : '';
  return template
    .replace('{card}', v.cardName || '')
    .replace('{zone}', zoneLabel)
    .replace('{current}', String(v.current ?? ''))
    .replace('{limit}', String(v.limit ?? ''))
    .replace('{detail}', v.detail || '');
}

export function DeckVisualBoardPane({
  format,
  entries,
  validation,
  selectedCardId,
  onSelectCard,
  onChangeQuantity,
  labels,
}: DeckVisualBoardPaneProps) {
  const [showViolations, setShowViolations] = useState<boolean>(false);

  const sortedByZone = useMemo(() => {
    const map: Record<string, TcgDeckCardEntry[]> = {};
    for (const zr of format.zones) {
      map[zr.zone] = entries
        .filter((e) => e.zone === zr.zone)
        .sort((a, b) => {
          const rankDiff = getFrameSortRank(a.card) - getFrameSortRank(b.card);
          if (rankDiff !== 0) return rankDiff;
          const lvlDiff = (b.card.level ?? b.card.linkval ?? 0) - (a.card.level ?? a.card.linkval ?? 0);
          if (lvlDiff !== 0) return lvlDiff;
          return a.card.name.localeCompare(b.card.name);
        });
    }
    return map;
  }, [entries, format.zones]);

  return (
    <Paper p="sm" radius="md" className="gts-panel-card gts-md-board-pane">
      {/* Compact Validation & Zone Counter Strip */}
      <Stack gap="xs" mb="xs">
        <Group justify="space-between" align="center" gap="xs" wrap="wrap">
          <Group gap="xs" wrap="wrap">
            {validation.isValid ? (
              <Badge
                size="sm"
                variant="filled"
                color="teal"
                leftSection={<IconShieldCheck size={13} />}
              >
                {labels.legalBadge}
              </Badge>
            ) : (
              <Badge
                size="sm"
                variant="filled"
                color="red"
                leftSection={<IconAlertTriangle size={13} />}
                rightSection={
                  showViolations ? <IconChevronUp size={12} /> : <IconChevronDown size={12} />
                }
                className="gts-clickable-pill"
                onClick={() => setShowViolations((prev) => !prev)}
              >
                {labels.illegalBadge} ({validation.errors.length})
              </Badge>
            )}

            {format.zones.map((zr) => {
              const count = validation.zoneCounts[zr.zone] || 0;
              const ok = count >= zr.min && (zr.max === null || count <= zr.max);
              const rangeLabel =
                zr.max === null
                  ? `${count} / ${zr.min}+`
                  : zr.min === zr.max
                    ? `${count} / ${zr.max}`
                    : `${count} / ${zr.min}–${zr.max}`;
              return (
                <Badge
                  key={zr.zone}
                  size="sm"
                  variant={ok ? 'light' : 'outline'}
                  color={ok ? 'teal' : 'orange'}
                  ff="monospace"
                >
                  {labels.zones[zr.zone]}: {rangeLabel}
                </Badge>
              );
            })}
          </Group>
        </Group>

        {validation.errors.length > 0 && showViolations && (
          <Stack gap={4} className="gts-md-violations-box">
            {validation.errors.map((v, idx) => (
              <Group key={`${v.code}-${v.cardName || v.zone || idx}`} gap={6} wrap="nowrap">
                <IconAlertTriangle size={13} className="gts-validation-icon-error" />
                <Text size="xs" c="red.3">
                  {formatViolationText(v, labels)}
                </Text>
              </Group>
            ))}
          </Stack>
        )}
      </Stack>

      {/* Visual Deck Zones ScrollArea */}
      <ScrollArea className="gts-md-board-scroll" offsetScrollbars>
        {entries.length === 0 ? (
          <Stack align="center" justify="center" gap="sm" className="gts-md-board-empty">
            <IconCards size={36} className="gts-text-accent" />
            <Text size="sm" ta="center" c="dimmed" maw={340}>
              {labels.emptyDeckHint}
            </Text>
          </Stack>
        ) : (
          <Stack gap="md">
            {format.zones.map((zr) => {
              const zoneEntries = sortedByZone[zr.zone] || [];
              const count = validation.zoneCounts[zr.zone] || 0;
              const ok = count >= zr.min && (zr.max === null || count <= zr.max);

              // Expand copies into individual Master Duel card tiles
              const tiles: Array<{
                key: string;
                card: TcgCardItem;
                zone: TcgDeckZone;
                banStatus: TcgBanStatus;
              }> = [];
              for (const entry of zoneEntries) {
                const limitInfo = getCardLimitInfo(entry.card, format);
                for (let copyIdx = 0; copyIdx < entry.quantity; copyIdx += 1) {
                  tiles.push({
                    key: `${entry.zone}-${entry.card.id}-${copyIdx}`,
                    card: entry.card,
                    zone: entry.zone,
                    banStatus: limitInfo.banStatus,
                  });
                }
              }

              return (
                <Box key={zr.zone} className="gts-md-zone-section">
                  <Group justify="space-between" align="center" mb={6} className="gts-md-zone-header">
                    <Group gap="xs">
                      <Text size="xs" fw={800} tt="uppercase" className="gts-md-zone-title">
                        {labels.zones[zr.zone]}
                      </Text>
                      <Badge
                        size="xs"
                        variant="light"
                        color={ok ? 'teal' : 'orange'}
                        ff="monospace"
                      >
                        {count}
                      </Badge>
                    </Group>
                  </Group>

                  {tiles.length === 0 ? (
                    <Box className="gts-md-zone-empty-slot">
                      <Text size="xs" c="dimmed">
                        —
                      </Text>
                    </Box>
                  ) : (
                    <Box className="gts-md-deck-grid">
                      {tiles.map((tile) => {
                        const isSelected = selectedCardId === tile.card.id;
                        const banCircle = getBanCircleText(tile.banStatus);
                        return (
                          <Tooltip
                            key={tile.key}
                            label={tile.card.name}
                            openDelay={300}
                            position="top"
                          >
                            <Box
                              className={`gts-md-deck-tile ${isSelected ? 'gts-md-tile-selected' : ''}`}
                              onClick={() => onSelectCard(tile.card)}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                onChangeQuantity(tile.card.id, tile.zone, -1);
                              }}
                            >
                              {tile.card.image_url ? (
                                <img
                                  src={tile.card.image_url}
                                  alt={tile.card.name}
                                  loading="lazy"
                                  className="gts-md-tile-img"
                                />
                              ) : (
                                <Box className="gts-card-art-placeholder">
                                  <Text size="10px" ta="center" lineClamp={3} px={2}>
                                    {tile.card.name}
                                  </Text>
                                </Box>
                              )}

                              {banCircle && (
                                <Box className={`gts-ban-circle gts-ban-circle-${tile.banStatus}`}>
                                  {banCircle}
                                </Box>
                              )}

                              <ActionIcon
                                size="xs"
                                radius="xl"
                                color="red"
                                variant="filled"
                                className="gts-md-tile-remove-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onChangeQuantity(tile.card.id, tile.zone, -1);
                                }}
                                aria-label={`Remove ${tile.card.name}`}
                              >
                                <IconMinus size={11} />
                              </ActionIcon>
                            </Box>
                          </Tooltip>
                        );
                      })}
                    </Box>
                  )}
                </Box>
              );
            })}
          </Stack>
        )}
      </ScrollArea>
    </Paper>
  );
}
