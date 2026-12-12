'use client';

import React from 'react';
import {
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Paper,
  ScrollArea,
  Stack,
  Text,
} from '@mantine/core';
import {
  IconBan,
  IconCards,
  IconLink,
  IconMinus,
  IconPlus,
  IconShield,
  IconSparkles,
  IconStarFilled,
  IconSword,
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

export interface DeckCardDetailPaneProps {
  card: TcgCardItem | null;
  format: TcgFormatSpec;
  entries: TcgDeckCardEntry[];
  onAddCard: (card: TcgCardItem, zone: TcgDeckZone) => void;
  onChangeQuantity: (cardId: string, zone: TcgDeckZone, delta: number) => void;
  onShowRelatedArchetype?: (archetype: string) => void;
  labels: TcgDeckbuilderLabels;
}

function getBanLimitCircleText(status: TcgBanStatus): string | null {
  if (status === 'banned') return '0';
  if (status === 'limited') return '1';
  if (status === 'semi_limited') return '2';
  return null;
}

function getAttributeTone(attribute?: string | null): string {
  const attr = (attribute || '').toUpperCase();
  if (attr === 'DARK') return 'grape';
  if (attr === 'LIGHT') return 'yellow';
  if (attr === 'FIRE') return 'red';
  if (attr === 'WATER') return 'cyan';
  if (attr === 'EARTH') return 'orange';
  if (attr === 'WIND') return 'teal';
  if (attr === 'DIVINE') return 'amber';
  return 'brandBlue';
}

export function DeckCardDetailPane({
  card,
  format,
  entries,
  onAddCard,
  onChangeQuantity,
  onShowRelatedArchetype,
  labels,
}: DeckCardDetailPaneProps) {
  if (!card) {
    return (
      <Paper p="md" radius="md" className="gts-panel-card gts-md-detail-pane">
        <Stack align="center" justify="center" gap="sm" className="gts-md-detail-empty">
          <IconCards size={36} className="gts-text-accent" />
          <Text size="sm" ta="center" c="dimmed">
            {labels.selectCardPrompt || labels.emptyDeckHint}
          </Text>
        </Stack>
      </Paper>
    );
  }

  const limitInfo = getCardLimitInfo(card, format);
  const totalCopies = getCardTotalCopiesInDeck(entries, card);
  const isBlocked = limitInfo.banStatus === 'banned' || limitInfo.banStatus === 'not_legal';
  const atLimit = totalCopies >= limitInfo.max;
  const hasSideZone = format.zones.some((z) => z.zone === 'side');
  const defaultZone = limitInfo.defaultZone;
  const matchingEntry =
    entries.find((e) => e.card.id === card.id && e.zone === defaultZone) ||
    entries.find(
      (e) =>
        e.card.name.trim().toLowerCase() === card.name.trim().toLowerCase() &&
        e.zone === defaultZone
    );
  const copiesInDefaultZone = matchingEntry?.quantity || 0;
  const banCircle = getBanLimitCircleText(limitInfo.banStatus);
  const frameClass = card.frame_type ? `gts-ygo-frame-${card.frame_type}` : 'gts-ygo-frame-default';
  const artSrc = card.image_url_large || card.image_url;

  const headerBadge = (() => {
    if (card.attribute) {
      return (
        <Badge size="xs" variant="filled" color={getAttributeTone(card.attribute)}>
          {card.attribute}
        </Badge>
      );
    }
    if (card.frame_type === 'spell' || card.frame_type === 'trap') {
      if (card.system === 'Yu-Gi-Oh!') {
        return (
          <Badge size="xs" variant="filled" color={card.frame_type === 'spell' ? 'teal' : 'pink'}>
            {card.frame_type.toUpperCase()}
          </Badge>
        );
      }
    }
    if (card.pitch != null) {
      const pitchColor = card.pitch === 1 ? 'red' : card.pitch === 2 ? 'yellow' : 'blue';
      return (
        <Badge size="xs" variant="filled" color={pitchColor}>
          P{card.pitch}
        </Badge>
      );
    }
    if (card.arena) {
      return (
        <Badge size="xs" variant="filled" color={card.arena === 'Space' ? 'indigo' : 'teal'}>
          {card.arena}
        </Badge>
      );
    }
    if (card.colors && card.colors.length > 0) {
      return (
        <Badge size="xs" variant="filled" color="brandBlue">
          {card.colors.slice(0, 2).join(' / ')}
        </Badge>
      );
    }
    return null;
  })();

  const primaryAddLabel =
    defaultZone === 'commander'
      ? labels.setAsCommanderBtn
      : defaultZone === 'leader'
        ? labels.setAsLeaderBtn
        : defaultZone === 'base'
          ? labels.setAsBaseBtn
          : defaultZone === 'hero'
            ? labels.setAsHeroBtn
            : '+1';

  return (
    <Paper p={0} radius="md" className="gts-panel-card gts-md-detail-pane">
      {/* Frame-tinted Card Title Header */}
      <Box className={`gts-md-detail-header ${frameClass}`}>
        <Group justify="space-between" align="center" wrap="nowrap" gap="xs">
          <Text fw={700} size="sm" lineClamp={1} className="gts-md-detail-title">
            {card.name}
          </Text>
          {headerBadge}
        </Group>
      </Box>

      <Stack gap="sm" p="sm" className="gts-md-detail-body">
        {/* Artwork + Quick Stats side-by-side (Master Duel Inspector layout) */}
        <Box className="gts-md-detail-hero">
          <Box className="gts-md-detail-art-frame">
            {artSrc ? (
              <img src={artSrc} alt={card.name} className="gts-md-detail-art-img" />
            ) : (
              <Box className="gts-card-art-placeholder">
                <IconCards size={32} />
              </Box>
            )}
            {banCircle && (
              <Box className={`gts-ban-circle gts-ban-circle-${limitInfo.banStatus}`}>
                {banCircle}
              </Box>
            )}
          </Box>

          <Stack gap={6} justify="space-between" className="gts-md-detail-stats">
            <Stack gap={4}>
              {/* Cost / Mana / Ink / Resources */}
              {card.system !== 'Yu-Gi-Oh!' &&
                !(card.system === 'Pokémon TCG' && card.hp != null) &&
                card.cost && (
                  <Text size="xs" fw={700} ff="monospace" c="cyan">
                    {card.cost}
                  </Text>
                )}

              {/* Yu-Gi-Oh! Level / Link */}
              {card.level != null && (
                <Group gap={4} wrap="nowrap">
                  <IconStarFilled size={14} className="gts-ygo-star-icon" />
                  <Text size="sm" fw={700} ff="monospace">
                    {card.level}
                  </Text>
                </Group>
              )}

              {card.linkval != null && (
                <Group gap={4} wrap="nowrap">
                  <IconLink size={14} className="gts-text-accent" />
                  <Text size="sm" fw={700} ff="monospace">
                    LINK-{card.linkval}
                  </Text>
                </Group>
              )}

              {/* ATK / Power / Strength */}
              {card.atk != null && (
                <Group gap={4} wrap="nowrap">
                  <IconSword size={14} className="gts-text-accent" />
                  <Text size="sm" fw={700} ff="monospace">
                    {card.atk}
                  </Text>
                </Group>
              )}

              {/* DEF / Toughness / Willpower / Defense */}
              {card.def != null && (
                <Group gap={4} wrap="nowrap">
                  <IconShield size={14} className="gts-text-muted" />
                  <Text size="sm" fw={700} ff="monospace">
                    {card.def}
                  </Text>
                </Group>
              )}

              {/* HP / Life (Pokémon, SWU, FaB, One Piece) */}
              {card.hp != null && (
                <Text size="xs" fw={700} ff="monospace" c="teal">
                  HP {card.hp}
                </Text>
              )}

              {card.life != null && (
                <Text size="xs" fw={700} ff="monospace" c="teal">
                  LIFE {card.life}
                </Text>
              )}

              {/* One Piece Counter */}
              {card.counter_amount != null && (
                <Text size="xs" fw={700} ff="monospace" c="orange">
                  +{card.counter_amount} CTR
                </Text>
              )}

              {/* Lorcana Lore & Inkwell */}
              {card.lore != null && (
                <Group gap={4} wrap="nowrap">
                  <IconStarFilled size={13} className="gts-ygo-star-icon" />
                  <Text size="xs" fw={700} ff="monospace">
                    {card.lore} LORE
                  </Text>
                </Group>
              )}

              {card.system === 'Lorcana' && card.is_inkable !== undefined && (
                <Badge size="xs" variant="light" color={card.is_inkable ? 'teal' : 'orange'}>
                  {card.is_inkable ? 'Inkable' : 'Uninkable'}
                </Badge>
              )}

              {/* Pokémon Regulation Mark */}
              {card.regulation_mark && (
                <Badge size="xs" variant="outline" color="gray">
                  Reg {card.regulation_mark}
                </Badge>
              )}
            </Stack>

            <Stack gap={4}>
              {limitInfo.banStatus !== 'legal' && (
                <Badge
                  size="xs"
                  variant="filled"
                  color={
                    limitInfo.banStatus === 'banned' || limitInfo.banStatus === 'not_legal'
                      ? 'red'
                      : 'yellow'
                  }
                  leftSection={limitInfo.banStatus === 'banned' ? <IconBan size={10} /> : undefined}
                >
                  {labels.banStatus[limitInfo.banStatus]}
                </Badge>
              )}

              <Badge size="xs" variant="light" color={totalCopies > 0 ? 'brandBlue' : 'gray'}>
                {labels.copiesInDeckLabel || 'Deck'}: {totalCopies} /{' '}
                {limitInfo.max >= 99 ? '∞' : limitInfo.max}
              </Badge>
            </Stack>
          </Stack>
        </Box>

        {/* Type Line + Archetype Strip */}
        <Box className="gts-md-type-strip">
          <Group justify="space-between" align="center" gap="xs" wrap="wrap">
            <Text size="xs" fw={700}>
              [{card.type_line}]
            </Text>
            {card.archetype && (
              <Badge size="xs" variant="outline" color="cyan">
                {card.archetype}
              </Badge>
            )}
          </Group>
        </Box>

        {/* Scrollable Effect / Lore Box */}
        <ScrollArea className="gts-md-effect-scroll" offsetScrollbars>
          <Text size="xs" className="gts-md-effect-text">
            {card.oracle_text || card.stats || '—'}
          </Text>
        </ScrollArea>

        <Divider />

        {/* Master Duel +1 / -1 + Side + Related Cards Action Buttons */}
        <Stack gap="xs">
          <Group grow gap="xs">
            <Button
              size="xs"
              color="brandBlue"
              leftSection={<IconPlus size={14} />}
              disabled={isBlocked || atLimit}
              onClick={() => onAddCard(card, defaultZone)}
            >
              {primaryAddLabel}
            </Button>
            <Button
              size="xs"
              variant="default"
              leftSection={<IconMinus size={14} />}
              disabled={copiesInDefaultZone <= 0}
              onClick={() =>
                matchingEntry && onChangeQuantity(matchingEntry.card.id, defaultZone, -1)
              }
            >
              -1
            </Button>
          </Group>

          {hasSideZone && (
            <Button
              size="xs"
              variant="light"
              color="gray"
              fullWidth
              leftSection={<IconPlus size={13} />}
              disabled={isBlocked || atLimit}
              onClick={() => onAddCard(card, 'side')}
            >
              {labels.addToSideBtn}
            </Button>
          )}

          {onShowRelatedArchetype && (
            <Button
              size="xs"
              variant="light"
              color="cyan"
              fullWidth
              leftSection={<IconSparkles size={13} />}
              disabled={!card.archetype}
              onClick={() => {
                if (card.archetype) onShowRelatedArchetype(card.archetype);
              }}
            >
              {card.archetype
                ? card.archetype.length <= 12
                  ? `${labels.relatedCardsBtn || 'Related Cards'} (${card.archetype})`
                  : labels.relatedCardsBtn || 'Related Cards'
                : labels.noRelatedArchetype || 'No Archetype'}
            </Button>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
}
