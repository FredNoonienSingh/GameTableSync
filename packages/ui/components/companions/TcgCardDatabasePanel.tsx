'use client';

import React, { useState } from 'react';
import {
  Badge,
  Button,
  Group,
  Loader,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import {
  IconCards,
  IconDatabase,
  IconExternalLink,
  IconSearch,
} from '@tabler/icons-react';

export interface TcgDataSourceItem {
  id: string;
  system: string;
  provider: string;
  endpoint: string;
  docs_url: string;
  auth_required: boolean;
  status: string;
}

export interface TcgCardItem {
  id: string;
  system: string;
  name: string;
  type_line: string;
  card_type?: string | null;
  human_type?: string | null;
  frame_type?: string | null;
  race?: string | null;
  attribute?: string | null;
  level?: number | null;
  linkval?: number | null;
  atk?: number | null;
  def?: number | null;
  hp?: number | null;
  pitch?: number | null;
  lore?: number | null;
  counter_amount?: number | null;
  life?: number | null;
  arena?: string | null;
  stage?: string | null;
  regulation_mark?: string | null;
  archetype?: string | null;
  cost: string;
  cmc?: number;
  stats: string;
  oracle_text: string;
  set_name: string;
  rarity: string;
  image_url?: string | null;
  image_url_large?: string | null;
  source_name: string;
  is_live?: boolean;
  colors?: string[];
  deck_zone_hint?: string;
  is_unlimited_copies?: boolean;
  is_ace_spec?: boolean;
  is_inkable?: boolean;
  banlist?: Record<string, string>;
}

export interface TcgCardDatabaseLabels {
  title: string;
  subtitle: string;
  sourcesHeading: string;
  systemLabel: string;
  searchPlaceholder: string;
  searchBtn: string;
  liveModeBadge: string;
  curatedModeBadge: string;
  emptyResult: string;
  docsLinkLabel: string;
  selectCardBtn?: string;
}

export interface TcgCardDatabasePanelProps {
  sources: TcgDataSourceItem[];
  cards: TcgCardItem[];
  selectedSystem: string;
  searchQuery: string;
  sourceMode?: 'live' | 'curated';
  loading?: boolean;
  onSystemChange: (system: string) => void;
  onSearchQueryChange: (query: string) => void;
  onSearchSubmit: () => void;
  onSelectCard?: (card: TcgCardItem) => void;
  labels: TcgCardDatabaseLabels;
}

const DEFAULT_SYSTEMS = [
  'Magic: The Gathering',
  'Yu-Gi-Oh!',
  'Pokémon TCG',
  'One Piece Card Game',
  'Lorcana',
  'Flesh and Blood',
  'Star Wars: Unlimited',
];

export function TcgCardDatabasePanel({
  sources,
  cards,
  selectedSystem,
  searchQuery,
  sourceMode = 'curated',
  loading = false,
  onSystemChange,
  onSearchQueryChange,
  onSearchSubmit,
  onSelectCard,
  labels,
}: TcgCardDatabasePanelProps) {
  const [showSources, setShowSources] = useState(true);

  const systemOptions =
    sources.length > 0
      ? sources.map((s) => ({ value: s.system, label: `${s.system} (${s.provider})` }))
      : DEFAULT_SYSTEMS.map((s) => ({ value: s, label: s }));

  const activeSource = sources.find((s) => s.system === selectedSystem);

  return (
    <Paper p={{ base: 'md', md: 'lg' }} radius="md" className="gts-companion-shell">
      <Stack gap="md">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
          <Group gap="xs">
            <IconDatabase size={18} className="gts-section-icon" />
            <Stack gap={2}>
              <Text className="gts-section-heading">{labels.title}</Text>
              <Text size="xs" className="gts-text-secondary">
                {labels.subtitle}
              </Text>
            </Stack>
          </Group>
          <Group gap="xs">
            <Badge
              size="xs"
              variant="light"
              color={sourceMode === 'live' ? 'teal' : 'blue'}
            >
              {sourceMode === 'live' ? labels.liveModeBadge : labels.curatedModeBadge}
            </Badge>
            <Button
              size="xs"
              variant="subtle"
              onClick={() => setShowSources((v) => !v)}
            >
              {labels.sourcesHeading} ({sources.length})
            </Button>
          </Group>
        </Group>

        {showSources && sources.length > 0 && (
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="xs">
            {sources.map((src) => (
              <Paper
                key={src.id}
                p="xs"
                radius="md"
                className="gts-subcard gts-clickable"
                onClick={() => onSystemChange(src.system)}
              >
                <Group justify="space-between" wrap="nowrap" gap="xs">
                  <Stack gap={2}>
                    <Text size="xs" fw={700} className="gts-text-heading">
                      {src.system}
                    </Text>
                    <Text size="11px" className="gts-text-muted">
                      {src.provider}
                    </Text>
                  </Stack>
                  <Badge
                    size="xs"
                    variant={src.system === selectedSystem ? 'filled' : 'outline'}
                  >
                    {src.status.toUpperCase()}
                  </Badge>
                </Group>
              </Paper>
            ))}
          </SimpleGrid>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchSubmit();
          }}
        >
          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
            <Select
              label={labels.systemLabel}
              value={selectedSystem}
              onChange={(v) => v && onSystemChange(v)}
              data={systemOptions}
            />
            <TextInput
              label={labels.searchPlaceholder}
              placeholder={labels.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.currentTarget.value)}
              leftSection={<IconSearch size={15} />}
            />
            <Group align="flex-end" gap="xs" pt={{ base: 0, sm: 22 }}>
              <Button
                type="submit"
                loading={loading}
                leftSection={<IconSearch size={15} />}
              >
                {labels.searchBtn}
              </Button>
              {activeSource?.docs_url && (
                <Button
                  component="a"
                  href={activeSource.docs_url}
                  target="_blank"
                  rel="noreferrer"
                  variant="subtle"
                  size="xs"
                  rightSection={<IconExternalLink size={13} />}
                >
                  {labels.docsLinkLabel}
                </Button>
              )}
            </Group>
          </SimpleGrid>
        </form>

        {loading ? (
          <Group justify="center" py="lg">
            <Loader size="sm" />
          </Group>
        ) : cards.length === 0 ? (
          <div className="gts-empty-state">{labels.emptyResult}</div>
        ) : (
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
            {cards.map((card) => (
              <Paper key={card.id} p="sm" radius="md" className="gts-subcard gts-tcg-card-tile">
                <Stack gap={6}>
                  <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
                    <Group gap="sm" wrap="nowrap">
                      {card.image_url ? (
                        <img
                          src={card.image_url}
                          alt={card.name}
                          className="gts-tcg-card-thumb"
                        />
                      ) : (
                        <IconCards size={22} className="gts-section-icon" />
                      )}
                      <Stack gap={2}>
                        <Text size="sm" fw={700} className="gts-text-heading">
                          {card.name}
                        </Text>
                        <Text size="xs" className="gts-text-secondary">
                          {card.type_line}
                        </Text>
                        {card.stats && (
                          <Text size="xs" fw={600} className="gts-text-heading">
                            {card.stats}
                          </Text>
                        )}
                      </Stack>
                    </Group>

                    <Stack gap={4} align="flex-end">
                      {card.cost && (
                        <Badge size="xs" variant="outline" className="gts-tier-badge">
                          {card.cost}
                        </Badge>
                      )}
                      <Badge size="xs" variant="light">
                        {card.source_name}
                      </Badge>
                    </Stack>
                  </Group>

                  {card.oracle_text && (
                    <Text size="xs" className="gts-text-muted" lineClamp={3}>
                      {card.oracle_text}
                    </Text>
                  )}

                  <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                    <Text size="11px" className="gts-text-muted">
                      {card.set_name} • {card.rarity}
                    </Text>
                    {onSelectCard && labels.selectCardBtn && (
                      <Button
                        size="compact-xs"
                        variant="light"
                        onClick={() => onSelectCard(card)}
                      >
                        {labels.selectCardBtn}
                      </Button>
                    )}
                  </Group>
                </Stack>
              </Paper>
            ))}
          </SimpleGrid>
        )}
      </Stack>
    </Paper>
  );
}
