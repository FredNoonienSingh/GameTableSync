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
import { IconFlame } from '@tabler/icons-react';

export interface BattleCompanionPokemonLabels {
  title: string;
  subtitle: string;
  trainer1Label: string;
  trainer2Label: string;
  prizeCardsHeading: string;
  prizeCardLabel: string;
  activeSlotLabel: string;
  benchSlotLabel: string;
  damageLabel: string;
  koResetBtn: string;
  conditionPoisoned: string;
  conditionBurned: string;
  conditionAsleep: string;
  conditionParalyzed: string;
  vstarPowerAvailable: string;
  vstarPowerUsed: string;
}

export interface BattleCompanionPokemonProps {
  trainer1Name?: string;
  trainer2Name?: string;
  labels: BattleCompanionPokemonLabels;
}

interface TrainerBoardState {
  prizesTaken: boolean[];
  activeDamage: number;
  benchDamage: number[];
  conditions: string[];
  vstarUsed: boolean;
}

const INITIAL_TRAINER_STATE: TrainerBoardState = {
  prizesTaken: [false, false, false, false, false, false],
  activeDamage: 0,
  benchDamage: [0, 0, 0, 0, 0],
  conditions: [],
  vstarUsed: false,
};

export function BattleCompanionPokemon({
  trainer1Name,
  trainer2Name,
  labels,
}: BattleCompanionPokemonProps) {
  const [t1, setT1] = useState<TrainerBoardState>(INITIAL_TRAINER_STATE);
  const [t2, setT2] = useState<TrainerBoardState>({
    ...INITIAL_TRAINER_STATE,
    prizesTaken: [true, false, false, false, false, false],
    activeDamage: 60,
  });

  const togglePrize = (
    setter: React.Dispatch<React.SetStateAction<TrainerBoardState>>,
    idx: number
  ) => {
    setter((prev) => ({
      ...prev,
      prizesTaken: prev.prizesTaken.map((val, i) => (i === idx ? !val : val)),
    }));
  };

  const toggleCondition = (
    setter: React.Dispatch<React.SetStateAction<TrainerBoardState>>,
    cond: string
  ) => {
    setter((prev) => ({
      ...prev,
      conditions: prev.conditions.includes(cond)
        ? prev.conditions.filter((c) => c !== cond)
        : [...prev.conditions, cond],
    }));
  };

  return (
    <Paper p={{ base: 'md', md: 'lg' }} radius="md" className="gts-companion-shell">
      <Stack gap="md">
        <Group gap="xs">
          <IconFlame size={18} className="gts-section-icon" />
          <Stack gap={2}>
            <Text className="gts-section-heading">{labels.title}</Text>
            <Text size="xs" className="gts-text-secondary">
              {labels.subtitle}
            </Text>
          </Stack>
        </Group>

        <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="md">
          {[
            { key: 't1', name: trainer1Name || labels.trainer1Label, state: t1, setState: setT1 },
            { key: 't2', name: trainer2Name || labels.trainer2Label, state: t2, setState: setT2 },
          ].map((tr) => {
            const remainingPrizes = tr.state.prizesTaken.filter((x) => !x).length;
            return (
              <Paper key={tr.key} p="md" radius="md" className="gts-subcard">
                <Stack gap="sm">
                  <Group justify="space-between" wrap="wrap" gap="xs">
                    <Text fw={700} size="sm" className="gts-text-heading">
                      {tr.name}
                    </Text>
                    <Button
                      size="compact-xs"
                      variant={tr.state.vstarUsed ? 'default' : 'light'}
                      color={tr.state.vstarUsed ? 'gray' : 'yellow'}
                      onClick={() =>
                        tr.setState((p) => ({ ...p, vstarUsed: !p.vstarUsed }))
                      }
                    >
                      {tr.state.vstarUsed
                        ? labels.vstarPowerUsed
                        : labels.vstarPowerAvailable}
                    </Button>
                  </Group>

                  {/* 6 Prize Cards Grid */}
                  <Stack gap={4}>
                    <Text size="xs" className="gts-text-muted">
                      {labels.prizeCardsHeading}: <strong>{remainingPrizes} / 6</strong>
                    </Text>
                    <div className="gts-companion-prize-grid">
                      {tr.state.prizesTaken.map((taken, idx) => (
                        <div
                          key={idx}
                          role="button"
                          tabIndex={0}
                          className="gts-companion-prize-card"
                          data-taken={taken ? 'true' : undefined}
                          onClick={() => togglePrize(tr.setState, idx)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              togglePrize(tr.setState, idx);
                            }
                          }}
                        >
                          <Text size="xs" fw={700}>
                            {labels.prizeCardLabel} #{idx + 1}
                          </Text>
                        </div>
                      ))}
                    </div>
                  </Stack>

                  {/* Active Pokémon Slot */}
                  <Paper p="sm" radius="md" className="gts-panel-card">
                    <Group justify="space-between" wrap="wrap" gap="xs" mb={6}>
                      <Text size="xs" fw={700} className="gts-text-heading">
                        {labels.activeSlotLabel}
                      </Text>
                      <Badge size="sm" color="red" variant="light">
                        {labels.damageLabel}: {tr.state.activeDamage}
                      </Badge>
                    </Group>

                    <Group gap={6} wrap="wrap" mb={8}>
                      {[-10, 10, 30, 50].map((d) => (
                        <Button
                          key={d}
                          size="compact-xs"
                          variant="default"
                          onClick={() =>
                            tr.setState((p) => ({
                              ...p,
                              activeDamage: Math.max(0, p.activeDamage + d),
                            }))
                          }
                        >
                          {d > 0 ? `+${d}` : d}
                        </Button>
                      ))}
                      <Button
                        size="compact-xs"
                        variant="subtle"
                        color="red"
                        onClick={() =>
                          tr.setState((p) => ({ ...p, activeDamage: 0, conditions: [] }))
                        }
                      >
                        {labels.koResetBtn}
                      </Button>
                    </Group>

                    <Group gap={6} wrap="wrap">
                      {[
                        { key: 'poisoned', label: labels.conditionPoisoned },
                        { key: 'burned', label: labels.conditionBurned },
                        { key: 'asleep', label: labels.conditionAsleep },
                        { key: 'paralyzed', label: labels.conditionParalyzed },
                      ].map((c) => (
                        <Badge
                          key={c.key}
                          size="xs"
                          variant={tr.state.conditions.includes(c.key) ? 'filled' : 'outline'}
                          color="orange"
                          className="gts-clickable"
                          onClick={() => toggleCondition(tr.setState, c.key)}
                        >
                          {c.label}
                        </Badge>
                      ))}
                    </Group>
                  </Paper>

                  {/* 5 Bench Slots */}
                  <SimpleGrid cols={{ base: 2, sm: 5 }} spacing="xs">
                    {tr.state.benchDamage.map((dmg, bIdx) => (
                      <Paper key={bIdx} p="xs" radius="md" className="gts-panel-card">
                        <Text size="10px" className="gts-text-muted">
                          {labels.benchSlotLabel} {bIdx + 1}
                        </Text>
                        <Text size="sm" fw={700} className="gts-text-heading" my={2}>
                          {dmg}
                        </Text>
                        <Group gap={2}>
                          <Button
                            size="compact-xs"
                            variant="default"
                            onClick={() =>
                              tr.setState((p) => ({
                                ...p,
                                benchDamage: p.benchDamage.map((v, i) =>
                                  i === bIdx ? Math.max(0, v - 10) : v
                                ),
                              }))
                            }
                          >
                            -10
                          </Button>
                          <Button
                            size="compact-xs"
                            variant="default"
                            onClick={() =>
                              tr.setState((p) => ({
                                ...p,
                                benchDamage: p.benchDamage.map((v, i) =>
                                  i === bIdx ? v + 10 : v
                                ),
                              }))
                            }
                          >
                            +10
                          </Button>
                        </Group>
                      </Paper>
                    ))}
                  </SimpleGrid>
                </Stack>
              </Paper>
            );
          })}
        </SimpleGrid>
      </Stack>
    </Paper>
  );
}
