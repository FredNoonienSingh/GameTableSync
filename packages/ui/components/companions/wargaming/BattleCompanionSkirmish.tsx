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
import { IconBolt, IconSwords } from '@tabler/icons-react';

export interface SkirmishOperativeItem {
  id: string;
  name: string;
  role: string;
  wounds: number;
  maxWounds: number;
  apl: number;
  order: 'engage' | 'conceal';
  expended: boolean;
}

export interface BattleCompanionSkirmishLabels {
  title: string;
  subtitle: string;
  systemSelectLabel: string;
  turningPointLabel: string;
  nextTurningPointBtn: string;
  critOpsVpLabel: string;
  tacOpsVpLabel: string;
  killOpsVpLabel: string;
  cpLabel: string;
  operativesHeading: string;
  orderEngage: string;
  orderConceal: string;
  readyBadge: string;
  expendedBadge: string;
  activateBtn: string;
  woundsLabel: string;
  aplLabel: string;
}

export interface BattleCompanionSkirmishProps {
  systemOptions?: string[];
  initialOperatives?: SkirmishOperativeItem[];
  labels: BattleCompanionSkirmishLabels;
}

const DEFAULT_OPERATIVES: SkirmishOperativeItem[] = [
  { id: 'op-1', name: 'Kasrkin Sergeant', role: 'Leader • Plasma Pistol', wounds: 9, maxWounds: 9, apl: 3, order: 'engage', expended: false },
  { id: 'op-2', name: 'Gunner (Meltagun)', role: 'Specialist • Melta', wounds: 8, maxWounds: 8, apl: 2, order: 'conceal', expended: false },
  { id: 'op-3', name: 'Sharpshooter', role: 'Sniper • Hot-shot Marksman', wounds: 8, maxWounds: 8, apl: 2, order: 'conceal', expended: true },
  { id: 'op-4', name: 'Combat Medic', role: 'Medic • Revive Protocol', wounds: 8, maxWounds: 8, apl: 2, order: 'conceal', expended: false },
];

