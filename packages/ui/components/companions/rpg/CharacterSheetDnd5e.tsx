'use client';

import React, { useState } from 'react';
import {
  Badge,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
} from '@mantine/core';
import { IconCompass, IconDice } from '@tabler/icons-react';

export interface CharacterSheetDnd5eLabels {
  title: string;
  subtitle: string;
  characterName: string;
  classAndLevel: string;
  acLabel: string;
  initiativeLabel: string;
  speedLabel: string;
  proficiencyBonusLabel: string;
  hpLabel: string;
  tempHpLabel: string;
  deathSavesLabel: string;
  spellSlotsHeading: string;
  skillsHeading: string;
  rollD20Btn: string;
  abilities: { key: string; label: string; score: number }[];
  skills: { name: string; ability: string; bonus: string; proficient: boolean }[];
}

export interface CharacterSheetDnd5eProps {
  labels: CharacterSheetDnd5eLabels;
}

export function CharacterSheetDnd5e({ labels }: CharacterSheetDnd5eProps) {
  const [hp, setHp] = useState(38);
  const maxHp = 44;
  const [tempHp, setTempHp] = useState(5);
  const [slotsUsed, setSlotsUsed] = useState<Record<string, number>>({
    L1: 1,
    L2: 1,
    L3: 0,
  });
  const [lastRoll, setLastRoll] = useState<string | null>(null);

  const rollCheck = (name: string, mod: number) => {
    const d20 = Math.floor(Math.random() * 20) + 1;
    const total = d20 + mod;
    setLastRoll(`${name}: d20(${d20}) ${mod >= 0 ? `+ ${mod}` : `- ${Math.abs(mod)}`} = ${total}`);
  };

  return (
    <Paper p={{ base: 'md', md: 'lg' }} radius="md" className="gts-companion-shell">
      <Stack gap="md">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Group gap="xs">
            <IconCompass size={18} className="gts-section-icon" />
            <Stack gap={2}>
              <Text className="gts-section-heading">{labels.title}</Text>
              <Text size="xs" className="gts-text-secondary">
                {labels.characterName} • {labels.classAndLevel}
              </Text>
            </Stack>
          </Group>

          <Group gap="xs" wrap="wrap">
            {lastRoll && (
              <Badge color="cyan" variant="light">
                {lastRoll}
              </Badge>
            )}
            <Button
              size="xs"
              variant="light"
              leftSection={<IconDice size={14} />}
              onClick={() => rollCheck('d20', 0)}
            >
              {labels.rollD20Btn}
            </Button>
          </Group>
        </Group>

        {/* Combat Vitals Row */}
        <SimpleGrid cols={{ base: 2, sm: 5 }} spacing="sm">
          <Paper p="sm" radius="md" className="gts-subcard">
            <Text size="11px" className="gts-text-muted">
              {labels.acLabel}
            </Text>
            <Text fw={800} size="lg" className="gts-text-heading">
              18
            </Text>
          </Paper>
          <Paper p="sm" radius="md" className="gts-subcard">
            <Text size="11px" className="gts-text-muted">
              {labels.initiativeLabel}
            </Text>
            <Text fw={800} size="lg" className="gts-text-heading">
              +3
            </Text>
          </Paper>
          <Paper p="sm" radius="md" className="gts-subcard">
            <Text size="11px" className="gts-text-muted">
              {labels.speedLabel}
            </Text>
            <Text fw={800} size="lg" className="gts-text-heading">
              30 ft
            </Text>
          </Paper>
          <Paper p="sm" radius="md" className="gts-subcard">
            <Text size="11px" className="gts-text-muted">
              {labels.proficiencyBonusLabel}
            </Text>
            <Text fw={800} size="lg" className="gts-text-heading">
              +3
            </Text>
          </Paper>
          <Paper p="sm" radius="md" className="gts-subcard">
            <Group justify="space-between">
              <Text size="11px" className="gts-text-muted">
                {labels.hpLabel}: {hp}/{maxHp} (+{tempHp})
              </Text>
            </Group>
            <Group gap={4} mt={4}>
              <Button
                size="compact-xs"
                variant="default"
                onClick={() => setHp((v) => Math.max(0, v - 1))}
              >
                -1
              </Button>
              <Button
                size="compact-xs"
                variant="default"
                onClick={() => setHp((v) => Math.min(maxHp, v + 1))}
              >
                +1
              </Button>
              <Button
                size="compact-xs"
                variant="subtle"
                onClick={() => setTempHp((t) => t + 5)}
              >
                +5 {labels.tempHpLabel}
              </Button>
            </Group>
          </Paper>
        </SimpleGrid>

        {/* 6 Ability Scores */}
        <SimpleGrid cols={{ base: 2, sm: 3, md: 6 }} spacing="sm">
          {labels.abilities.map((ab) => {
            const mod = Math.floor((ab.score - 10) / 2);
            const modStr = mod >= 0 ? `+${mod}` : `${mod}`;
            return (
              <div
                key={ab.key}
                role="button"
                tabIndex={0}
                className="gts-sheet-ability-box gts-clickable"
                onClick={() => rollCheck(ab.label, mod)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    rollCheck(ab.label, mod);
                  }
                }}
              >
                <Text size="11px" fw={700} className="gts-text-muted">
                  {ab.label}
                </Text>
                <div className="gts-sheet-ability-mod">{modStr}</div>
                <Text size="xs" className="gts-text-secondary">
                  {ab.score}
                </Text>
              </div>
            );
          })}
        </SimpleGrid>

        {/* Skills & Spell Slots */}
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          <Paper p="md" radius="md" className="gts-subcard">
            <Text size="xs" fw={700} className="gts-text-secondary" mb="xs">
              {labels.skillsHeading}
            </Text>
            <Stack gap={6}>
              {labels.skills.map((sk) => (
                <Group key={sk.name} justify="space-between" wrap="nowrap">
                  <Group gap={6} wrap="nowrap">
                    <Badge
                      size="xs"
                      variant={sk.proficient ? 'filled' : 'outline'}
                      color={sk.proficient ? 'cyan' : 'gray'}
                    >
                      {sk.ability}
                    </Badge>
                    <Text size="xs" fw={600} className="gts-text-heading">
                      {sk.name}
                    </Text>
                  </Group>
                  <Button
                    size="compact-xs"
                    variant="default"
                    onClick={() =>
                      rollCheck(sk.name, parseInt(sk.bonus.replace('+', ''), 10) || 0)
                    }
                  >
                    {sk.bonus}
                  </Button>
                </Group>
              ))}
            </Stack>
          </Paper>

          <Paper p="md" radius="md" className="gts-subcard">
            <Text size="xs" fw={700} className="gts-text-secondary" mb="xs">
              {labels.spellSlotsHeading}
            </Text>
            <Stack gap="sm">
              {[
                { key: 'L1', label: 'Level 1', max: 4 },
                { key: 'L2', label: 'Level 2', max: 3 },
                { key: 'L3', label: 'Level 3', max: 2 },
              ].map((tier) => {
                const used = slotsUsed[tier.key] || 0;
                return (
                  <Group key={tier.key} justify="space-between">
                    <Text size="xs" fw={600} className="gts-text-heading">
                      {tier.label} ({tier.max - used}/{tier.max})
                    </Text>
                    <Group gap={4}>
                      {Array.from({ length: tier.max }).map((_, i) => {
                        const isReady = i >= used;
                        return (
                          <div
                            key={i}
                            role="button"
                            tabIndex={0}
                            className="gts-sheet-action-pip"
                            data-active={isReady ? 'true' : undefined}
                            onClick={() =>
                              setSlotsUsed((prev) => ({
                                ...prev,
                                [tier.key]: used === i + 1 ? i : i + 1,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSlotsUsed((prev) => ({
                                  ...prev,
                                  [tier.key]: used === i + 1 ? i : i + 1,
                                }));
                              }
                            }}
                          >
                            ✦
                          </div>
                        );
                      })}
                    </Group>
                  </Group>
                );
              })}
            </Stack>
          </Paper>
        </SimpleGrid>
      </Stack>
    </Paper>
  );
}
