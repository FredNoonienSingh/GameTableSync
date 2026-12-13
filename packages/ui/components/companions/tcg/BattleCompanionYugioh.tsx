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
import {
  IconCards,
  IconCoin,
  IconDice,
  IconRefresh,
} from '@tabler/icons-react';

export interface BattleCompanionYugiohLabels {
  title: string;
  subtitle: string;
  turnLabel: string;
  nextTurnBtn: string;
  resetBtn: string;
  duelist1Label: string;
  duelist2Label: string;
  lpLabel: string;
  halveBtn: string;
  countersLabel: string;
  coinFlipBtn: string;
  coinHeads: string;
  coinTails: string;
  diceRollBtn: string;
  phases: string[];
}

export interface BattleCompanionYugiohProps {
  duelist1Name?: string;
  duelist2Name?: string;
  labels: BattleCompanionYugiohLabels;
}

export function BattleCompanionYugioh({
  duelist1Name,
  duelist2Name,
  labels,
}: BattleCompanionYugiohProps) {
  const [turn, setTurn] = useState(1);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [p1Lp, setP1Lp] = useState(8000);
  const [p2Lp, setP2Lp] = useState(8000);
  const [p1Counters, setP1Counters] = useState(0);
  const [p2Counters, setP2Counters] = useState(0);
  const [rngResult, setRngResult] = useState<string | null>(null);

  const flipCoin = () => {
    setRngResult(Math.random() < 0.5 ? labels.coinHeads : labels.coinTails);
  };

  const rollD6 = () => {
    setRngResult(`D6: ${Math.floor(Math.random() * 6) + 1}`);
  };

  const resetDuel = () => {
    setTurn(1);
    setPhaseIdx(0);
    setP1Lp(8000);
    setP2Lp(8000);
    setP1Counters(0);
    setP2Counters(0);
    setRngResult(null);
  };

  return (
    <Paper p={{ base: 'md', md: 'lg' }} radius="md" className="gts-companion-shell">
      <Stack gap="md">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Group gap="xs">
            <IconCards size={18} className="gts-section-icon" />
            <Stack gap={2}>
              <Text className="gts-section-heading">{labels.title}</Text>
              <Text size="xs" className="gts-text-secondary">
                {labels.subtitle}
              </Text>
            </Stack>
          </Group>

          <Group gap="xs" wrap="wrap">
            <Badge variant="outline" className="gts-tier-badge">
              {labels.turnLabel} {turn}
            </Badge>
            {rngResult && (
              <Badge color="cyan" variant="light">
                {rngResult}
              </Badge>
            )}
            <Button
              size="xs"
              variant="default"
              leftSection={<IconCoin size={13} />}
              onClick={flipCoin}
            >
              {labels.coinFlipBtn}
            </Button>
            <Button
              size="xs"
              variant="default"
              leftSection={<IconDice size={13} />}
              onClick={rollD6}
            >
              {labels.diceRollBtn}
            </Button>
            <Button
              size="xs"
              variant="light"
              onClick={() => {
                setTurn((t) => t + 1);
                setPhaseIdx(0);
              }}
            >
              {labels.nextTurnBtn}
            </Button>
            <Button
              size="xs"
              variant="subtle"
              leftSection={<IconRefresh size={13} />}
              onClick={resetDuel}
            >
              {labels.resetBtn}
            </Button>
          </Group>
        </Group>

        {/* Yu-Gi-Oh! Turn Phases: DP -> SP -> MP1 -> BP -> MP2 -> EP */}
        <div className="gts-companion-phase-bar">
          {labels.phases.map((ph, idx) => (
            <Button
              key={ph}
              size="compact-xs"
              variant={idx === phaseIdx ? 'filled' : 'default'}
              onClick={() => setPhaseIdx(idx)}
            >
              {ph}
            </Button>
          ))}
        </div>

        {/* 8000 LP Calculators */}
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          {[
            {
              key: 'd1',
              name: duelist1Name || labels.duelist1Label,
              lp: p1Lp,
              setLp: setP1Lp,
              counters: p1Counters,
              setCounters: setP1Counters,
            },
            {
              key: 'd2',
              name: duelist2Name || labels.duelist2Label,
              lp: p2Lp,
              setLp: setP2Lp,
              counters: p2Counters,
              setCounters: setP2Counters,
            },
          ].map((d) => (
            <Paper key={d.key} p="md" radius="md" className="gts-subcard">
              <Stack gap="sm">
                <Group justify="space-between" align="baseline">
                  <Text fw={700} size="sm" className="gts-text-heading">
                    {d.name}
                  </Text>
                  <Text size="xs" className="gts-text-muted">
                    {labels.lpLabel}
                  </Text>
                </Group>

                <div
                  className="gts-companion-lp-display"
                  data-danger={d.lp <= 2000 ? 'true' : undefined}
                >
                  {d.lp}
                </div>

                <Group gap={6} wrap="wrap">
                  {[-1000, -500, -100, 100, 500, 1000].map((delta) => (
                    <Button
                      key={delta}
                      size="compact-xs"
                      variant="default"
                      onClick={() => d.setLp((v) => Math.max(0, v + delta))}
                    >
                      {delta > 0 ? `+${delta}` : delta}
                    </Button>
                  ))}
                  <Button
                    size="compact-xs"
                    variant="light"
                    color="yellow"
                    onClick={() => d.setLp((v) => Math.ceil(v / 2))}
                  >
                    {labels.halveBtn}
                  </Button>
                </Group>

                <Group justify="space-between" align="center" pt={4}>
                  <Text size="xs" className="gts-text-secondary">
                    {labels.countersLabel}: <strong>{d.counters}</strong>
                  </Text>
                  <Group gap={4}>
                    <Button
                      size="compact-xs"
                      variant="default"
                      onClick={() => d.setCounters((c) => Math.max(0, c - 1))}
                    >
                      -1
                    </Button>
                    <Button
                      size="compact-xs"
                      variant="default"
                      onClick={() => d.setCounters((c) => c + 1)}
                    >
                      +1
                    </Button>
                  </Group>
                </Group>
              </Stack>
            </Paper>
          ))}
        </SimpleGrid>
      </Stack>
    </Paper>
  );
}
