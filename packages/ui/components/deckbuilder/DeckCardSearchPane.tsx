'use client';

import React, { useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Grid,
  Group,
  Loader,
  Paper,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import {
  IconBan,
  IconCards,
  IconLayoutGrid,
  IconList,
  IconPlus,
  IconSearch,
} from '@tabler/icons-react';
import type { TcgCardItem } from '../companions/TcgCardDatabasePanel';
import { getCardLimitInfo, getCardTotalCopiesInDeck } from './rulesEngine';
import type {
  TcgBanStatus,
  TcgDeckCardEntry,
  TcgDeckZone,
  TcgDeckbuilderLabels,
  TcgFormatSpec,
} from './types';

export interface DeckCardSearchPaneProps {
  format: TcgFormatSpec;
  searchQuery: string;
  loading: boolean;
  cards: TcgCardItem[];
  entries: TcgDeckCardEntry[];
  onSearchQueryChange: (q: string) => void;
  onSearchSubmit: () => void;
  onAddCard: (card: TcgCardItem, zone: TcgDeckZone) => void;
  labels: TcgDeckbuilderLabels;
}

function banBadgeColor(status: TcgBanStatus): string {
  switch (status) {
    case 'banned':
    case 'not_legal':
      return 'red';
    case 'limited':
      return 'orange';
    case 'semi_limited':
      return 'yellow';
    default:
      return 'teal';
  }
}

function extractPrimaryType(card: TcgCardItem): string {
  const tl = (card.type_line || '').trim();
  if (!tl) return '';
  if (tl.includes('—')) return tl.split('—')[0].trim();
  if (tl.includes('•')) return tl.split('•')[0].trim();
  if (tl.includes('/')) return tl.split('/')[1]?.trim() || tl.split('/')[0].trim();
  return tl;
}

export function DeckCardSearchPane({
  format,
  searchQuery,
  loading,
  cards,
  entries,
  onSearchQueryChange,
  onSearchSubmit,
  onAddCard,
  labels,
}: DeckCardSearchPaneProps) {
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [colorFilter, setColorFilter] = useState<string>('all');
  const [legalityFilter, setLegalityFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const allowedZones = new Set(format.zones.map((z) => z.zone));

  const typeOptions = useMemo(() => {
    const types = new Set<string>();
    for (const c of cards) {
      const pt = extractPrimaryType(c);
      if (pt) types.add(pt);
    }
    return [
      { value: 'all', label: labels.filterAllOption },
      ...Array.from(types)
        .sort()
        .map((t) => ({ value: t, label: t })),
    ];
  }, [cards, labels.filterAllOption]);

  const colorOptions = useMemo(() => {
    const cols = new Set<string>();
    for (const c of cards) {
      for (const col of c.colors || []) {
        if (col) cols.add(col);
      }
    }
    return [
      { value: 'all', label: labels.filterAllOption },
      ...Array.from(cols)
        .sort()
        .map((c) => ({ value: c, label: c })),
    ];
  }, [cards, labels.filterAllOption]);

  const filteredCards = useMemo(() => {
    return cards.filter((card) => {
      if (typeFilter !== 'all') {
        const pt = extractPrimaryType(card);
        if (pt !== typeFilter && !(card.type_line || '').toLowerCase().includes(typeFilter.toLowerCase())) {
          return false;
        }
      }
      if (colorFilter !== 'all') {
        if (!(card.colors || []).includes(colorFilter)) {
          return false;
        }
      }
      if (legalityFilter !== 'all') {
        const ban = getCardLimitInfo(card, format).banStatus;
        if (legalityFilter === 'legal' && ban !== 'legal') return false;
        if (legalityFilter === 'restricted' && ban !== 'limited' && ban !== 'semi_limited') {
          return false;
        }
        if (legalityFilter === 'banned' && ban !== 'banned' && ban !== 'not_legal') return false;
      }
      return true;
    });
  }, [cards, typeFilter, colorFilter, legalityFilter, format]);

  const renderZoneAddLabel = (zone: TcgDeckZone) => {
    switch (zone) {
      case 'extra':
        return labels.addToExtraBtn;
      case 'side':
        return labels.addToSideBtn;
      case 'commander':
        return labels.setAsCommanderBtn;
      case 'leader':
        return labels.setAsLeaderBtn;
      case 'base':
        return labels.setAsBaseBtn;
      case 'hero':
        return labels.setAsHeroBtn;
      case 'main':
      default:
        return labels.addToMainBtn;
    }
  };

  return (
    <Paper p="md" radius="md" className="gts-panel-card">
      <Stack gap="sm">
        {/* Search Bar + Grid/List Toggle */}
        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
          <Group gap="xs" wrap="nowrap" className="gts-flex-grow-input">
            <TextInput
              placeholder={labels.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSearchSubmit();
              }}
              leftSection={<IconSearch size={15} />}
              size="sm"
              className="gts-flex-grow-input"
            />
            <Button size="sm" onClick={onSearchSubmit} loading={loading}>
              {labels.searchBtn}
            </Button>
          </Group>

          <SegmentedControl
            size="xs"
            value={viewMode}
            onChange={(v) => setViewMode(v as 'grid' | 'list')}
            data={[
              {
                value: 'grid',
                label: (
                  <Group gap={4} wrap="nowrap">
                    <IconLayoutGrid size={13} />
                    <span>{labels.viewGridLabel}</span>
                  </Group>
                ),
              },
              {
                value: 'list',
                label: (
                  <Group gap={4} wrap="nowrap">
                    <IconList size={13} />
                    <span>{labels.viewListLabel}</span>
                  </Group>
                ),
              },
            ]}
          />
        </Group>

        {/* Card Filters (Type, Color, Legality/Banlist) */}
        <Grid gap="xs">
          <Grid.Col span={{ base: 12, sm: 4 }}>
            <Select
              size="xs"
              label={labels.filterTypeLabel}
              data={typeOptions}
              value={typeFilter}
              onChange={(v) => setTypeFilter(v || 'all')}
              allowDeselect={false}
            />
          </Grid.Col>
          {colorOptions.length > 1 && (
            <Grid.Col span={{ base: 12, sm: 4 }}>
              <Select
                size="xs"
                label={labels.filterColorLabel}
                data={colorOptions}
                value={colorFilter}
                onChange={(v) => setColorFilter(v || 'all')}
                allowDeselect={false}
              />
            </Grid.Col>
          )}
          <Grid.Col span={{ base: 12, sm: colorOptions.length > 1 ? 4 : 8 }}>
            <Select
              size="xs"
              label={labels.filterLegalityLabel}
              data={[
                { value: 'all', label: labels.filterAllOption },
                { value: 'legal', label: labels.filterLegalOnlyOption },
                { value: 'restricted', label: labels.filterRestrictedOption },
                { value: 'banned', label: labels.filterBannedOption },
              ]}
              value={legalityFilter}
              onChange={(v) => setLegalityFilter(v || 'all')}
              allowDeselect={false}
            />
          </Grid.Col>
        </Grid>

        {/* Card Results */}
        {loading ? (
          <Group justify="center" py="xl">
            <Loader size="sm" />
          </Group>
        ) : filteredCards.length === 0 ? (
          <Paper p="lg" radius="md" className="gts-empty-box">
            <Text size="xs" ta="center" className="gts-text-muted">
              {labels.emptySearchResult}
            </Text>
          </Paper>
        ) : viewMode === 'grid' ? (
          <Box className="gts-deckbuilder-scroll-pane">
            <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="sm">
              {filteredCards.map((card) => {
                const limitInfo = getCardLimitInfo(card, format);
                const currentCopies = getCardTotalCopiesInDeck(entries, card);
                const isBannedOrIllegal =
                  limitInfo.banStatus === 'banned' || limitInfo.banStatus === 'not_legal';
                const isAtCopyLimit = !isBannedOrIllegal && currentCopies >= limitInfo.max;
                const primaryZone = limitInfo.defaultZone;
                const canAddSide =
                  allowedZones.has('side') &&
                  primaryZone !== 'commander' &&
                  primaryZone !== 'leader' &&
                  primaryZone !== 'base' &&
                  primaryZone !== 'hero';

                return (
                  <Paper
                    key={card.id}
                    p="xs"
                    radius="md"
                    className="gts-subcard gts-deckbuilder-card-grid-item"
                    data-ban={limitInfo.banStatus}
                  >
                    <Stack gap={6}>
                      <Box className="gts-deckbuilder-card-art-wrap">
                        {limitInfo.banStatus !== 'legal' && (
                          <Badge
                            size="xs"
                            variant="filled"
                            color={banBadgeColor(limitInfo.banStatus)}
                            className="gts-deckbuilder-ban-pill"
                          >
                            {labels.banStatus[limitInfo.banStatus]}
                          </Badge>
                        )}
                        {currentCopies > 0 && (
                          <Badge
                            size="xs"
                            variant="filled"
                            color={isAtCopyLimit ? 'orange' : 'cyan'}
                            className="gts-deckbuilder-qty-pill"
                          >
                            {currentCopies} / {card.is_unlimited_copies ? '∞' : limitInfo.max}
                          </Badge>
                        )}
                        {card.image_url ? (
                          <img
                            src={card.image_url}
                            alt={card.name}
                            className="gts-deckbuilder-card-art"
                            loading="lazy"
                          />
                        ) : (
                          <Box className="gts-deckbuilder-card-art-fallback">
                            <IconCards size={24} className="gts-section-icon" />
                            <Text size="xs" fw={700} className="gts-text-heading" mt={6}>
                              {card.name}
                            </Text>
                            <Text size="10px" className="gts-text-muted" mt={2}>
                              {card.type_line}
                            </Text>
                          </Box>
                        )}
                      </Box>

                      <Stack gap={2}>
                        <Text size="xs" fw={700} lineClamp={1} className="gts-text-heading">
                          {card.name}
                        </Text>
                        <Text size="10px" lineClamp={1} className="gts-text-muted">
                          {card.cost || card.type_line}
                        </Text>
                      </Stack>
                    </Stack>

                    <Stack gap={4} mt="xs">
                      <Button
                        size="xs"
                        fullWidth
                        variant={isBannedOrIllegal ? 'outline' : 'light'}
                        color={isBannedOrIllegal ? 'red' : 'brandBlue'}
                        disabled={isBannedOrIllegal || isAtCopyLimit}
                        leftSection={
                          isBannedOrIllegal ? <IconBan size={12} /> : <IconPlus size={12} />
                        }
                        onClick={() => onAddCard(card, primaryZone)}
                      >
                        {isBannedOrIllegal
                          ? labels.banStatus[limitInfo.banStatus]
                          : renderZoneAddLabel(primaryZone)}
                      </Button>

                      {canAddSide && (
                        <Button
                          size="xs"
                          fullWidth
                          variant="subtle"
                          color="gray"
                          disabled={isBannedOrIllegal || isAtCopyLimit}
                          leftSection={<IconPlus size={11} />}
                          onClick={() => onAddCard(card, 'side')}
                        >
                          {labels.addToSideBtn}
                        </Button>
                      )}
                    </Stack>
                  </Paper>
                );
              })}
            </SimpleGrid>
          </Box>
        ) : (
          <Stack gap="xs" className="gts-deckbuilder-scroll-pane">
            {filteredCards.map((card) => {
              const limitInfo = getCardLimitInfo(card, format);
              const currentCopies = getCardTotalCopiesInDeck(entries, card);
              const isBannedOrIllegal =
                limitInfo.banStatus === 'banned' || limitInfo.banStatus === 'not_legal';
              const isAtCopyLimit = !isBannedOrIllegal && currentCopies >= limitInfo.max;
              const primaryZone = limitInfo.defaultZone;
              const canAddSide =
                allowedZones.has('side') &&
                primaryZone !== 'commander' &&
                primaryZone !== 'leader' &&
                primaryZone !== 'base' &&
                primaryZone !== 'hero';

              return (
                <Paper
                  key={card.id}
                  p="sm"
                  radius="md"
                  className="gts-subcard gts-deckbuilder-card-row"
                  data-ban={limitInfo.banStatus}
                >
                  <Group align="flex-start" justify="space-between" wrap="nowrap" gap="sm">
                    <Group align="flex-start" wrap="nowrap" gap="sm">
                      {card.image_url && (
                        <img
                          src={card.image_url}
                          alt={card.name}
                          className="gts-deckbuilder-card-thumb"
                          loading="lazy"
                        />
                      )}
                      <Stack gap={3}>
                        <Group gap={6} wrap="wrap">
                          <Text size="sm" fw={700} className="gts-text-heading">
                            {card.name}
                          </Text>
                          {limitInfo.banStatus !== 'legal' && (
                            <Badge
                              size="xs"
                              variant="filled"
                              color={banBadgeColor(limitInfo.banStatus)}
                              leftSection={
                                isBannedOrIllegal ? <IconBan size={11} /> : undefined
                              }
                            >
                              {labels.banStatus[limitInfo.banStatus]}
                            </Badge>
                          )}
                          {currentCopies > 0 && (
                            <Badge
                              size="xs"
                              variant="light"
                              color={isAtCopyLimit ? 'orange' : 'cyan'}
                            >
                              {currentCopies} / {card.is_unlimited_copies ? '∞' : limitInfo.max}
                            </Badge>
                          )}
                        </Group>

                        <Text size="xs" className="gts-text-secondary">
                          {card.type_line}
                          {card.cost ? ` • ${card.cost}` : ''}
                        </Text>

                        {card.stats && (
                          <Text size="11px" className="gts-text-muted">
                            {card.stats}
                          </Text>
                        )}
                      </Stack>
                    </Group>

                    <Stack gap={4} align="flex-end">
                      <Button
                        size="xs"
                        variant={isBannedOrIllegal ? 'outline' : 'light'}
                        color={isBannedOrIllegal ? 'red' : 'brandBlue'}
                        disabled={isBannedOrIllegal || isAtCopyLimit}
                        leftSection={
                          isBannedOrIllegal ? <IconBan size={13} /> : <IconPlus size={13} />
                        }
                        onClick={() => onAddCard(card, primaryZone)}
                      >
                        {isBannedOrIllegal
                          ? labels.banStatus[limitInfo.banStatus]
                          : renderZoneAddLabel(primaryZone)}
                      </Button>

                      {canAddSide && (
                        <Button
                          size="xs"
                          variant="subtle"
                          color="gray"
                          disabled={isBannedOrIllegal || isAtCopyLimit}
                          leftSection={<IconPlus size={12} />}
                          onClick={() => onAddCard(card, 'side')}
                        >
                          {labels.addToSideBtn}
                        </Button>
                      )}
                    </Stack>
                  </Group>
                </Paper>
              );
            })}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
