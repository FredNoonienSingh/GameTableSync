'use client';

import React from 'react';
import {
  ActionIcon,
  Badge,
  Group,
  Paper,
  Stack,
  Text,
} from '@mantine/core';
import {
  IconCards,
  IconMinus,
  IconPlus,
  IconTrash,
} from '@tabler/icons-react';
import { getCardLimitInfo, getCardTotalCopiesInDeck } from './rulesEngine';
import type {
  TcgDeckCardEntry,
  TcgDeckZone,
  TcgDeckbuilderLabels,
  TcgFormatSpec,
} from './types';

export interface DeckRosterPaneProps {
  format: TcgFormatSpec;
  entries: TcgDeckCardEntry[];
  onChangeQuantity: (cardId: string, zone: TcgDeckZone, delta: number) => void;
  onRemoveEntry: (cardId: string, zone: TcgDeckZone) => void;
  labels: TcgDeckbuilderLabels;
}

export function DeckRosterPane({
  format,
  entries,
  onChangeQuantity,
  onRemoveEntry,
  labels,
}: DeckRosterPaneProps) {
  const hasAnyCards = entries.some((e) => e.quantity > 0);

  return (
    <Paper p="md" radius="md" className="gts-panel-card">
      <Stack gap="md" className="gts-deckbuilder-scroll-pane">
        {!hasAnyCards ? (
          <Paper p="xl" radius="md" className="gts-empty-box">
            <Stack align="center" gap="xs">
              <IconCards size={28} className="gts-section-icon" />
              <Text size="xs" ta="center" className="gts-text-muted">
                {labels.emptyDeckHint}
              </Text>
            </Stack>
          </Paper>
        ) : (
          format.zones.map((zr) => {
            const zEntries = entries.filter((e) => e.zone === zr.zone && e.quantity > 0);
            const zCount = zEntries.reduce((s, e) => s + e.quantity, 0);
            const rangeStr =
              zr.max === null
                ? `${zr.min}+`
                : zr.min === zr.max
                  ? `${zr.min}`
                  : `${zr.min}–${zr.max}`;

            return (
              <Stack key={zr.zone} gap="xs">
                <Group justify="space-between" align="center">
                  <Text size="xs" fw={800} className="brand-logo gts-text-heading">
                    {labels.zones[zr.zone]}
                  </Text>
                  <Badge size="xs" variant="outline" color="cyan">
                    {zCount} / {rangeStr}
                  </Badge>
                </Group>

                {zEntries.length === 0 ? (
                  <Paper p="xs" radius="sm" className="gts-empty-box">
                    <Text size="11px" className="gts-text-muted">
                      0
                    </Text>
                  </Paper>
                ) : (
                  <Stack gap={6}>
                    {zEntries.map((entry) => {
                      const limitInfo = getCardLimitInfo(entry.card, format);
                      const totalCopies = getCardTotalCopiesInDeck(entries, entry.card);
                      const canIncrement =
                        limitInfo.banStatus !== 'banned' &&
                        limitInfo.banStatus !== 'not_legal' &&
                        totalCopies < limitInfo.max;

                      return (
                        <Paper
                          key={`${entry.zone}-${entry.card.id}`}
                          p="xs"
                          radius="sm"
                          className="gts-subcard gts-deckbuilder-card-row"
                          data-ban={limitInfo.banStatus}
                        >
                          <Group justify="space-between" align="center" wrap="nowrap" gap="xs">
                            <Group gap="xs" wrap="nowrap" align="center">
                              {entry.card.image_url && (
                                <img
                                  src={entry.card.image_url}
                                  alt={entry.card.name}
                                  className="gts-deckbuilder-card-thumb"
                                  loading="lazy"
                                />
                              )}
                              <Stack gap={2}>
                                <Group gap={6} wrap="wrap">
                                  <Badge size="xs" variant="filled" color="brandBlue">
                                    {entry.quantity}×
                                  </Badge>
                                  <Text size="xs" fw={700} className="gts-text-heading">
                                    {entry.card.name}
                                  </Text>
                                  {limitInfo.banStatus !== 'legal' && (
                                    <Badge
                                      size="xs"
                                      variant="light"
                                      color={
                                        limitInfo.banStatus === 'banned' ||
                                        limitInfo.banStatus === 'not_legal'
                                          ? 'red'
                                          : 'orange'
                                      }
                                    >
                                      {labels.banStatus[limitInfo.banStatus]}
                                    </Badge>
                                  )}
                                </Group>
                                <Text size="11px" className="gts-text-muted">
                                  {entry.card.type_line}
                                  {entry.card.cost ? ` • ${entry.card.cost}` : ''}
                                </Text>
                              </Stack>
                            </Group>

                            <Group gap={4} wrap="nowrap">
                              <ActionIcon
                                size="sm"
                                variant="light"
                                color="gray"
                                onClick={() => onChangeQuantity(entry.card.id, entry.zone, -1)}
                              >
                                <IconMinus size={13} />
                              </ActionIcon>
                              <ActionIcon
                                size="sm"
                                variant="light"
                                color="brandBlue"
                                disabled={!canIncrement}
                                onClick={() => onChangeQuantity(entry.card.id, entry.zone, 1)}
                              >
                                <IconPlus size={13} />
                              </ActionIcon>
                              <ActionIcon
                                size="sm"
                                variant="subtle"
                                color="red"
                                onClick={() => onRemoveEntry(entry.card.id, entry.zone)}
                              >
                                <IconTrash size={13} />
                              </ActionIcon>
                            </Group>
                          </Group>
                        </Paper>
                      );
                    })}
                  </Stack>
                )}
              </Stack>
            );
          })
        )}
      </Stack>
    </Paper>
  );
}
