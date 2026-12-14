'use client';

import React, { useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconBook2,
  IconCards,
  IconCheck,
  IconPlus,
  IconTrash,
} from '@tabler/icons-react';
import type { TcgDataSourceItem } from '../companions/TcgCardDatabasePanel';
import { SUPPORTED_TCG_SYSTEMS, TCG_FORMAT_SPECS } from './rulesEngine';
import type { SavedTcgDeckSummary, TcgSystemId } from './types';

export interface TcgAccountHubLabels {
  eyebrow: string;
  title: string;
  subtitle: string;
  newDeckTileLabel: string;
  newDeckTileHint: string;
  deleteDeckBtn: string;
  decksCountUnit: string;
  cardsCountUnit: string;
  legalBadge: string;
  illegalBadge: string;
  formats: Record<string, string>;
}

export interface TcgAccountHubViewProps {
  sources?: TcgDataSourceItem[];
  savedDecks: SavedTcgDeckSummary[];
  initialSystem?: TcgSystemId;
  buildNewDeckHref: (system: TcgSystemId) => string;
  buildEditDeckHref: (system: TcgSystemId, deckId: string) => string;
  onDeleteDeck?: (deckId: string) => Promise<boolean>;
  docsHref?: string;
  docsLabel?: string;
  labels: TcgAccountHubLabels;
}

function resolveDeckCoverUrl(deck: SavedTcgDeckSummary): string | null {
  if (!Array.isArray(deck.entries)) return null;
  const anchor = deck.entries.find(
    (e) =>
      (e.zone === 'commander' || e.zone === 'leader' || e.zone === 'hero') &&
      e.card?.image_url
  );
  if (anchor?.card?.image_url) return anchor.card.image_url;
  const anyWithArt = deck.entries.find((e) => e.card?.image_url);
  return anyWithArt?.card?.image_url || null;
}

export function TcgAccountHubView({
  savedDecks,
  initialSystem = 'Magic: The Gathering',
  buildNewDeckHref,
  buildEditDeckHref,
  onDeleteDeck,
  docsHref,
  docsLabel,
  labels,
}: TcgAccountHubViewProps) {
  const [activeTab, setActiveTab] = useState<string>(initialSystem);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (e: React.MouseEvent, deckId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onDeleteDeck) return;
    setDeletingId(deckId);
    try {
      await onDeleteDeck(deckId);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Stack gap="lg">
      {/* Compact Hub Header */}
      <Paper p="lg" radius="md" className="gts-panel-card">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
          <Stack gap={4}>
            <Badge variant="outline" size="sm" className="gts-tier-badge" w="fit-content">
              {labels.eyebrow}
            </Badge>
            <Title order={2} className="brand-logo gts-text-heading">
              {labels.title}
            </Title>
            <Text size="sm" className="gts-text-secondary">
              {labels.subtitle}
            </Text>
          </Stack>
          {docsHref && docsLabel && (
            <Button
              component="a"
              href={docsHref}
              target="_blank"
              rel="noopener noreferrer"
              size="xs"
              variant="default"
              className="gts-btn-ghost"
              leftSection={<IconBook2 size={14} />}
            >
              {docsLabel}
            </Button>
          )}
        </Group>
      </Paper>

      {/* One Tab Per TCG Game */}
      <Tabs
        value={activeTab}
        onChange={(v) => v && setActiveTab(v)}
        variant="pills"
        radius="md"
        className="gts-pill-tabs gts-scroll-tabs"
      >
        <Paper p="xs" radius="md" className="gts-panel-card" mb="md">
          <Tabs.List>
            {SUPPORTED_TCG_SYSTEMS.map((sys) => {
              const count = savedDecks.filter((d) => d.system === sys).length;
              return (
                <Tabs.Tab
                  key={sys}
                  value={sys}
                  leftSection={<IconCards size={15} />}
                  rightSection={
                    count > 0 ? (
                      <Badge size="xs" variant="light" color="cyan">
                        {count}
                      </Badge>
                    ) : undefined
                  }
                >
                  {sys}
                </Tabs.Tab>
              );
            })}
          </Tabs.List>
        </Paper>

        {SUPPORTED_TCG_SYSTEMS.map((sys) => {
          const sysFormats = TCG_FORMAT_SPECS[sys] || [];
          const sysDecks = savedDecks.filter((d) => d.system === sys);

          return (
            <Tabs.Panel key={sys} value={sys}>
              <SimpleGrid cols={{ base: 1, sm: 2, md: 3, xl: 4 }} spacing="md">
                {/* "+ New" Tile */}
                <Paper
                  component="a"
                  href={buildNewDeckHref(sys)}
                  p="lg"
                  radius="md"
                  className="gts-deck-tile-new"
                >
                  <Stack align="center" gap="xs" ta="center">
                    <ThemeIcon size={46} radius="xl" variant="light" color="brandBlue">
                      <IconPlus size={24} />
                    </ThemeIcon>
                    <Text size="md" fw={700} className="brand-logo gts-text-heading">
                      {labels.newDeckTileLabel}
                    </Text>
                    <Text size="xs" className="gts-text-muted">
                      {labels.newDeckTileHint}
                    </Text>
                  </Stack>
                </Paper>

                {/* Saved Deck Tiles */}
                {sysDecks.map((deck) => {
                  const fmtSpec = sysFormats.find((f) => f.id === deck.format);
                  const fmtLabel = fmtSpec
                    ? labels.formats[fmtSpec.labelKey] || deck.format
                    : deck.format;
                  const coverUrl = resolveDeckCoverUrl(deck);

                  return (
                    <Box key={deck.id} pos="relative">
                      {onDeleteDeck && (
                        <ActionIcon
                          size="sm"
                          variant="filled"
                          color="dark"
                          loading={deletingId === deck.id}
                          aria-label={labels.deleteDeckBtn}
                          className="gts-deck-tile-delete-btn"
                          onClick={(e) => handleDelete(e, deck.id)}
                        >
                          <IconTrash size={14} />
                        </ActionIcon>
                      )}

                      <Paper
                        component="a"
                        href={buildEditDeckHref(sys, deck.id)}
                        radius="md"
                        className="gts-deck-tile"
                      >
                        {coverUrl && (
                          <img
                            src={coverUrl}
                            alt={deck.name}
                            className="gts-deck-tile-cover"
                            loading="lazy"
                          />
                        )}

                        <Stack gap="xs" p="md" justify="space-between" flex={1}>
                          <Stack gap={6}>
                            <Text size="sm" fw={700} className="brand-logo gts-text-heading">
                              {deck.name}
                            </Text>
                            <Badge size="xs" variant="outline" color="brandBlue" w="fit-content">
                              {fmtLabel}
                            </Badge>
                          </Stack>

                          <Group justify="space-between" align="center" wrap="wrap" gap={6} pt="xs">
                            <Badge size="xs" variant="light" color="gray">
                              {deck.cards_count} {labels.cardsCountUnit}
                            </Badge>
                            <Badge
                              size="xs"
                              variant="light"
                              color={deck.is_legal ? 'teal' : 'red'}
                              leftSection={
                                deck.is_legal ? (
                                  <IconCheck size={11} />
                                ) : (
                                  <IconAlertTriangle size={11} />
                                )
                              }
                            >
                              {deck.is_legal ? labels.legalBadge : labels.illegalBadge}
                            </Badge>
                          </Group>
                        </Stack>
                      </Paper>
                    </Box>
                  );
                })}
              </SimpleGrid>
            </Tabs.Panel>
          );
        })}
      </Tabs>
    </Stack>
  );
}
