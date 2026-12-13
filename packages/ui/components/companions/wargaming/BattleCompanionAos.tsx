'use client';

import React, { useState } from 'react';
import {
  Badge,
  Button,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
} from '@mantine/core';
import {
  IconCrown,
  IconListDetails,
  IconMinus,
  IconPlus,
  IconRefresh,
  IconTrophy,
} from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import type { BattleCompanionArmyInput } from '../../game/battle-hud';
import { DEFAULT_AOS_OPPONENT_ARMY, DEFAULT_AOS_PLAYER_ARMY } from './defaultRosters';
import { EmbeddedArmyWorkspace } from './EmbeddedArmyWorkspace';

export interface BattleCompanionAosLabels {
  title: string;
  subtitle: string;
  roundLabel: string;
  priorityRollBtn: string;
  doubleTurnBadge: string;
  underdogBadge: string;
  player1Label: string;
  player2Label: string;
  cpLabel: string;
  vpLabel: string;
  tacticLabel: string;
  tacticCompletedBtn: string;
  phasesHeading: string;
  phases: string[];
  tacticsOptions: string[];
  nextRoundBtn: string;
  resetBtn: string;
}

export interface BattleCompanionAosProps {
  player1Name?: string;
  player2Name?: string;
  player1Faction?: string;
  player2Faction?: string;
  playerArmy?: BattleCompanionArmyInput;
  opponentArmy?: BattleCompanionArmyInput;
  labels: BattleCompanionAosLabels;
}

