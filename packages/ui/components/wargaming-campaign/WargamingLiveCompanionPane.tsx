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
  SimpleGrid,
  Stack,
  Text,
} from '@mantine/core';
import {
  IconAward,
  IconCheck,
  IconFlame,
  IconMinus,
  IconPlayerTrackNext,
  IconPlus,
  IconRefresh,
  IconSkull,
} from '@tabler/icons-react';
import { CampaignArchetype } from '../types';
import { getWargamingSystemMeta } from './campaignForceEngine';
import type {
  CampaignForceData,
  CampaignForceUnit,
  WargamingCampaignStudioLabels,
  WargamingForceSystemId,
} from './types';

export interface WargamingLiveCompanionPaneProps {
  system: WargamingForceSystemId;
  force: CampaignForceData;
  onRollScar: (unit: CampaignForceUnit) => void;
  onAddKill: (unitId: string) => void;
  onAwardMarkedXp: (unitId: string, amount: number) => void;
  labels: WargamingCampaignStudioLabels;
}

export function WargamingLiveCompanionPane({
  system,
  force,
  onRollScar,
  onAddKill,
  onAwardMarkedXp,
  labels,
}: WargamingLiveCompanionPaneProps) {
  const meta = getWargamingSystemMeta(system);
  const activeUnits = useMemo(
    () => force.units.filter((u) => u.status === 'Active'),
    [force.units]
  );

  const [round, setRound] = useState<number>(1);
  const [cp, setCp] = useState<number>(system === 'Blood Bowl' ? force.staff.rerolls : 1);
  const [vp, setVp] = useState<number>(0);
  const [awayVp, setAwayVp] = useState<number>(0);
  const [readyMap, setReadyMap] = useState<Record<string, boolean>>({});
  const [markedId, setMarkedId] = useState<string | null>(null);

  const isUnitReady = (id: string) => (readyMap[id] === undefined ? true : readyMap[id]);

  const handleNextRound = () => {
    setRound((r) => r + 1);
    setReadyMap({});
    if (meta.archetype === CampaignArchetype.ARMY_NARRATIVE || system === 'Kill Team') {
      setCp((c) => c + 1);
    }
  };

  const handleReset = () => {
    setRound(1);
    setCp(system === 'Blood Bowl' ? force.staff.rerolls : 1);
    setVp(0);
    setAwayVp(0);
    setReadyMap({});
    setMarkedId(null);
  };

  return (
    <Stack gap="md">
      <Paper p="sm" radius="md" className="gts-rpg-vital-card">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Group gap="sm" wrap="wrap">
            <Badge size="lg" variant="filled" color="brandBlue" ff="monospace">
              {labels.liveRoundLabel} {round}
            </Badge>

            {/* CP / Team Re-rolls Counter */}
            <Group gap={4} wrap="nowrap">
              <Text size="xs" fw={700}>
                {system === 'Blood Bowl' ? labels.bbRerollsLabel : labels.liveCpLabel}:
              </Text>
              <ActionIcon
                size="xs"
                variant="default"
                onClick={() => setCp((c) => Math.max(0, c - 1))}
              >
                <IconMinus size={11} />
              </ActionIcon>
              <Badge size="sm" variant="light" color="cyan" ff="monospace">
                {cp}
              </Badge>
              <ActionIcon
                size="xs"
                variant="light"
                color="cyan"
                onClick={() => setCp((c) => c + 1)}
              >
                <IconPlus size={11} />
              </ActionIcon>
            </Group>

            {/* VP / Score Counter */}
            <Group gap={4} wrap="nowrap">
              <Text size="xs" fw={700}>
                {system === 'Blood Bowl' ? labels.liveHomeScoreLabel : labels.liveVpLabel}:
              </Text>
              <ActionIcon
                size="xs"
                variant="default"
                onClick={() => setVp((v) => Math.max(0, v - 1))}
              >
                <IconMinus size={11} />
              </ActionIcon>
              <Badge size="sm" variant="filled" color="teal" ff="monospace">
                {vp}
              </Badge>
              <ActionIcon
                size="xs"
                variant="light"
                color="teal"
                onClick={() => setVp((v) => v + 1)}
              >
                <IconPlus size={11} />
              </ActionIcon>
            </Group>

            {system === 'Blood Bowl' && (
              <Group gap={4} wrap="nowrap">
                <Text size="xs" fw={700}>
                  {labels.liveAwayScoreLabel}:
                </Text>
                <ActionIcon
                  size="xs"
                  variant="default"
                  onClick={() => setAwayVp((v) => Math.max(0, v - 1))}
                >
                  <IconMinus size={11} />
                </ActionIcon>
                <Badge size="sm" variant="filled" color="orange" ff="monospace">
                  {awayVp}
                </Badge>
                <ActionIcon
                  size="xs"
                  variant="light"
                  color="orange"
                  onClick={() => setAwayVp((v) => v + 1)}
                >
                  <IconPlus size={11} />
                </ActionIcon>
              </Group>
            )}
          </Group>

          <Group gap="xs" wrap="nowrap">
            <Button
              size="xs"
              color="brandBlue"
              leftSection={<IconPlayerTrackNext size={14} />}
              onClick={handleNextRound}
            >
              {labels.liveNextRoundBtn}
            </Button>
            <ActionIcon
              size="md"
              variant="default"
              onClick={handleReset}
              aria-label={labels.liveResetBtn}
            >
              <IconRefresh size={14} />
            </ActionIcon>
          </Group>
        </Group>
      </Paper>

      <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }} spacing="sm">
        {activeUnits.map((u) => {
          const ready = isUnitReady(u.id);
          const isMarked = markedId === u.id;
          return (
            <Paper
              key={u.id}
              p="sm"
              radius="md"
              className={`gts-rpg-vital-card ${ready ? 'gts-rpg-turn-active' : ''}`}
            >
              <Stack gap="xs">
                <Group justify="space-between" align="center" wrap="nowrap" gap="xs">
                  <Group gap="xs" wrap="nowrap" className="gts-flex-1">
                    <Avatar src={u.imageUrl || undefined} size={40} radius="sm" color="brandBlue">
                      {u.name.slice(0, 2).toUpperCase()}
                    </Avatar>
                    <Box className="gts-flex-1">
                      <Text size="sm" fw={800} lineClamp={1}>
                        {u.name}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {u.role} • {u.xp} {meta.xpShort} • {labels.killsLabel}: {u.kills}
                      </Text>
                    </Box>
                  </Group>

                  <Button
                    size="compact-xs"
                    variant={ready ? 'filled' : 'default'}
                    color={ready ? 'teal' : 'gray'}
                    leftSection={ready ? <IconFlame size={12} /> : <IconCheck size={12} />}
                    onClick={() =>
                      setReadyMap((prev) => ({ ...prev, [u.id]: !isUnitReady(u.id) }))
                    }
                  >
                    {ready ? labels.liveReadyLabel : labels.liveActivatedLabel}
                  </Button>
                </Group>

                <Group justify="space-between" align="center" wrap="wrap" gap={4}>
                  <Group gap={4} wrap="wrap">
                    <Button
                      size="compact-xs"
                      variant="light"
                      color="cyan"
                      leftSection={<IconPlus size={11} />}
                      onClick={() => onAddKill(u.id)}
                    >
                      {labels.killsLabel} +1
                    </Button>
                    {meta.archetype === CampaignArchetype.ARMY_NARRATIVE && (
                      <Button
                        size="compact-xs"
                        variant={isMarked ? 'filled' : 'light'}
                        color="yellow"
                        leftSection={<IconAward size={11} />}
                        disabled={Boolean(markedId)}
                        onClick={() => {
                          setMarkedId(u.id);
                          onAwardMarkedXp(u.id, 3);
                        }}
                      >
                        {labels.liveMarkedBtn} (+3)
                      </Button>
                    )}
                  </Group>

                  <Button
                    size="compact-xs"
                    variant="light"
                    color="red"
                    leftSection={<IconSkull size={12} />}
                    onClick={() => onRollScar(u)}
                  >
                    {labels.rollScarBtn}
                  </Button>
                </Group>
              </Stack>
            </Paper>
          );
        })}
      </SimpleGrid>
    </Stack>
  );
}
