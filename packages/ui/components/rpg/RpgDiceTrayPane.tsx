'use client';

import React from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  NumberInput,
  Paper,
  ScrollArea,
  SegmentedControl,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core';
import { IconDice5, IconTrash } from '@tabler/icons-react';
import type {
  RpgDiceRollResult,
  RpgRollOutcome,
  RpgStudioLabels,
  RpgSystemId,
} from './types';

export interface RpgDiceTrayPaneProps {
  system: RpgSystemId;
  rollMode: 'normal' | 'adv' | 'dis';
  onRollModeChange: (mode: 'normal' | 'adv' | 'dis') => void;
  targetDc: number;
  onTargetDcChange: (dc: number) => void;
  rollLog: RpgDiceRollResult[];
  onQuickRoll: (sides: number) => void;
  onClearLog: () => void;
  labels: RpgStudioLabels;
}

const QUICK_DICE = [4, 6, 8, 10, 12, 20, 100];

function getOutcomeColor(outcome: RpgRollOutcome): string {
  if (outcome === 'crit_success') return 'teal';
  if (outcome === 'extreme_success') return 'cyan';
  if (outcome === 'hard_success') return 'brandBlue';
  if (outcome === 'success') return 'green';
  if (outcome === 'failure') return 'orange';
  if (outcome === 'crit_failure') return 'red';
  return 'gray';
}

export function RpgDiceTrayPane({
  system,
  rollMode,
  onRollModeChange,
  targetDc,
  onTargetDcChange,
  rollLog,
  onQuickRoll,
  onClearLog,
  labels,
}: RpgDiceTrayPaneProps) {
  return (
    <Paper p="sm" radius="md" className="gts-panel-card gts-rpg-dice-pane">
      <Stack gap="sm" className="gts-rpg-dice-inner">
        <Group justify="space-between" align="center">
          <Group gap={6}>
            <IconDice5 size={16} className="gts-text-accent" />
            <Text size="sm" fw={800}>
              {labels.diceTrayTitle}
            </Text>
          </Group>

          <Tooltip label={labels.clearLogBtn}>
            <ActionIcon
              size="sm"
              variant="subtle"
              color="gray"
              disabled={rollLog.length === 0}
              onClick={onClearLog}
              aria-label={labels.clearLogBtn}
            >
              <IconTrash size={14} />
            </ActionIcon>
          </Tooltip>
        </Group>

        {/* System-Specific Roll Modifiers */}
        {system === 'D&D 5e' && (
          <SegmentedControl
            size="xs"
            fullWidth
            value={rollMode}
            onChange={(val) => onRollModeChange(val as 'normal' | 'adv' | 'dis')}
            data={[
              { value: 'normal', label: labels.diceModeNormal },
              { value: 'adv', label: labels.diceModeAdv },
              { value: 'dis', label: labels.diceModeDis },
            ]}
          />
        )}

        {(system === 'Pathfinder 2e' ||
          system === 'D&D 5e' ||
          system === 'Shadowrun' ||
          system === 'Cyberpunk RED') && (
          <NumberInput
            size="xs"
            label={labels.targetDcLabel}
            min={0}
            max={60}
            value={targetDc}
            onChange={(val) => onTargetDcChange(typeof val === 'number' ? val : 0)}
          />
        )}

        {/* Quick Polyhedral Dice Bar */}
        <Group gap={6} wrap="wrap">
          {QUICK_DICE.map((sides) => (
            <Button
              key={sides}
              size="compact-xs"
              variant="light"
              color="brandBlue"
              ff="monospace"
              onClick={() => onQuickRoll(sides)}
            >
              d{sides}
            </Button>
          ))}
        </Group>

        <Divider />

        {/* Live Roll Log */}
        <ScrollArea className="gts-rpg-roll-scroll" offsetScrollbars>
          {rollLog.length === 0 ? (
            <Stack align="center" justify="center" py="xl" gap="xs">
              <IconDice5 size={28} className="gts-text-muted" />
              <Text size="xs" c="dimmed" ta="center">
                {labels.emptyRollLog}
              </Text>
            </Stack>
          ) : (
            <Stack gap="xs">
              {rollLog.map((roll) => (
                <Paper
                  key={roll.id}
                  p="xs"
                  radius="sm"
                  className="gts-rpg-roll-card"
                  data-outcome={roll.outcome}
                >
                  <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
                    <Box className="gts-flex-1">
                      <Group gap={6} align="center" wrap="wrap">
                        <Text size="xs" fw={700} lineClamp={1}>
                          {roll.label}
                        </Text>
                        <Text size="10px" c="dimmed" ff="monospace">
                          {roll.timestamp}
                        </Text>
                      </Group>
                      <Text size="11px" c="dimmed" ff="monospace">
                        {roll.formula}
                      </Text>
                      <Text size="xs" ff="monospace" mt={2}>
                        {roll.detail}
                      </Text>
                    </Box>

                    <Stack align="flex-end" gap={4}>
                      <Text size="lg" fw={900} ff="monospace" lh={1}>
                        {roll.total}
                      </Text>
                      {roll.outcome !== 'neutral' && (
                        <Badge
                          size="xs"
                          variant="filled"
                          color={getOutcomeColor(roll.outcome)}
                        >
                          {labels.outcomeLabels[roll.outcome]}
                        </Badge>
                      )}
                    </Stack>
                  </Group>
                </Paper>
              ))}
            </Stack>
          )}
        </ScrollArea>
      </Stack>
    </Paper>
  );
}
