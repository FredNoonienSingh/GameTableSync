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
  Title,
  Tooltip,
} from '@mantine/core';
import {
  IconBook2,
  IconDice5,
  IconHeart,
  IconPlus,
  IconShield,
  IconTrash,
  IconUser,
} from '@tabler/icons-react';
import { SUPPORTED_RPG_SYSTEMS } from './diceEngine';
import type { RpgAccountHubViewProps, RpgSystemId } from './types';

export function RpgAccountHubView({
  characters,
  initialSystem = 'D&D 5e',
  builderBasePath,
  onDeleteCharacter,
  docsHref,
  docsLabel,
  labels,
}: RpgAccountHubViewProps) {
  const [activeSystem, setActiveSystem] = useState<RpgSystemId>(
    SUPPORTED_RPG_SYSTEMS.includes(initialSystem) ? initialSystem : 'D&D 5e'
  );

  const systemCharacters = characters.filter((c) => c.system === activeSystem);
  const newCharHref = `${builderBasePath}?system=${encodeURIComponent(activeSystem)}`;

  return (
    <Stack gap="lg">
      <Paper p="lg" radius="md" className="gts-panel-card">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
          <Stack gap="xs">
            <Badge variant="outline" size="xs" className="gts-tier-badge">
              {labels.eyebrow}
            </Badge>
            <Title order={2}>{labels.title}</Title>
            <Text size="sm" c="dimmed">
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

      <Tabs
        value={activeSystem}
        onChange={(val) => val && setActiveSystem(val as RpgSystemId)}
        variant="pills"
        radius="md"
        className="gts-scroll-tabs"
      >
        <Paper p="sm" radius="md" className="gts-panel-card" mb="md">
          <Tabs.List>
            {SUPPORTED_RPG_SYSTEMS.map((sys) => {
              const count = characters.filter((c) => c.system === sys).length;
              return (
                <Tabs.Tab key={sys} value={sys} leftSection={<IconDice5 size={15} />}>
                  <Group gap={6} wrap="nowrap">
                    <Text size="xs" fw={700}>
                      {sys}
                    </Text>
                    {count > 0 && (
                      <Badge size="xs" variant="light" color="brandBlue">
                        {count}
                      </Badge>
                    )}
                  </Group>
                </Tabs.Tab>
              );
            })}
          </Tabs.List>
        </Paper>

        {SUPPORTED_RPG_SYSTEMS.map((sys) => {
          const charsForSys = characters.filter((c) => c.system === sys);
          const createHref = `${builderBasePath}?system=${encodeURIComponent(sys)}`;

          return (
            <Tabs.Panel key={sys} value={sys}>
              <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                {/* + New Character Tile */}
                <Paper
                  component="a"
                  href={createHref}
                  p="lg"
                  radius="md"
                  className="gts-panel-card gts-deck-tile gts-deck-tile-new"
                >
                  <Stack align="center" justify="center" gap="sm" className="gts-deck-tile-inner">
                    <Box className="gts-deck-tile-plus">
                      <IconPlus size={26} />
                    </Box>
                    <Text fw={800} size="sm" ta="center">
                      {labels.newCharacterTileTitle}
                    </Text>
                    <Text size="xs" c="dimmed" ta="center">
                      {labels.newCharacterTileSubtitle}
                    </Text>
                  </Stack>
                </Paper>

                {/* Saved Character Tiles */}
                {charsForSys.map((ch) => {
                  const openHref = `${builderBasePath}?system=${encodeURIComponent(sys)}&characterId=${encodeURIComponent(ch.id)}`;
                  const hpCur = ch.sheet?.hpCurrent ?? 0;
                  const hpMax = ch.sheet?.hpMax ?? 0;
                  const defVal = ch.sheet?.defenseValue ?? 0;
                  const defLbl = ch.sheet?.defenseLabel || 'AC';

                  return (
                    <Paper
                      key={ch.id}
                      p="md"
                      radius="md"
                      className="gts-panel-card gts-deck-tile"
                    >
                      {onDeleteCharacter && (
                        <Tooltip label={labels.deleteCharacterBtn}>
                          <ActionIcon
                            size="sm"
                            variant="subtle"
                            color="red"
                            className="gts-deck-tile-delete"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              onDeleteCharacter(ch.id);
                            }}
                            aria-label={labels.deleteCharacterBtn}
                          >
                            <IconTrash size={14} />
                          </ActionIcon>
                        </Tooltip>
                      )}

                      <Box component="a" href={openHref} className="gts-deck-tile-link">
                        <Stack gap="sm" justify="space-between" className="gts-deck-tile-inner">
                          <Stack gap={6}>
                            <Group gap="xs" wrap="nowrap">
                              <IconUser size={18} className="gts-text-accent" />
                              <Text fw={800} size="md" lineClamp={1}>
                                {ch.name}
                              </Text>
                            </Group>

                            <Group gap={6} wrap="wrap">
                              {ch.subtitle && (
                                <Badge size="xs" variant="light" color="brandBlue">
                                  {ch.subtitle}
                                </Badge>
                              )}
                              <Badge size="xs" variant="outline" color="cyan" ff="monospace">
                                {sys === 'DSA 5' ? `${ch.level} AP` : `${labels.levelPrefix} ${ch.level}`}
                              </Badge>
                            </Group>
                          </Stack>

                          <Group gap="xs" wrap="wrap">
                            <Badge
                              size="sm"
                              variant="light"
                              color="teal"
                              leftSection={<IconHeart size={12} />}
                              ff="monospace"
                            >
                              {labels.hpLabel}: {hpCur}/{hpMax}
                            </Badge>
                            <Badge
                              size="sm"
                              variant="light"
                              color="gray"
                              leftSection={<IconShield size={12} />}
                              ff="monospace"
                            >
                              {defLbl} {defVal}
                            </Badge>
                          </Group>
                        </Stack>
                      </Box>
                    </Paper>
                  );
                })}
              </SimpleGrid>

              {systemCharacters.length === 0 && (
                <Text size="xs" c="dimmed" mt="md">
                  {labels.emptyHint}
                </Text>
              )}
            </Tabs.Panel>
          );
        })}
      </Tabs>
    </Stack>
  );
}
