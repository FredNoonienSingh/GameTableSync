'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Drawer,
  Group,
  Loader,
  Paper,
  ScrollArea,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import {
  IconBook2,
  IconPlus,
  IconSearch,
} from '@tabler/icons-react';
import type {
  RpgCompendiumEntry,
  RpgStudioLabels,
  RpgSystemId,
} from './types';

export interface RpgCompendiumDrawerProps {
  opened: boolean;
  onClose: () => void;
  system: RpgSystemId;
  onSearchCompendium: (
    system: RpgSystemId,
    category: string,
    query: string
  ) => Promise<RpgCompendiumEntry[]>;
  onAddEntryToSheet: (entry: RpgCompendiumEntry) => void;
  labels: RpgStudioLabels;
}

function getCategoriesForSystem(system: RpgSystemId): Array<{ value: string; label: string }> {
  if (system === 'D&D 5e') {
    return [
      { value: 'spells', label: 'Spells' },
      { value: 'weapons', label: 'Weapons' },
      { value: 'abilities', label: 'Feats' },
      { value: 'items', label: 'Magic Items' },
      { value: 'monsters', label: 'Monsters' },
    ];
  }
  if (system === 'Pathfinder 2e') {
    return [
      { value: 'all', label: 'All' },
      { value: 'spells', label: 'Spells' },
      { value: 'abilities', label: 'Feats' },
      { value: 'weapons', label: 'Weapons' },
      { value: 'items', label: 'Items' },
    ];
  }
  if (system === 'DSA 5') {
    return [
      { value: 'all', label: 'Alle' },
      { value: 'spells', label: 'Zauber' },
      { value: 'skills', label: 'Talente' },
      { value: 'weapons', label: 'Waffen' },
      { value: 'items', label: 'Ausrüstung' },
    ];
  }
  if (system === 'Call of Cthulhu 7e') {
    return [
      { value: 'all', label: 'All' },
      { value: 'skills', label: 'Skills' },
      { value: 'weapons', label: 'Weapons' },
      { value: 'items', label: 'Gear' },
    ];
  }
  return [
    { value: 'all', label: 'All' },
    { value: 'weapons', label: 'Weapons' },
    { value: 'abilities', label: 'Cyberware' },
    { value: 'skills', label: 'Skills' },
    { value: 'items', label: 'Gear' },
  ];
}

export function RpgCompendiumDrawer({
  opened,
  onClose,
  system,
  onSearchCompendium,
  onAddEntryToSheet,
  labels,
}: RpgCompendiumDrawerProps) {
  const categories = getCategoriesForSystem(system);
  const [category, setCategory] = useState<string>(categories[0].value);
  const [query, setQuery] = useState<string>('');
  const [items, setItems] = useState<RpgCompendiumEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    setCategory(getCategoriesForSystem(system)[0].value);
    setQuery('');
  }, [system]);

  const runSearch = useCallback(
    async (cat: string, q: string) => {
      setLoading(true);
      try {
        const res = await onSearchCompendium(system, cat, q);
        setItems(res);
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    },
    [onSearchCompendium, system]
  );

  useEffect(() => {
    if (!opened) return;
    runSearch(category, query);
  }, [opened, category, runSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="right"
      size="md"
      title={`${labels.compendiumTitle || 'SRD Compendium'} — ${system}`}
    >
      <Stack gap="sm" className="gts-rpg-dice-inner">
        <Group gap={6} wrap="nowrap">
          <TextInput
            size="xs"
            placeholder={labels.compendiumSearchPlaceholder || 'Search spells, weapons, feats...'}
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') runSearch(category, query);
            }}
            leftSection={<IconSearch size={14} />}
            className="gts-flex-1"
          />
          <Button size="xs" onClick={() => runSearch(category, query)}>
            {labels.compendiumSearchBtn || 'Search'}
          </Button>
        </Group>

        <Group gap={6} wrap="wrap">
          {categories.map((cat) => (
            <Button
              key={cat.value}
              size="compact-xs"
              variant={category === cat.value ? 'filled' : 'default'}
              color={category === cat.value ? 'brandBlue' : 'gray'}
              onClick={() => setCategory(cat.value)}
            >
              {cat.label}
            </Button>
          ))}
        </Group>

        <ScrollArea className="gts-rpg-compendium-scroll" offsetScrollbars>
          {loading ? (
            <Stack align="center" justify="center" py="xl">
              <Loader size="sm" color="brandBlue" />
            </Stack>
          ) : items.length === 0 ? (
            <Stack align="center" justify="center" py="xl" gap="xs">
              <IconBook2 size={28} className="gts-text-muted" />
              <Text size="xs" c="dimmed">
                {labels.compendiumEmpty || 'No matching SRD entries found.'}
              </Text>
            </Stack>
          ) : (
            <Stack gap="xs">
              {items.map((item) => (
                <Paper key={item.id} p="xs" radius="sm" className="gts-rpg-vital-card">
                  <Stack gap={6}>
                    <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
                      <Stack gap={2} className="gts-flex-1">
                        <Text size="sm" fw={700}>
                          {item.name}
                        </Text>
                        {item.subtitle && (
                          <Text size="xs" c="dimmed">
                            {item.subtitle}
                          </Text>
                        )}
                      </Stack>

                      {item.add_target !== 'reference' && (
                        <Button
                          size="compact-xs"
                          variant="light"
                          color="brandBlue"
                          leftSection={<IconPlus size={12} />}
                          onClick={() => onAddEntryToSheet(item)}
                        >
                          {labels.compendiumAddBtn || 'Add'}
                        </Button>
                      )}
                    </Group>

                    {item.cost && (
                      <Badge size="xs" variant="outline" color="cyan" w="fit-content">
                        {item.cost}
                      </Badge>
                    )}

                    {item.description && (
                      <Text size="xs" c="dimmed" lineClamp={4}>
                        {item.description}
                      </Text>
                    )}
                  </Stack>
                </Paper>
              ))}
            </Stack>
          )}
        </ScrollArea>
      </Stack>
    </Drawer>
  );
}
