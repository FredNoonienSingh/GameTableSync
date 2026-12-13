'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Loader,
  Modal,
  Paper,
  ScrollArea,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import {
  IconAdjustmentsHorizontal,
  IconCards,
  IconPlus,
  IconSearch,
  IconSortDescending,
  IconTrash,
  IconX,
} from '@tabler/icons-react';
import type { TcgCardItem } from '../companions/TcgCardDatabasePanel';
import { getCardLimitInfo, getCardTotalCopiesInDeck } from './rulesEngine';
import type {
  TcgBanStatus,
  TcgDeckCardEntry,
  TcgDeckZone,
  TcgDeckbuilderLabels,
  TcgFormatSpec,
  TcgSearchFilters,
} from './types';

export interface DeckCardBrowserPaneProps {
  system: string;
  query: string;
  onQueryChange: (val: string) => void;
  filters: TcgSearchFilters;
  onFiltersChange: (next: TcgSearchFilters) => void;
  onClearFilters: () => void;
  onSearch: () => void;
  searching: boolean;
  results: TcgCardItem[];
  format: TcgFormatSpec;
  entries: TcgDeckCardEntry[];
  selectedCardId: string | null;
  onSelectCard: (card: TcgCardItem) => void;
  onAddCard: (card: TcgCardItem, zone: TcgDeckZone) => void;
  labels: TcgDeckbuilderLabels;
}

const YGO_CARD_TYPES = [
  { value: 'all', label: 'All Types' },
  { value: 'monster', label: 'All Monsters' },
  { value: 'extra', label: 'Extra Deck Monsters' },
  { value: 'Normal Monster', label: 'Normal Monster' },
  { value: 'Effect Monster', label: 'Effect Monster' },
  { value: 'Tuner Monster', label: 'Tuner Monster' },
  { value: 'Ritual Monster', label: 'Ritual Monster' },
  { value: 'Fusion Monster', label: 'Fusion Monster' },
  { value: 'Synchro Monster', label: 'Synchro Monster' },
  { value: 'XYZ Monster', label: 'Xyz Monster' },
  { value: 'Link Monster', label: 'Link Monster' },
  { value: 'Pendulum Effect Monster', label: 'Pendulum Monster' },
  { value: 'Spell Card', label: 'Spell Card' },
  { value: 'Trap Card', label: 'Trap Card' },
];

const YGO_ATTRIBUTES = ['DARK', 'LIGHT', 'EARTH', 'WATER', 'FIRE', 'WIND', 'DIVINE'];
const YGO_LEVELS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
const YGO_RACES = [
  'Dragon', 'Spellcaster', 'Warrior', 'Machine', 'Fiend', 'Zombie', 'Cyberse', 'Psychic',
  'Fairy', 'Beast', 'Beast-Warrior', 'Winged Beast', 'Dinosaur', 'Insect', 'Plant', 'Pyro',
  'Aqua', 'Thunder', 'Rock', 'Reptile', 'Sea Serpent', 'Fish', 'Wyrm', 'Illusion',
  'Divine-Beast', 'Normal', 'Quick-Play', 'Continuous', 'Field', 'Equip', 'Ritual', 'Counter',
];

const MTG_TYPES = [
  { value: 'all', label: 'All Types' },
  { value: 'Creature', label: 'Creature' },
  { value: 'Legendary', label: 'Legendary' },
  { value: 'Instant', label: 'Instant' },
  { value: 'Sorcery', label: 'Sorcery' },
  { value: 'Enchantment', label: 'Enchantment' },
  { value: 'Artifact', label: 'Artifact' },
  { value: 'Planeswalker', label: 'Planeswalker' },
  { value: 'Land', label: 'Land' },
];
const MTG_COLORS = [
  { value: 'W', label: 'W (White)' },
  { value: 'U', label: 'U (Blue)' },
  { value: 'B', label: 'B (Black)' },
  { value: 'R', label: 'R (Red)' },
  { value: 'G', label: 'G (Green)' },
  { value: 'C', label: 'C (Colorless)' },
];
const MTG_RARITIES = [
  { value: 'all', label: 'All Rarities' },
  { value: 'common', label: 'Common' },
  { value: 'uncommon', label: 'Uncommon' },
  { value: 'rare', label: 'Rare' },
  { value: 'mythic', label: 'Mythic' },
];

