'use client';

import React, { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import {
  Badge,
  Box,
  Checkbox,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  TagsInput,
  Text,
} from '@mantine/core';
import { IconCards, IconDice2, IconSwords } from '@tabler/icons-react';
import { inferGameCategory, type GameCategory } from '../../lib/gameCategory';

export const CLUB_CATEGORIES: GameCategory[] = ['wargaming', 'tcg', 'rpg'];

const CATEGORY_ICONS: Record<GameCategory, React.ReactNode> = {
  wargaming: <IconSwords size={15} className="gts-shell-system-icon" data-system="wargaming" />,
  tcg: <IconCards size={15} className="gts-shell-system-icon" data-system="tcg" />,
  rpg: <IconDice2 size={15} className="gts-shell-system-icon" data-system="rpg" />,
};

export const GAME_SYSTEM_SUGGESTIONS: Record<GameCategory, string[]> = {
  wargaming: [
    'Warhammer 40k',
    'Age of Sigmar',
    'Horus Heresy (30k)',
    'Kill Team',
    'The Old World',
    'Necromunda',
    'Blood Bowl',
    'Bolt Action',
    'Star Wars: Legion',
    'Marvel Crisis Protocol',
  ],
  tcg: [
    'Magic: The Gathering',
    'Pokémon TCG',
    'Yu-Gi-Oh!',
    'One Piece Card Game',
    'Lorcana',
    'Flesh and Blood',
    'Star Wars: Unlimited',
  ],
  rpg: [
    'Dungeons & Dragons 5e',
    'Pathfinder 2e',
    'Call of Cthulhu',
    'Das Schwarze Auge',
    'Shadowrun',
    'Cyberpunk RED',
  ],
};

export interface ClubOfferingFieldsProps {
  categories: GameCategory[];
  onCategoriesChange: (next: GameCategory[]) => void;
  systems: string[];
  onSystemsChange: (next: string[]) => void;
  disabled?: boolean;
  /** Compact = no section labels (used in the onboarding form) */
  compact?: boolean;
}

/**
 * Shared "what do we offer" editor for stores & clubs:
 * play categories + a dedicated game list per selected category.
 */
export function ClubOfferingFields({
  categories,
  onCategoriesChange,
  systems,
  onSystemsChange,
  disabled,
  compact,
}: ClubOfferingFieldsProps) {
  const tOffer = useTranslations('ClubOffering');
  const tGames = useTranslations('Games');

  const categoryLabels: Record<GameCategory, string> = useMemo(
    () => ({
      wargaming: tGames('wargaming'),
      tcg: tGames('tcg'),
      rpg: tGames('rpg'),
    }),
    [tGames]
  );

  // Partition currently selected systems into their respective categories
  const systemsByCategory = useMemo(() => {
    const map: Record<GameCategory, string[]> = { wargaming: [], tcg: [], rpg: [] };
    for (const s of systems) {
      const presetCat = CLUB_CATEGORIES.find((c) => GAME_SYSTEM_SUGGESTIONS[c].includes(s));
      const cat = presetCat || inferGameCategory(s);
      map[cat].push(s);
    }
    return map;
  }, [systems]);

  const togglePresetGame = (cat: GameCategory, gameName: string, checked: boolean) => {
    const next = checked
      ? Array.from(new Set([...systems, gameName]))
      : systems.filter((s) => s !== gameName);
    onSystemsChange(next);
    if (checked && !categories.includes(cat)) {
      onCategoriesChange(CLUB_CATEGORIES.filter((c) => c === cat || categories.includes(c)));
    }
  };

  const handleCustomTagsChange = (cat: GameCategory, nextCustom: string[]) => {
    const presets = GAME_SYSTEM_SUGGESTIONS[cat];
    const selectedPresetsForCat = systemsByCategory[cat].filter((s) => presets.includes(s));
    const otherCatSystems = systems.filter((s) => !systemsByCategory[cat].includes(s));
    const merged = Array.from(new Set([...otherCatSystems, ...selectedPresetsForCat, ...nextCustom]));
    onSystemsChange(merged);
  };

  return (
    <Stack gap="md">
      <Stack gap={6}>
        {!compact && <Text className="gts-eyebrow">{tOffer('categoriesLabel')}</Text>}
        <Checkbox.Group
          label={compact ? tOffer('categoriesLabel') : undefined}
          value={categories}
          onChange={(v) => onCategoriesChange(CLUB_CATEGORIES.filter((c) => v.includes(c)))}
        >
          <Group gap="lg" mt={compact ? 6 : 0} wrap="wrap">
            {CLUB_CATEGORIES.map((cat) => (
              <Checkbox
                key={cat}
                value={cat}
                disabled={disabled}
                label={
                  <Group gap={6} wrap="nowrap">
                    {CATEGORY_ICONS[cat]}
                    <span>{categoryLabels[cat]}</span>
                  </Group>
                }
              />
            ))}
          </Group>
        </Checkbox.Group>
      </Stack>

      <Stack gap="xs">
        <Text className="gts-eyebrow">{tOffer('systemsPerCategoryLabel')}</Text>

        {categories.length === 0 ? (
          <Box className="gts-empty-state">
            <Text size="xs" className="gts-text-muted">
              {tOffer('selectCategoryHint')}
            </Text>
          </Box>
        ) : (
          <SimpleGrid
            cols={{ base: 1, md: Math.min(categories.length, 3) }}
            spacing="md"
          >
            {categories.map((cat) => {
              const presets = GAME_SYSTEM_SUGGESTIONS[cat];
              const selectedForCat = systemsByCategory[cat];
              const customForCat = selectedForCat.filter((s) => !presets.includes(s));

              return (
                <Paper key={cat} p="md" radius="md" className="gts-subcard-accent">
                  <Stack gap="sm">
                    <Group justify="space-between" align="center" wrap="nowrap">
                      <Group gap={6} wrap="nowrap">
                        {CATEGORY_ICONS[cat]}
                        <Text size="sm" fw={700} className="brand-logo gts-text-heading">
                          {categoryLabels[cat]}
                        </Text>
                      </Group>
                      <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                        {tOffer('selectedCount', { count: selectedForCat.length })}
                      </Badge>
                    </Group>

                    <Stack gap={6}>
                      {presets.map((gameName) => {
                        const checked = selectedForCat.includes(gameName);
                        return (
                          <Checkbox
                            key={gameName}
                            size="xs"
                            label={gameName}
                            checked={checked}
                            disabled={disabled}
                            onChange={(e) =>
                              togglePresetGame(cat, gameName, e.currentTarget.checked)
                            }
                          />
                        );
                      })}
                    </Stack>

                    <TagsInput
                      size="xs"
                      label={tOffer('customSystemLabel')}
                      placeholder={tOffer('customSystemPlaceholder')}
                      disabled={disabled}
                      value={customForCat}
                      onChange={(next) => handleCustomTagsChange(cat, next)}
                      maxTags={15}
                      clearable
                      className="gts-input"
                    />
                  </Stack>
                </Paper>
              );
            })}
          </SimpleGrid>
        )}
      </Stack>
    </Stack>
  );
}
