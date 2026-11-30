'use client';

import React, { useState } from 'react';
import {
  Badge,
  Button,
  Group,
  Paper,
  Progress,
  Select,
  SimpleGrid,
  Stack,
  Text,
} from '@mantine/core';
import { IconListDetails, IconShield } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import type { BattleCompanionArmyInput } from '../../game/battle-hud';
import { DEFAULT_30K_OPPONENT_ARMY, DEFAULT_30K_PLAYER_ARMY } from './defaultRosters';
import { EmbeddedArmyWorkspace } from './EmbeddedArmyWorkspace';

export interface BattleCompanionClassicWargameLabels {
  title: string;
  subtitle: string;
  systemSelectLabel: string;
  turnLabel: string;
  nextTurnBtn: string;
  phases: string[];
  player1Label: string;
  player2Label: string;
  primaryVpLabel: string;
  secondaryVpLabel: string;
  reactionsLeftLabel: string;
  moraleIntegrityLabel: string;
  slayWarlordBadge: string;
}

export interface BattleCompanionClassicWargameProps {
  systemOptions?: string[];
  playerArmy?: BattleCompanionArmyInput;
  opponentArmy?: BattleCompanionArmyInput;
  labels: BattleCompanionClassicWargameLabels;
}

export function BattleCompanionClassicWargame({
  systemOptions = ['Horus Heresy (30k)', 'The Old World'],
  playerArmy = DEFAULT_30K_PLAYER_ARMY,
  opponentArmy = DEFAULT_30K_OPPONENT_ARMY,
  labels,
}: BattleCompanionClassicWargameProps) {
  const tHud = useTranslations('BattleCompanion40k');
  const [system, setSystem] = useState(systemOptions[0] || 'Horus Heresy (30k)');
  const [turn, setTurn] = useState(1);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [p1Primary, setP1Primary] = useState(6);
  const [p1Secondary, setP1Secondary] = useState(3);
  const [p1Reactions, setP1Reactions] = useState(3);
  const [p1Morale, setP1Morale] = useState(85);
  const [p2Primary, setP2Primary] = useState(5);
  const [p2Secondary, setP2Secondary] = useState(2);
  const [p2Reactions, setP2Reactions] = useState(3);
  const [p2Morale, setP2Morale] = useState(72);
  const [armyViewerSide, setArmyViewerSide] = useState<'player' | 'opponent' | null>(null);

  return (
    <Paper p={{ base: 'md', md: 'lg' }} radius="md" className="gts-companion-shell">
      <Stack gap="md">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Group gap="xs">
            <IconShield size={18} className="gts-section-icon" />
            <Stack gap={2}>
              <Text className="gts-section-heading">{labels.title}</Text>
              <Text size="xs" className="gts-text-secondary">
                {labels.subtitle}
              </Text>
            </Stack>
          </Group>

          <Group gap="xs" wrap="wrap">
            <Select
              size="xs"
              aria-label={labels.systemSelectLabel}
              value={system}
              onChange={(v) => v && setSystem(v)}
              data={systemOptions}
            />
            <Badge variant="outline" className="gts-tier-badge">
              {labels.turnLabel} {turn} / 6
            </Badge>
            <Button
              size="xs"
              variant="light"
              onClick={() => {
                setTurn((t) => (t < 6 ? t + 1 : 1));
                setPhaseIdx(0);
                setP1Reactions(3);
                setP2Reactions(3);
              }}
            >
              {labels.nextTurnBtn}
            </Button>
          </Group>
        </Group>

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

        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          {[
            {
              key: 'p1',
              armySide: 'player' as const,
              name: playerArmy.playerName || labels.player1Label,
              faction: playerArmy.metadata.faction,
              primary: p1Primary,
              setPrimary: setP1Primary,
              secondary: p1Secondary,
              setSecondary: setP1Secondary,
              reactions: p1Reactions,
              setReactions: setP1Reactions,
              morale: p1Morale,
              setMorale: setP1Morale,
            },
            {
              key: 'p2',
              armySide: 'opponent' as const,
              name: opponentArmy.playerName || labels.player2Label,
              faction: opponentArmy.metadata.faction,
              primary: p2Primary,
              setPrimary: setP2Primary,
              secondary: p2Secondary,
              setSecondary: setP2Secondary,
              reactions: p2Reactions,
              setReactions: setP2Reactions,
              morale: p2Morale,
              setMorale: setP2Morale,
            },
          ].map((side) => (
            <Paper key={side.key} p="md" radius="md" className="gts-subcard">
              <Stack gap="sm">
                <Group justify="space-between" wrap="wrap" gap="xs">
                  <Stack gap={2}>
                    <Text fw={700} size="sm" className="gts-text-heading">
                      {side.name}
                    </Text>
                    <Text size="xs" className="gts-text-secondary">
                      {side.faction}
                    </Text>
                  </Stack>
                  <Group gap={6}>
                    <Badge size="sm" variant="outline" className="gts-tier-badge">
                      Σ {side.primary + side.secondary} VP
                    </Badge>
                    <Button
                      size="compact-xs"
                      variant="default"
                      leftSection={<IconListDetails size={12} />}
                      onClick={() => setArmyViewerSide(side.armySide)}
                    >
                      {tHud('listButton')}
                    </Button>
                  </Group>
                </Group>

                <SimpleGrid cols={3} spacing="xs">
                  <Paper p="xs" radius="md" className="gts-panel-card">
                    <Text size="11px" className="gts-text-muted">
                      {labels.primaryVpLabel}
                    </Text>
                    <Group justify="space-between" mt={4}>
                      <Text fw={800} size="lg" className="gts-text-heading">
                        {side.primary}
                      </Text>
                      <Group gap={2}>
                        <Button
                          size="compact-xs"
                          variant="default"
                          onClick={() => side.setPrimary((v) => Math.max(0, v - 1))}
                        >
                          -
                        </Button>
                        <Button
                          size="compact-xs"
                          variant="default"
                          onClick={() => side.setPrimary((v) => v + 1)}
                        >
                          +
                        </Button>
                      </Group>
                    </Group>
                  </Paper>

                  <Paper p="xs" radius="md" className="gts-panel-card">
                    <Text size="11px" className="gts-text-muted">
                      {labels.secondaryVpLabel}
                    </Text>
                    <Group justify="space-between" mt={4}>
                      <Text fw={800} size="lg" className="gts-text-heading">
                        {side.secondary}
                      </Text>
                      <Group gap={2}>
                        <Button
                          size="compact-xs"
                          variant="default"
                          onClick={() => side.setSecondary((v) => Math.max(0, v - 1))}
                        >
                          -
                        </Button>
                        <Button
                          size="compact-xs"
                          variant="default"
                          onClick={() => side.setSecondary((v) => v + 1)}
                        >
                          +
                        </Button>
                      </Group>
                    </Group>
                  </Paper>

                  <Paper p="xs" radius="md" className="gts-panel-card">
                    <Text size="11px" className="gts-text-muted">
                      {labels.reactionsLeftLabel}
                    </Text>
                    <Group justify="space-between" mt={4}>
                      <Text fw={800} size="lg" className="gts-text-heading">
                        {side.reactions}
                      </Text>
                      <Group gap={2}>
                        <Button
                          size="compact-xs"
                          variant="default"
                          onClick={() => side.setReactions((v) => Math.max(0, v - 1))}
                        >
                          -
                        </Button>
                        <Button
                          size="compact-xs"
                          variant="default"
                          onClick={() => side.setReactions((v) => v + 1)}
                        >
                          +
                        </Button>
                      </Group>
                    </Group>
                  </Paper>
                </SimpleGrid>

                <Stack gap={4}>
                  <Group justify="space-between">
                    <Text size="xs" className="gts-text-muted">
                      {labels.moraleIntegrityLabel} ({side.morale}%)
                    </Text>
                    <Group gap={4}>
                      <Button
                        size="compact-xs"
                        variant="subtle"
                        onClick={() => side.setMorale((m) => Math.max(0, m - 10))}
                      >
                        -10%
                      </Button>
                      <Button
                        size="compact-xs"
                        variant="subtle"
                        onClick={() => side.setMorale((m) => Math.min(100, m + 10))}
                      >
                        +10%
                      </Button>
                    </Group>
                  </Group>
                  <Progress value={side.morale} size="sm" radius="xl" />
                </Stack>
              </Stack>
            </Paper>
          ))}
        </SimpleGrid>

        {/* Full Interactive Army List Viewer & Unit Datasheet Workspace */}
        <EmbeddedArmyWorkspace
          playerArmy={playerArmy}
          opponentArmy={opponentArmy}
          armyViewerSide={armyViewerSide}
          onCloseArmyViewer={() => setArmyViewerSide(null)}
        />
      </Stack>
    </Paper>
  );
}
