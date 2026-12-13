'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionIcon,
  Avatar,
  Badge,
  Box,
  Button,
  Group,
  Paper,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
} from '@mantine/core';
import {
  IconCheck,
  IconDice5,
  IconFlame,
  IconMinus,
  IconPlayerTrackNext,
  IconPlus,
  IconRefresh,
  IconSkull,
} from '@tabler/icons-react';
import type { NecromundaFighter, NecromundaStudioLabels } from './types';

type LiveCondition = 'Standing' | 'Pinned' | 'Seriously Injured' | 'Out of Action' | 'Broken';

interface FighterLiveState {
  ready: boolean;
  condition: LiveCondition;
  woundsLeft: number;
  fleshWounds: number;
}

export interface NecromundaLiveBattlePaneProps {
  fighters: NecromundaFighter[];
  onRollD66Injury: (fighter: NecromundaFighter) => void;
  onBottleResult?: (msg: string, bottled: boolean) => void;
  labels: NecromundaStudioLabels;
}

export function NecromundaLiveBattlePane({
  fighters,
  onRollD66Injury,
  onBottleResult,
  labels,
}: NecromundaLiveBattlePaneProps) {
  const activeFighters = useMemo(
    () => fighters.filter((f) => f.status === 'Active'),
    [fighters]
  );

  const [round, setRound] = useState<number>(1);
  const [liveMap, setLiveMap] = useState<Record<string, FighterLiveState>>({});
  const [bottleBanner, setBottleBanner] = useState<string | null>(null);

  const getFighterState = (f: NecromundaFighter): FighterLiveState => {
    const existing = liveMap[f.id];
    if (existing) return existing;
    const maxW = Math.max(1, Number.parseInt(f.stats.W, 10) || 1);
    return { ready: true, condition: 'Standing', woundsLeft: maxW, fleshWounds: 0 };
  };

  const patchState = (f: NecromundaFighter, patch: Partial<FighterLiveState>) => {
    const current = getFighterState(f);
    setLiveMap((prev) => ({ ...prev, [f.id]: { ...current, ...patch } }));
  };

  const ooaOrSiCount = activeFighters.filter((f) => {
    const st = getFighterState(f);
    return st.condition === 'Seriously Injured' || st.condition === 'Out of Action';
  }).length;

  const handleNextRound = () => {
    setRound((r) => r + 1);
    setLiveMap((prev) => {
      const next: Record<string, FighterLiveState> = {};
      for (const f of activeFighters) {
        const cur = prev[f.id] || getFighterState(f);
        next[f.id] = {
          ...cur,
          ready: cur.condition !== 'Out of Action',
        };
      }
      return next;
    });
  };

  const handleBottleTest = () => {
    const roll = Math.floor(Math.random() * 6) + 1;
    const total = roll + ooaOrSiCount;
    const startingCrew = Math.max(1, activeFighters.length);
    const bottled = total > startingCrew;
    const outcomeText = bottled
      ? labels.liveBottledOut || 'BOTTLED OUT!'
      : labels.liveHoldingFirm || 'HOLDING FIRM';
    const msg = `${labels.liveBottleTestBtn || 'Bottle Test'}: D6(${roll}) + ${
      labels.liveSiOoaLabel || 'SI/OOA'
    }(${ooaOrSiCount}) = ${total} / ${labels.liveCrewLabel || 'Crew'} ${startingCrew} → ${outcomeText}`;
    setBottleBanner(msg);
    onBottleResult?.(msg, bottled);
  };

  const handleReset = () => {
    setRound(1);
    setLiveMap({});
    setBottleBanner(null);
  };

  return (
    <Stack gap="md">
      {/* Live Match Header: Round + Bottle Test + Reset */}
      <Paper p="sm" radius="md" className="gts-rpg-vital-card">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Group gap="sm" wrap="wrap">
            <Badge size="lg" variant="filled" color="brandBlue" ff="monospace">
              {labels.liveRoundLabel || 'Round'} {round}
            </Badge>
            <Badge size="sm" variant="light" color="teal" ff="monospace">
              {labels.liveCrewLabel || 'Crew'}: {activeFighters.length}
            </Badge>
            <Badge
              size="sm"
              variant="light"
              color={ooaOrSiCount > 0 ? 'red' : 'gray'}
              ff="monospace"
            >
              {labels.liveSiOoaLabel || 'SI / OOA'}: {ooaOrSiCount}
            </Badge>
          </Group>

          <Group gap="xs" wrap="wrap">
            <Button
              size="xs"
              variant="light"
              color="orange"
              leftSection={<IconDice5 size={14} />}
              onClick={handleBottleTest}
            >
              {labels.liveBottleTestBtn || 'Roll Bottle Test'}
            </Button>
            <Button
              size="xs"
              color="brandBlue"
              leftSection={<IconPlayerTrackNext size={14} />}
              onClick={handleNextRound}
            >
              {labels.liveNextRoundBtn || 'Next Round'}
            </Button>
            <ActionIcon
              size="md"
              variant="default"
              onClick={handleReset}
              aria-label={labels.liveResetBtn || 'Reset'}
            >
              <IconRefresh size={14} />
            </ActionIcon>
          </Group>
        </Group>

        {bottleBanner && (
          <Badge size="sm" variant="light" color="orange" mt="xs">
            {bottleBanner}
          </Badge>
        )}
      </Paper>

      {/* Active Crew Live Battle Cards */}
      <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }} spacing="sm">
        {activeFighters.map((f) => {
          const st = getFighterState(f);
          const maxW = Math.max(1, Number.parseInt(f.stats.W, 10) || 1);
          const isDown = st.condition === 'Out of Action' || st.condition === 'Seriously Injured';

          return (
            <Paper
              key={f.id}
              p="sm"
              radius="md"
              className={`gts-rpg-vital-card ${st.ready && !isDown ? 'gts-rpg-turn-active' : ''}`}
            >
              <Stack gap="xs">
                {/* Portrait + Name + Ready Toggle */}
                <Group justify="space-between" align="center" wrap="nowrap" gap="xs">
                  <Group gap="xs" wrap="nowrap" className="gts-flex-1">
                    <Avatar
                      src={f.imageUrl || undefined}
                      size={44}
                      radius="sm"
                      color="orange"
                    >
                      {f.name.slice(0, 2).toUpperCase()}
                    </Avatar>
                    <Box className="gts-flex-1">
                      <Text size="sm" fw={800} lineClamp={1}>
                        {f.name}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {f.role} • M {f.stats.M} • WS {f.stats.WS} • BS {f.stats.BS} • T {f.stats.T}
                      </Text>
                    </Box>
                  </Group>

                  <Button
                    size="compact-xs"
                    variant={st.ready ? 'filled' : 'default'}
                    color={st.ready ? 'teal' : 'gray'}
                    leftSection={st.ready ? <IconFlame size={12} /> : <IconCheck size={12} />}
                    disabled={st.condition === 'Out of Action'}
                    onClick={() => patchState(f, { ready: !st.ready })}
                  >
                    {st.ready
                      ? labels.liveReadyLabel || 'Ready'
                      : labels.liveActivatedLabel || 'Activated'}
                  </Button>
                </Group>

                {/* Live Wounds & Flesh Wounds */}
                <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                  <Group gap={4} wrap="nowrap">
                    <Text size="xs" fw={700}>
                      {labels.liveWoundsLabel || 'Wounds'}:
                    </Text>
                    <ActionIcon
                      size="xs"
                      variant="default"
                      onClick={() =>
                        patchState(f, { woundsLeft: Math.max(0, st.woundsLeft - 1) })
                      }
                    >
                      <IconMinus size={11} />
                    </ActionIcon>
                    <Badge
                      size="sm"
                      variant="filled"
                      color={st.woundsLeft === 0 ? 'red' : 'teal'}
                      ff="monospace"
                    >
                      {st.woundsLeft} / {maxW}
                    </Badge>
                    <ActionIcon
                      size="xs"
                      variant="light"
                      color="teal"
                      onClick={() =>
                        patchState(f, { woundsLeft: Math.min(maxW + 2, st.woundsLeft + 1) })
                      }
                    >
                      <IconPlus size={11} />
                    </ActionIcon>
                  </Group>

                  <Group gap={4} wrap="nowrap">
                    <Text size="xs" fw={700}>
                      {labels.liveFleshWoundsLabel || 'FW'}:
                    </Text>
                    <Badge size="xs" variant="light" color={st.fleshWounds > 0 ? 'orange' : 'gray'}>
                      -{st.fleshWounds} T
                    </Badge>
                    <ActionIcon
                      size="xs"
                      variant="light"
                      color="orange"
                      onClick={() => patchState(f, { fleshWounds: st.fleshWounds + 1 })}
                    >
                      <IconPlus size={11} />
                    </ActionIcon>
                  </Group>
                </Group>

                {/* Live Standing / Pinned / SI / OOA Condition */}
                <SegmentedControl
                  size="xs"
                  fullWidth
                  value={st.condition}
                  onChange={(val) =>
                    patchState(f, {
                      condition: val as LiveCondition,
                      ready: val === 'Out of Action' ? false : st.ready,
                    })
                  }
                  data={[
                    { value: 'Standing', label: labels.liveCondStanding || 'Stand' },
                    { value: 'Pinned', label: labels.liveCondPinned || 'Pin' },
                    { value: 'Seriously Injured', label: labels.liveCondSi || 'SI' },
                    { value: 'Out of Action', label: labels.liveCondOoa || 'OOA' },
                  ]}
                />

                {/* Weapons + Quick OOA D66 Trigger */}
                <Group justify="space-between" align="center" wrap="wrap" gap={4}>
                  <Group gap={4} wrap="wrap" className="gts-flex-1">
                    {f.weapons.map((w, idx) => (
                      <Badge key={`${w}-${idx}`} size="xs" variant="outline" color="gray">
                        {w}
                      </Badge>
                    ))}
                  </Group>

                  {st.condition === 'Out of Action' && (
                    <Button
                      size="compact-xs"
                      variant="light"
                      color="red"
                      leftSection={<IconSkull size={12} />}
                      onClick={() => onRollD66Injury(f)}
                    >
                      D66
                    </Button>
                  )}
                </Group>
              </Stack>
            </Paper>
          );
        })}
      </SimpleGrid>
    </Stack>
  );
}