export function BattleCompanionAos({
  player1Name,
  player2Name,
  player1Faction,
  player2Faction,
  playerArmy = DEFAULT_AOS_PLAYER_ARMY,
  opponentArmy = DEFAULT_AOS_OPPONENT_ARMY,
  labels,
}: BattleCompanionAosProps) {
  const tHud = useTranslations('BattleCompanion40k');
  const [round, setRound] = useState(1);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [prioritySide, setPrioritySide] = useState<'p1' | 'p2'>('p1');
  const [prevPrioritySide, setPrevPrioritySide] = useState<'p1' | 'p2'>('p1');
  const [p1Vp, setP1Vp] = useState(10);
  const [p2Vp, setP2Vp] = useState(8);
  const [p1Cp, setP1Cp] = useState(4);
  const [p2Cp, setP2Cp] = useState(4);
  const [p1Tactic, setP1Tactic] = useState(labels.tacticsOptions[0] || '');
  const [p2Tactic, setP2Tactic] = useState(
    labels.tacticsOptions[1] || labels.tacticsOptions[0] || ''
  );
  const [armyViewerSide, setArmyViewerSide] = useState<'player' | 'opponent' | null>(null);

  const isDoubleTurn = round > 1 && prioritySide === prevPrioritySide;
  const underdog: 'p1' | 'p2' | null = p1Vp < p2Vp ? 'p1' : p2Vp < p1Vp ? 'p2' : null;

  const rollPriority = () => {
    setPrevPrioritySide(prioritySide);
    const next: 'p1' | 'p2' = Math.random() < 0.5 ? 'p1' : 'p2';
    setPrioritySide(next);
  };

  const advanceRound = () => {
    if (round < 5) {
      setPrevPrioritySide(prioritySide);
      setRound((r) => r + 1);
      setPhaseIdx(0);
      setP1Cp(4 + (underdog === 'p1' ? 1 : 0));
      setP2Cp(4 + (underdog === 'p2' ? 1 : 0));
    }
  };

  const resetAll = () => {
    setRound(1);
    setPhaseIdx(0);
    setP1Vp(0);
    setP2Vp(0);
    setP1Cp(4);
    setP2Cp(4);
  };

  return (
    <Paper p={{ base: 'md', md: 'lg' }} radius="md" className="gts-companion-shell">
      <Stack gap="md">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Group gap="xs">
            <IconCrown size={18} className="gts-section-icon" />
            <Stack gap={2}>
              <Text className="gts-section-heading">{labels.title}</Text>
              <Text size="xs" className="gts-text-secondary">
                {labels.subtitle}
              </Text>
            </Stack>
          </Group>

          <Group gap="xs" wrap="wrap">
            <Badge variant="outline" className="gts-tier-badge">
              {labels.roundLabel} {round} / 5
            </Badge>
            {isDoubleTurn && (
              <Badge color="yellow" variant="light">
                {labels.doubleTurnBadge}
              </Badge>
            )}
            <Button size="xs" variant="light" onClick={rollPriority}>
              {labels.priorityRollBtn}
            </Button>
            <Button size="xs" variant="default" onClick={advanceRound} disabled={round >= 5}>
              {labels.nextRoundBtn}
            </Button>
            <Button
              size="xs"
              variant="subtle"
              leftSection={<IconRefresh size={13} />}
              onClick={resetAll}
            >
              {labels.resetBtn}
            </Button>
          </Group>
        </Group>

        {/* Phase Bar */}
        <Stack gap={6}>
          <Text size="xs" className="gts-text-muted">
            {labels.phasesHeading}
          </Text>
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
        </Stack>

        {/* Dual Commander Scoreboard */}
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          {[
            {
              side: 'p1' as const,
              armySide: 'player' as const,
              name: player1Name || playerArmy.playerName || labels.player1Label,
              faction: player1Faction || playerArmy.metadata.faction,
              vp: p1Vp,
              setVp: setP1Vp,
              cp: p1Cp,
              setCp: setP1Cp,
              tactic: p1Tactic,
              setTactic: setP1Tactic,
            },
            {
              side: 'p2' as const,
              armySide: 'opponent' as const,
              name: player2Name || opponentArmy.playerName || labels.player2Label,
              faction: player2Faction || opponentArmy.metadata.faction,
              vp: p2Vp,
              setVp: setP2Vp,
              cp: p2Cp,
              setCp: setP2Cp,
              tactic: p2Tactic,
              setTactic: setP2Tactic,
            },
          ].map((cmd) => (
            <Paper key={cmd.side} p="md" radius="md" className="gts-subcard">
              <Stack gap="sm">
                <Group justify="space-between" wrap="wrap" gap="xs">
                  <Stack gap={2}>
                    <Text fw={700} size="sm" className="gts-text-heading">
                      {cmd.name}
                    </Text>
                    <Text size="xs" className="gts-text-secondary">
                      {cmd.faction}
                    </Text>
                  </Stack>
                  <Group gap={6}>
                    {prioritySide === cmd.side && (
                      <Badge size="xs" color="cyan" variant="light">
                        1ST
                      </Badge>
                    )}
                    {underdog === cmd.side && (
                      <Badge size="xs" color="orange" variant="light">
                        {labels.underdogBadge}
                      </Badge>
                    )}
                    <Button
                      size="compact-xs"
                      variant="default"
                      leftSection={<IconListDetails size={12} />}
                      onClick={() => setArmyViewerSide(cmd.armySide)}
                    >
                      {tHud('listButton')}
                    </Button>
                  </Group>
                </Group>

                <SimpleGrid cols={2} spacing="sm">
                  <Paper p="sm" radius="md" className="gts-panel-card">
                    <Text size="xs" className="gts-text-muted">
                      {labels.vpLabel}
                    </Text>
                    <Group justify="space-between" align="center" mt={4}>
                      <span className="gts-companion-score-number">{cmd.vp}</span>
                      <Group gap={4}>
                        <Button
                          size="compact-xs"
                          variant="default"
                          onClick={() => cmd.setVp((v) => Math.max(0, v - 1))}
                        >
                          <IconMinus size={12} />
                        </Button>
                        <Button
                          size="compact-xs"
                          variant="default"
                          onClick={() => cmd.setVp((v) => v + 2)}
                        >
                          +2
                        </Button>
                      </Group>
                    </Group>
                  </Paper>

                  <Paper p="sm" radius="md" className="gts-panel-card">
                    <Text size="xs" className="gts-text-muted">
                      {labels.cpLabel}
                    </Text>
                    <Group justify="space-between" align="center" mt={4}>
                      <span className="gts-companion-score-number">{cmd.cp}</span>
                      <Group gap={4}>
                        <Button
                          size="compact-xs"
                          variant="default"
                          onClick={() => cmd.setCp((v) => Math.max(0, v - 1))}
                        >
                          <IconMinus size={12} />
                        </Button>
                        <Button
                          size="compact-xs"
                          variant="default"
                          onClick={() => cmd.setCp((v) => v + 1)}
                        >
                          <IconPlus size={12} />
                        </Button>
                      </Group>
                    </Group>
                  </Paper>
                </SimpleGrid>

                <Group align="flex-end" gap="xs" wrap="wrap">
                  <Select
                    size="xs"
                    className="gts-grow-180"
                    label={labels.tacticLabel}
                    value={cmd.tactic}
                    onChange={(v) => v && cmd.setTactic(v)}
                    data={labels.tacticsOptions}
                  />
                  <Button
                    size="xs"
                    variant="light"
                    leftSection={<IconTrophy size={13} />}
                    onClick={() => cmd.setVp((v) => v + 4)}
                  >
                    {labels.tacticCompletedBtn} (+4)
                  </Button>
                </Group>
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