const PKMN_CATEGORIES = [
  { value: 'all', label: 'All Categories' },
  { value: 'Pokemon', label: 'Pokémon' },
  { value: 'Trainer', label: 'Trainer' },
  { value: 'Energy', label: 'Energy' },
];
const PKMN_TYPES = [
  'Fire', 'Water', 'Grass', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal', 'Dragon', 'Colorless',
];
const PKMN_STAGES = [
  { value: 'all', label: 'All Stages' },
  { value: 'Basic', label: 'Basic' },
  { value: 'Stage1', label: 'Stage 1' },
  { value: 'Stage2', label: 'Stage 2' },
];

const OP_TYPES = [
  { value: 'all', label: 'All Types' },
  { value: 'Leader', label: 'Leader' },
  { value: 'Character', label: 'Character' },
  { value: 'Event', label: 'Event' },
  { value: 'Stage', label: 'Stage' },
];
const OP_COLORS = ['Red', 'Green', 'Blue', 'Purple', 'Black', 'Yellow'];

const LORCANA_TYPES = [
  { value: 'all', label: 'All Types' },
  { value: 'Character', label: 'Character' },
  { value: 'Action', label: 'Action' },
  { value: 'Item', label: 'Item' },
  { value: 'Location', label: 'Location' },
];
const LORCANA_INKS = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];

const FAB_TYPES = [
  { value: 'all', label: 'All Types' },
  { value: 'Hero', label: 'Hero' },
  { value: 'Action', label: 'Action' },
  { value: 'Attack Reaction', label: 'Attack Reaction' },
  { value: 'Defense Reaction', label: 'Defense Reaction' },
  { value: 'Instant', label: 'Instant' },
  { value: 'Equipment', label: 'Equipment' },
  { value: 'Weapon', label: 'Weapon' },
];
const FAB_CLASSES = [
  'Generic', 'Brute', 'Guardian', 'Illusionist', 'Mechanologist', 'Ninja',
  'Ranger', 'Runeblade', 'Warrior', 'Wizard', 'Assassin', 'Bard',
];
const FAB_PITCHES = [
  { value: '1', label: 'Pitch 1 (Red)' },
  { value: '2', label: 'Pitch 2 (Yellow)' },
  { value: '3', label: 'Pitch 3 (Blue)' },
];

const SWU_TYPES = [
  { value: 'all', label: 'All Types' },
  { value: 'Leader', label: 'Leader' },
  { value: 'Base', label: 'Base' },
  { value: 'Unit', label: 'Unit' },
  { value: 'Event', label: 'Event' },
  { value: 'Upgrade', label: 'Upgrade' },
];
const SWU_ASPECTS = ['Vigilance', 'Command', 'Aggression', 'Cunning', 'Heroism', 'Villainy'];
const SWU_ARENAS = [
  { value: 'all', label: 'All Arenas' },
  { value: 'Ground', label: 'Ground' },
  { value: 'Space', label: 'Space' },
];

function getBanCircleText(status: TcgBanStatus): string | null {
  if (status === 'banned') return '0';
  if (status === 'limited') return '1';
  if (status === 'semi_limited') return '2';
  return null;
}