export function BattleCompanionSkirmish({
  systemOptions = [
    'Kill Team',
    'Trench Crusade',
    'Necromunda',
    'Marvel Crisis Protocol',
    'Star Wars: Legion',
    'Bolt Action',
    'Blood Bowl',
  ],
  initialOperatives = DEFAULT_OPERATIVES,
  labels,
}: BattleCompanionSkirmishProps) {
  const [system, setSystem] = useState(systemOptions[0] || 'Kill Team');
  const [turningPoint, setTurningPoint] = useState(1);
  const [critVp, setCritVp] = useState(2);
  const [tacVp, setTacVp] = useState(2);
  const [killVp, setKillVp] = useState(1);
  const [cp, setCp] = useState(3);
  const [operatives, setOperatives] = useState<SkirmishOperativeItem[]>(initialOperatives);

  const toggleOrder = (id: string) => {
    setOperatives((prev) =>
      prev.map((op) =>
        op.id === id ? { ...op, order: op.order === 'engage' ? 'conceal' : 'engage' } : op
      )
    );
  };

  const toggleExpended = (id: string) => {
    setOperatives((prev) =>
      prev.map((op) => (op.id === id ? { ...op, expended: !op.expended } : op))
    );
  };

  const adjustWounds = (id: string, delta: number) => {
    setOperatives((prev) =>
      prev.map((op) =>
        op.id === id
          ? { ...op, wounds: Math.max(0, Math.min(op.maxWounds, op.wounds + delta)) }
          : op
      )
    );
  };

  const nextTurningPoint = () => {
    setTurningPoint((tp) => (tp < 4 ? tp + 1 : 1));
    setCp((c) => c + 2);
    setOperatives((prev) => prev.map((op) => ({ ...op, expended: false })));
  };

  return (
    <Paper p={{ base: 'md', md: 'lg' }} radius="md" className="gts-companion-shell">
      <Stack gap="md">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Group gap="xs">
            <IconSwords size={18} className="gts-section-icon" />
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
              {labels.turningPointLabel} {turningPoint} / 4
            </Badge>
            <Button size="xs" variant="light" onClick={nextTurningPoint}>
              {labels.nextTurningPointBtn}
            </Button>
          </Group>
        </Group>

        {/* Skirmish Score Counters */}
        <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
          {[
            { label: labels.critOpsVpLabel, val: critVp, setVal: setCritVp },
            { label: labels.tacOpsVpLabel, val: tacVp, setVal: setTacVp },
            { label: labels.killOpsVpLabel, val: killVp, setVal: setKillVp },
            { label: labels.cpLabel, val: cp, setVal: setCp },
          ].map((item) => (
            <Paper key={item.label} p="sm" radius="md" className="gts-subcard">
              <Text size="11px" className="gts-text-muted">
                {item.label}
              </Text>
              <Group justify="space-between" align="center" mt={4}>
                <span className="gts-companion-score-number">{item.val}</span>
                <Group gap={4}>
                  <Button
                    size="compact-xs"
                    variant="default"
                    onClick={() => item.setVal((v) => Math.max(0, v - 1))}
                  >
                    -
                  </Button>
                  <Button
                    size="compact-xs"
                    variant="default"
                    onClick={() => item.setVal((v) => v + 1)}
                  >
                    +
                  </Button>
                </Group>
              </Group>
            </Paper>
          ))}
        </SimpleGrid>

        {/* Operative Alternating Activation Tracker */}
        <Stack gap="xs">
          <Text size="xs" fw={700} className="gts-text-secondary">
            {labels.operativesHeading}
          </Text>
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
            {operatives.map((op) => (
              <Paper
                key={op.id}
                p="sm"
                radius="md"
                className="gts-subcard gts-companion-operative-row"
                data-expended={op.expended ? 'true' : undefined}
              >
                <Stack gap="xs">
                  <Group justify="space-between" wrap="wrap" gap="xs">
                    <Stack gap={2}>
                      <Text size="sm" fw={700} className="gts-text-heading">
                        {op.name}
                      </Text>
                      <Text size="xs" className="gts-text-muted">
                        {op.role} • {labels.aplLabel}: {op.apl}
                      </Text>
                    </Stack>
                    <Group gap={6}>
                      <Badge
                        size="xs"
                        color={op.order === 'engage' ? 'orange' : 'blue'}
                        variant="light"
                        className="gts-clickable"
                        onClick={() => toggleOrder(op.id)}
                      >
                        {op.order === 'engage' ? labels.orderEngage : labels.orderConceal}
                      </Badge>
                      <Badge
                        size="xs"
                        color={op.expended ? 'gray' : 'teal'}
                        variant="outline"
                      >
                        {op.expended ? labels.expendedBadge : labels.readyBadge}
                      </Badge>
                    </Group>
                  </Group>

                  <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                    <Group gap={6}>
                      <Text size="xs" className="gts-text-secondary">
                        {labels.woundsLabel}:{' '}
                        <strong>
                          {op.wounds} / {op.maxWounds}
                        </strong>
                      </Text>
                      <Button
                        size="compact-xs"
                        variant="default"
                        onClick={() => adjustWounds(op.id, -1)}
                      >
                        -1
                      </Button>
                      <Button
                        size="compact-xs"
                        variant="default"
                        onClick={() => adjustWounds(op.id, 1)}
                      >
                        +1
                      </Button>
                    </Group>

                    <Button
                      size="compact-xs"
                      variant={op.expended ? 'subtle' : 'light'}
                      leftSection={<IconBolt size={12} />}
                      onClick={() => toggleExpended(op.id)}
                    >
                      {labels.activateBtn}
                    </Button>
                  </Group>
                </Stack>
              </Paper>
            ))}
          </SimpleGrid>
        </Stack>
      </Stack>
    </Paper>
  );
}