export function DeckCardBrowserPane({
  system,
  query,
  onQueryChange,
  filters,
  onFiltersChange,
  onClearFilters,
  onSearch,
  searching,
  results,
  format,
  entries,
  selectedCardId,
  onSelectCard,
  onAddCard,
  labels,
}: DeckCardBrowserPaneProps) {
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<TcgSearchFilters>(filters);

  const openFilterModal = () => {
    setDraftFilters(filters);
    setFilterModalOpen(true);
  };

  const applyDraftFilters = () => {
    onFiltersChange(draftFilters);
    setFilterModalOpen(false);
  };

  const activeChips = useMemo(() => {
    const chips: Array<{ key: keyof TcgSearchFilters; label: string }> = [];
    if (filters.archetype) {
      chips.push({ key: 'archetype', label: `${labels.filterArchetypeLabel || 'Archetype'}: ${filters.archetype}` });
    }
    if (filters.cardType && filters.cardType !== 'all') {
      chips.push({ key: 'cardType', label: filters.cardType });
    }
    if (filters.attribute) {
      chips.push({ key: 'attribute', label: filters.attribute });
    }
    if (filters.color) {
      chips.push({ key: 'color', label: filters.color });
    }
    if (filters.race) {
      chips.push({ key: 'race', label: filters.race });
    }
    if (filters.level) {
      chips.push({ key: 'level', label: `★ ${filters.level}` });
    }
    if (filters.stage && filters.stage !== 'all') {
      chips.push({ key: 'stage', label: filters.stage });
    }
    if (filters.arena && filters.arena !== 'all') {
      chips.push({ key: 'arena', label: filters.arena });
    }
    if (filters.pitch) {
      chips.push({ key: 'pitch', label: `Pitch ${filters.pitch}` });
    }
    if (filters.inkable && filters.inkable !== 'all') {
      chips.push({ key: 'inkable', label: filters.inkable });
    }
    if (filters.rarity && filters.rarity !== 'all') {
      chips.push({ key: 'rarity', label: filters.rarity });
    }
    if (filters.costMin) {
      chips.push({ key: 'costMin', label: `Cost ≥ ${filters.costMin}` });
    }
    if (filters.costMax) {
      chips.push({ key: 'costMax', label: `Cost ≤ ${filters.costMax}` });
    }
    if (filters.atkMin) {
      chips.push({ key: 'atkMin', label: `${system === 'Yu-Gi-Oh!' ? 'ATK' : 'Power'} ≥ ${filters.atkMin}` });
    }
    if (filters.atkMax) {
      chips.push({ key: 'atkMax', label: `${system === 'Yu-Gi-Oh!' ? 'ATK' : 'Power'} ≤ ${filters.atkMax}` });
    }
    if (filters.defMin) {
      chips.push({ key: 'defMin', label: `DEF ≥ ${filters.defMin}` });
    }
    if (filters.defMax) {
      chips.push({ key: 'defMax', label: `DEF ≤ ${filters.defMax}` });
    }
    if (filters.hpMin) {
      chips.push({ key: 'hpMin', label: `HP ≥ ${filters.hpMin}` });
    }
    if (filters.hpMax) {
      chips.push({ key: 'hpMax', label: `HP ≤ ${filters.hpMax}` });
    }
    if (filters.loreMin) {
      chips.push({ key: 'loreMin', label: `Lore ≥ ${filters.loreMin}` });
    }
    if (filters.banlistStatus && filters.banlistStatus !== 'all') {
      chips.push({ key: 'banlistStatus', label: filters.banlistStatus });
    }
    return chips;
  }, [filters, labels.filterArchetypeLabel, system]);

  const removeSingleFilter = (key: keyof TcgSearchFilters) => {
    onFiltersChange({ ...filters, [key]: '' });
  };

  const sortOptions = useMemo(() => {
    if (system === 'Yu-Gi-Oh!') {
      return [
        { value: 'new', label: labels.sortNewOption || 'Newest' },
        { value: 'name', label: labels.sortNameOption || 'Name (A–Z)' },
        { value: 'atk', label: labels.sortAtkOption || 'ATK' },
        { value: 'def', label: labels.sortDefOption || 'DEF' },
        { value: 'level', label: labels.sortLevelOption || 'Level / Rank' },
      ];
    }
    if (system === 'Magic: The Gathering') {
      return [
        { value: 'popular', label: 'Popular (EDHREC)' },
        { value: 'name', label: labels.sortNameOption || 'Name (A–Z)' },
        { value: 'cmc', label: 'Mana Value (CMC)' },
        { value: 'new', label: labels.sortNewOption || 'Newest' },
      ];
    }
    if (system === 'Pokémon TCG') {
      return [
        { value: 'hp', label: 'HP (Highest)' },
        { value: 'name', label: labels.sortNameOption || 'Name (A–Z)' },
      ];
    }
    if (system === 'Lorcana') {
      return [
        { value: 'cmc', label: 'Ink Cost' },
        { value: 'lore', label: 'Lore' },
        { value: 'name', label: labels.sortNameOption || 'Name (A–Z)' },
      ];
    }
    return [
      { value: 'cmc', label: 'Cost' },
      { value: 'atk', label: 'Power' },
      { value: 'name', label: labels.sortNameOption || 'Name (A–Z)' },
    ];
  }, [system, labels]);

  const activeSortValue = sortOptions.some((o) => o.value === filters.sort)
    ? filters.sort || sortOptions[0].value
    : sortOptions[0].value;

  return (
    <Paper p="sm" radius="md" className="gts-panel-card gts-md-browser-pane">
      <Stack gap="xs" className="gts-md-browser-inner">
        {/* Search Row + Filter & Clear buttons */}
        <Group gap={6} wrap="nowrap">
          <TextInput
            size="xs"
            placeholder={labels.searchPlaceholder}
            value={query}
            onChange={(e) => onQueryChange(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onSearch();
            }}
            leftSection={<IconSearch size={14} />}
            className="gts-flex-1"
          />

          <Tooltip label={labels.filterButtonLabel || 'Filter'}>
            <ActionIcon
              size="md"
              variant={activeChips.length > 0 ? 'filled' : 'default'}
              color={activeChips.length > 0 ? 'brandBlue' : 'gray'}
              onClick={openFilterModal}
              aria-label={labels.filterButtonLabel || 'Filter'}
            >
              <IconAdjustmentsHorizontal size={16} />
            </ActionIcon>
          </Tooltip>

          <Tooltip label={labels.filterClearBtn || 'Reset Filters'}>
            <ActionIcon
              size="md"
              variant="default"
              color="gray"
              disabled={activeChips.length === 0 && !query}
              onClick={onClearFilters}
              aria-label={labels.filterClearBtn || 'Reset Filters'}
            >
              <IconTrash size={15} />
            </ActionIcon>
          </Tooltip>
        </Group>

        {/* Sort + Result Count Row */}
        <Group justify="space-between" align="center" gap="xs" wrap="nowrap">
          <Select
            size="xs"
            value={activeSortValue}
            onChange={(val) => onFiltersChange({ ...filters, sort: val || sortOptions[0].value })}
            data={sortOptions}
            leftSection={<IconSortDescending size={13} />}
            className="gts-flex-1"
          />
          <Badge size="xs" variant="light" color="gray" ff="monospace">
            {results.length}
          </Badge>
        </Group>

        {/* Active Filter Chips */}
        {activeChips.length > 0 && (
          <Group gap={4} wrap="wrap">
            {activeChips.map((chip) => (
              <Badge
                key={chip.key}
                size="xs"
                variant="light"
                color="cyan"
                rightSection={
                  <IconX
                    size={10}
                    className="gts-clickable-pill"
                    onClick={() => removeSingleFilter(chip.key)}
                  />
                }
              >
                {chip.label}
              </Badge>
            ))}
          </Group>
        )}

        {/* Visual 4-Column Card Art Grid */}
        <ScrollArea className="gts-md-browser-scroll" offsetScrollbars>
          {searching ? (
            <Stack align="center" justify="center" py="xl">
              <Loader size="sm" color="brandBlue" />
            </Stack>
          ) : results.length === 0 ? (
            <Stack align="center" justify="center" py="xl" gap="xs">
              <IconCards size={28} className="gts-text-muted" />
              <Text size="xs" c="dimmed" ta="center">
                {labels.emptySearchResult}
              </Text>
            </Stack>
          ) : (
            <Box className="gts-md-browser-grid">
              {results.map((card) => {
                const limitInfo = getCardLimitInfo(card, format);
                const totalCopies = getCardTotalCopiesInDeck(entries, card);
                const isBlocked =
                  limitInfo.banStatus === 'banned' || limitInfo.banStatus === 'not_legal';
                const atLimit = totalCopies >= limitInfo.max;
                const isSelected = selectedCardId === card.id;
                const banCircle = getBanCircleText(limitInfo.banStatus);

                return (
                  <Tooltip
                    key={card.id}
                    label={`${card.name}${card.stats ? ` • ${card.stats}` : ''}`}
                    openDelay={350}
                    position="left"
                  >
                    <Box
                      className={`gts-md-browser-tile ${isSelected ? 'gts-md-tile-selected' : ''} ${isBlocked ? 'gts-md-tile-banned' : ''}`}
                      onClick={() => onSelectCard(card)}
                      onDoubleClick={() => {
                        if (!isBlocked && !atLimit) {
                          onAddCard(card, limitInfo.defaultZone);
                        }
                      }}
                    >
                      {card.image_url ? (
                        <img
                          src={card.image_url}
                          alt={card.name}
                          loading="lazy"
                          className="gts-md-tile-img"
                        />
                      ) : (
                        <Box className="gts-card-art-placeholder">
                          <Text size="10px" ta="center" lineClamp={3} px={3}>
                            {card.name}
                          </Text>
                        </Box>
                      )}

                      {banCircle && (
                        <Box className={`gts-ban-circle gts-ban-circle-${limitInfo.banStatus}`}>
                          {banCircle}
                        </Box>
                      )}

                      {totalCopies > 0 && (
                        <Box className="gts-md-copy-badge">×{totalCopies}</Box>
                      )}

                      {!isBlocked && !atLimit && (
                        <ActionIcon
                          size="xs"
                          radius="xl"
                          color="brandBlue"
                          variant="filled"
                          className="gts-md-tile-add-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddCard(card, limitInfo.defaultZone);
                          }}
                          aria-label={`Add ${card.name}`}
                        >
                          <IconPlus size={11} />
                        </ActionIcon>
                      )}
                    </Box>
                  </Tooltip>
                );
              })}
            </Box>
          )}
        </ScrollArea>
      </Stack>

      {/* Per-Game Dynamic Filter Modal */}
      <Modal
        opened={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        title={`${labels.filterButtonLabel || 'Card Filters'} — ${system}`}
        size="lg"
        centered
      >
        <Stack gap="md">
          {/* YU-GI-OH! FILTERS */}
          {system === 'Yu-Gi-Oh!' && (
            <>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                <Select
                  size="xs"
                  label={labels.filterTypeLabel}
                  value={draftFilters.cardType || 'all'}
                  onChange={(val) =>
                    setDraftFilters((prev) => ({ ...prev, cardType: val || 'all' }))
                  }
                  data={YGO_CARD_TYPES}
                />
                <Select
                  size="xs"
                  label={labels.filterRaceLabel || 'Monster Type / Spell-Trap Icon'}
                  placeholder={labels.filterAllOption}
                  clearable
                  searchable
                  value={draftFilters.race || null}
                  onChange={(val) =>
                    setDraftFilters((prev) => ({ ...prev, race: val || '' }))
                  }
                  data={YGO_RACES.map((r) => ({ value: r, label: r }))}
                />
              </SimpleGrid>

              <Stack gap={6}>
                <Text size="xs" fw={600}>
                  {labels.filterAttributeLabel || 'Attribute'}
                </Text>
                <Group gap={6} wrap="wrap">
                  {YGO_ATTRIBUTES.map((attr) => (
                    <Button
                      key={attr}
                      size="compact-xs"
                      variant={draftFilters.attribute === attr ? 'filled' : 'default'}
                      color={draftFilters.attribute === attr ? 'brandBlue' : 'gray'}
                      onClick={() =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          attribute: prev.attribute === attr ? '' : attr,
                        }))
                      }
                    >
                      {attr}
                    </Button>
                  ))}
                </Group>
              </Stack>

              <Stack gap={6}>
                <Text size="xs" fw={600}>
                  {labels.filterLevelLabel || 'Level / Rank'}
                </Text>
                <Group gap={6} wrap="wrap">
                  {YGO_LEVELS.map((lvl) => (
                    <Button
                      key={lvl}
                      size="compact-xs"
                      variant={draftFilters.level === lvl ? 'filled' : 'default'}
                      color={draftFilters.level === lvl ? 'yellow' : 'gray'}
                      onClick={() =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          level: prev.level === lvl ? '' : lvl,
                        }))
                      }
                    >
                      ★ {lvl}
                    </Button>
                  ))}
                </Group>
              </Stack>

              <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
                <TextInput
                  size="xs"
                  label={`${labels.filterAtkRangeLabel || 'ATK'} Min`}
                  placeholder="0"
                  value={draftFilters.atkMin || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, atkMin: val }));
                  }}
                />
                <TextInput
                  size="xs"
                  label={`${labels.filterAtkRangeLabel || 'ATK'} Max`}
                  placeholder="5000"
                  value={draftFilters.atkMax || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, atkMax: val }));
                  }}
                />
                <TextInput
                  size="xs"
                  label={`${labels.filterDefRangeLabel || 'DEF'} Min`}
                  placeholder="0"
                  value={draftFilters.defMin || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, defMin: val }));
                  }}
                />
                <TextInput
                  size="xs"
                  label={`${labels.filterDefRangeLabel || 'DEF'} Max`}
                  placeholder="5000"
                  value={draftFilters.defMax || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, defMax: val }));
                  }}
                />
              </SimpleGrid>

              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                <TextInput
                  size="xs"
                  label={labels.filterArchetypeLabel || 'Archetype'}
                  placeholder={labels.filterArchetypePlaceholder || 'e.g. Blue-Eyes, Sky Striker'}
                  value={draftFilters.archetype || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, archetype: val }));
                  }}
                />
                <Select
                  size="xs"
                  label={labels.filterLegalityLabel}
                  value={draftFilters.banlistStatus || 'all'}
                  onChange={(val) =>
                    setDraftFilters((prev) => ({ ...prev, banlistStatus: val || 'all' }))
                  }
                  data={[
                    { value: 'all', label: labels.filterAllOption },
                    { value: 'legal', label: labels.filterLegalOnlyOption },
                    { value: 'restricted', label: labels.filterRestrictedOption },
                    { value: 'banned', label: labels.filterBannedOption },
                  ]}
                />
              </SimpleGrid>
            </>
          )}

          {/* MAGIC: THE GATHERING FILTERS */}
          {system === 'Magic: The Gathering' && (
            <>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                <Select
                  size="xs"
                  label={labels.filterTypeLabel}
                  value={draftFilters.cardType || 'all'}
                  onChange={(val) =>
                    setDraftFilters((prev) => ({ ...prev, cardType: val || 'all' }))
                  }
                  data={MTG_TYPES}
                />
                <Select
                  size="xs"
                  label="Rarity"
                  value={draftFilters.rarity || 'all'}
                  onChange={(val) =>
                    setDraftFilters((prev) => ({ ...prev, rarity: val || 'all' }))
                  }
                  data={MTG_RARITIES}
                />
              </SimpleGrid>

              <Stack gap={6}>
                <Text size="xs" fw={600}>
                  {labels.filterColorLabel}
                </Text>
                <Group gap={6} wrap="wrap">
                  {MTG_COLORS.map((c) => (
                    <Button
                      key={c.value}
                      size="compact-xs"
                      variant={draftFilters.color === c.value ? 'filled' : 'default'}
                      color={draftFilters.color === c.value ? 'brandBlue' : 'gray'}
                      onClick={() =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          color: prev.color === c.value ? '' : c.value,
                        }))
                      }
                    >
                      {c.label}
                    </Button>
                  ))}
                </Group>
              </Stack>

              <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="xs">
                <TextInput
                  size="xs"
                  label="CMC Min"
                  placeholder="0"
                  value={draftFilters.costMin || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, costMin: val }));
                  }}
                />
                <TextInput
                  size="xs"
                  label="CMC Max"
                  placeholder="10"
                  value={draftFilters.costMax || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, costMax: val }));
                  }}
                />
                <TextInput
                  size="xs"
                  label="Subtype / Tribal"
                  placeholder="e.g. Dragon, Elf, Angel"
                  value={draftFilters.archetype || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, archetype: val }));
                  }}
                />
              </SimpleGrid>

              <Select
                size="xs"
                label={labels.filterLegalityLabel}
                value={draftFilters.banlistStatus || 'all'}
                onChange={(val) =>
                  setDraftFilters((prev) => ({ ...prev, banlistStatus: val || 'all' }))
                }
                data={[
                  { value: 'all', label: labels.filterAllOption },
                  { value: 'legal', label: labels.filterLegalOnlyOption },
                  { value: 'banned', label: labels.filterBannedOption },
                ]}
              />
            </>
          )}

          {/* POKÉMON TCG FILTERS */}
          {system === 'Pokémon TCG' && (
            <>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                <Select
                  size="xs"
                  label={labels.filterTypeLabel}
                  value={draftFilters.cardType || 'all'}
                  onChange={(val) =>
                    setDraftFilters((prev) => ({ ...prev, cardType: val || 'all' }))
                  }
                  data={PKMN_CATEGORIES}
                />
                <Select
                  size="xs"
                  label="Stage"
                  value={draftFilters.stage || 'all'}
                  onChange={(val) =>
                    setDraftFilters((prev) => ({ ...prev, stage: val || 'all' }))
                  }
                  data={PKMN_STAGES}
                />
              </SimpleGrid>

              <Stack gap={6}>
                <Text size="xs" fw={600}>
                  Energy Type
                </Text>
                <Group gap={6} wrap="wrap">
                  {PKMN_TYPES.map((tp) => (
                    <Button
                      key={tp}
                      size="compact-xs"
                      variant={draftFilters.color === tp ? 'filled' : 'default'}
                      color={draftFilters.color === tp ? 'brandBlue' : 'gray'}
                      onClick={() =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          color: prev.color === tp ? '' : tp,
                        }))
                      }
                    >
                      {tp}
                    </Button>
                  ))}
                </Group>
              </Stack>

              <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="xs">
                <TextInput
                  size="xs"
                  label="HP Min"
                  placeholder="60"
                  value={draftFilters.hpMin || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, hpMin: val }));
                  }}
                />
                <TextInput
                  size="xs"
                  label="HP Max"
                  placeholder="340"
                  value={draftFilters.hpMax || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, hpMax: val }));
                  }}
                />
                <Select
                  size="xs"
                  label={labels.filterLegalityLabel}
                  value={draftFilters.banlistStatus || 'all'}
                  onChange={(val) =>
                    setDraftFilters((prev) => ({ ...prev, banlistStatus: val || 'all' }))
                  }
                  data={[
                    { value: 'all', label: labels.filterAllOption },
                    { value: 'legal', label: labels.filterLegalOnlyOption },
                  ]}
                />
              </SimpleGrid>
            </>
          )}

          {/* ONE PIECE CARD GAME FILTERS */}
          {system === 'One Piece Card Game' && (
            <>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                <Select
                  size="xs"
                  label={labels.filterTypeLabel}
                  value={draftFilters.cardType || 'all'}
                  onChange={(val) =>
                    setDraftFilters((prev) => ({ ...prev, cardType: val || 'all' }))
                  }
                  data={OP_TYPES}
                />
                <TextInput
                  size="xs"
                  label="Crew / Trait"
                  placeholder="e.g. Straw Hat Crew, Navy"
                  value={draftFilters.archetype || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, archetype: val }));
                  }}
                />
              </SimpleGrid>

              <Stack gap={6}>
                <Text size="xs" fw={600}>
                  {labels.filterColorLabel}
                </Text>
                <Group gap={6} wrap="wrap">
                  {OP_COLORS.map((c) => (
                    <Button
                      key={c}
                      size="compact-xs"
                      variant={draftFilters.color === c ? 'filled' : 'default'}
                      color={draftFilters.color === c ? 'brandBlue' : 'gray'}
                      onClick={() =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          color: prev.color === c ? '' : c,
                        }))
                      }
                    >
                      {c}
                    </Button>
                  ))}
                </Group>
              </Stack>

              <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
                <TextInput
                  size="xs"
                  label="Cost Min"
                  placeholder="0"
                  value={draftFilters.costMin || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, costMin: val }));
                  }}
                />
                <TextInput
                  size="xs"
                  label="Cost Max"
                  placeholder="10"
                  value={draftFilters.costMax || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, costMax: val }));
                  }}
                />
                <TextInput
                  size="xs"
                  label="Power Min"
                  placeholder="3000"
                  value={draftFilters.atkMin || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, atkMin: val }));
                  }}
                />
                <TextInput
                  size="xs"
                  label="Power Max"
                  placeholder="12000"
                  value={draftFilters.atkMax || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, atkMax: val }));
                  }}
                />
              </SimpleGrid>
            </>
          )}

          {/* DISNEY LORCANA FILTERS */}
          {system === 'Lorcana' && (
            <>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                <Select
                  size="xs"
                  label={labels.filterTypeLabel}
                  value={draftFilters.cardType || 'all'}
                  onChange={(val) =>
                    setDraftFilters((prev) => ({ ...prev, cardType: val || 'all' }))
                  }
                  data={LORCANA_TYPES}
                />
                <Select
                  size="xs"
                  label="Inkwell"
                  value={draftFilters.inkable || 'all'}
                  onChange={(val) =>
                    setDraftFilters((prev) => ({ ...prev, inkable: val || 'all' }))
                  }
                  data={[
                    { value: 'all', label: labels.filterAllOption },
                    { value: 'inkable', label: 'Inkable Only' },
                    { value: 'uninkable', label: 'Uninkable Only' },
                  ]}
                />
              </SimpleGrid>

              <Stack gap={6}>
                <Text size="xs" fw={600}>
                  Ink Color
                </Text>
                <Group gap={6} wrap="wrap">
                  {LORCANA_INKS.map((ink) => (
                    <Button
                      key={ink}
                      size="compact-xs"
                      variant={draftFilters.color === ink ? 'filled' : 'default'}
                      color={draftFilters.color === ink ? 'brandBlue' : 'gray'}
                      onClick={() =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          color: prev.color === ink ? '' : ink,
                        }))
                      }
                    >
                      {ink}
                    </Button>
                  ))}
                </Group>
              </Stack>

              <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="xs">
                <TextInput
                  size="xs"
                  label="Cost Min"
                  placeholder="1"
                  value={draftFilters.costMin || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, costMin: val }));
                  }}
                />
                <TextInput
                  size="xs"
                  label="Cost Max"
                  placeholder="9"
                  value={draftFilters.costMax || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, costMax: val }));
                  }}
                />
                <TextInput
                  size="xs"
                  label="Min Lore"
                  placeholder="1"
                  value={draftFilters.loreMin || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, loreMin: val }));
                  }}
                />
              </SimpleGrid>
            </>
          )}

          {/* FLESH AND BLOOD FILTERS */}
          {system === 'Flesh and Blood' && (
            <>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                <Select
                  size="xs"
                  label={labels.filterTypeLabel}
                  value={draftFilters.cardType || 'all'}
                  onChange={(val) =>
                    setDraftFilters((prev) => ({ ...prev, cardType: val || 'all' }))
                  }
                  data={FAB_TYPES}
                />
                <Select
                  size="xs"
                  label="Class"
                  placeholder={labels.filterAllOption}
                  clearable
                  searchable
                  value={draftFilters.archetype || null}
                  onChange={(val) =>
                    setDraftFilters((prev) => ({ ...prev, archetype: val || '' }))
                  }
                  data={FAB_CLASSES.map((c) => ({ value: c, label: c }))}
                />
              </SimpleGrid>

              <Stack gap={6}>
                <Text size="xs" fw={600}>
                  Pitch Value
                </Text>
                <Group gap={6} wrap="wrap">
                  {FAB_PITCHES.map((p) => (
                    <Button
                      key={p.value}
                      size="compact-xs"
                      variant={draftFilters.pitch === p.value ? 'filled' : 'default'}
                      color={
                        draftFilters.pitch === p.value
                          ? p.value === '1'
                            ? 'red'
                            : p.value === '2'
                              ? 'yellow'
                              : 'blue'
                          : 'gray'
                      }
                      onClick={() =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          pitch: prev.pitch === p.value ? '' : p.value,
                        }))
                      }
                    >
                      {p.label}
                    </Button>
                  ))}
                </Group>
              </Stack>

              <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="xs">
                <TextInput
                  size="xs"
                  label="Cost Min"
                  placeholder="0"
                  value={draftFilters.costMin || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, costMin: val }));
                  }}
                />
                <TextInput
                  size="xs"
                  label="Cost Max"
                  placeholder="6"
                  value={draftFilters.costMax || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, costMax: val }));
                  }}
                />
                <Select
                  size="xs"
                  label={labels.filterLegalityLabel}
                  value={draftFilters.banlistStatus || 'all'}
                  onChange={(val) =>
                    setDraftFilters((prev) => ({ ...prev, banlistStatus: val || 'all' }))
                  }
                  data={[
                    { value: 'all', label: labels.filterAllOption },
                    { value: 'legal', label: labels.filterLegalOnlyOption },
                    { value: 'banned', label: labels.filterBannedOption },
                  ]}
                />
              </SimpleGrid>
            </>
          )}

          {/* STAR WARS: UNLIMITED FILTERS */}
          {system === 'Star Wars: Unlimited' && (
            <>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                <Select
                  size="xs"
                  label={labels.filterTypeLabel}
                  value={draftFilters.cardType || 'all'}
                  onChange={(val) =>
                    setDraftFilters((prev) => ({ ...prev, cardType: val || 'all' }))
                  }
                  data={SWU_TYPES}
                />
                <Select
                  size="xs"
                  label="Arena"
                  value={draftFilters.arena || 'all'}
                  onChange={(val) =>
                    setDraftFilters((prev) => ({ ...prev, arena: val || 'all' }))
                  }
                  data={SWU_ARENAS}
                />
              </SimpleGrid>

              <Stack gap={6}>
                <Text size="xs" fw={600}>
                  Aspect
                </Text>
                <Group gap={6} wrap="wrap">
                  {SWU_ASPECTS.map((asp) => (
                    <Button
                      key={asp}
                      size="compact-xs"
                      variant={draftFilters.color === asp ? 'filled' : 'default'}
                      color={draftFilters.color === asp ? 'brandBlue' : 'gray'}
                      onClick={() =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          color: prev.color === asp ? '' : asp,
                        }))
                      }
                    >
                      {asp}
                    </Button>
                  ))}
                </Group>
              </Stack>

              <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="xs">
                <TextInput
                  size="xs"
                  label="Cost Min"
                  placeholder="0"
                  value={draftFilters.costMin || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, costMin: val }));
                  }}
                />
                <TextInput
                  size="xs"
                  label="Cost Max"
                  placeholder="10"
                  value={draftFilters.costMax || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, costMax: val }));
                  }}
                />
                <TextInput
                  size="xs"
                  label="Trait"
                  placeholder="e.g. REBEL, JEDI, IMPERIAL"
                  value={draftFilters.archetype || ''}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setDraftFilters((prev) => ({ ...prev, archetype: val }));
                  }}
                />
              </SimpleGrid>
            </>
          )}

          <Divider />

          <Group justify="space-between">
            <Button
              size="xs"
              variant="subtle"
              color="gray"
              onClick={() => {
                const empty: TcgSearchFilters = { sort: activeSortValue };
                setDraftFilters(empty);
                onFiltersChange(empty);
                setFilterModalOpen(false);
              }}
            >
              {labels.filterClearBtn || 'Reset'}
            </Button>
            <Button size="xs" color="brandBlue" onClick={applyDraftFilters}>
              {labels.filterApplyBtn || 'Apply Filters'}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Paper>
  );
}
