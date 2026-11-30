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
import { IconSparkles } from '@tabler/icons-react';

export interface CharacterSheetPf2eLabels {
  title: string;
  characterName: string;
  ancestryAndClass: string;
  actionsHeading: string;
  reactionLabel: string;
  heroPointsLabel: string;
  focusPointsLabel: string;
  shieldHpLabel: string;
  conditionsHeading: string;
  proficienciesHeading: string;
  resetTurnBtn: string;
  conditions: { name: string; value: number }[];
  proficiencies: { name: string; rank: 'T' | 'E' | 'M' | 'L'; bonus: string }[];
}

export interface CharacterSheetPf2eProps {
  labels: CharacterSheetPf2eLabels;
}

export function CharacterSheetPf2e({ labels }: CharacterSheetPf2eProps) {
  const [actionsLeft, setActionsLeft] = useState(3);
  const [reactionReady, setReactionReady] = useState(true);
  const [heroPoints, setHeroPoints] = useState(2);
  const [focusPoints, setFocusPoints] = useState(2);
  const [shieldHp, setShieldHp] = useState(20);
  const [condValues, setCondValues] = useState<Record<string, number>>(() =>
    Object.fromEntries(labels.conditions.map((c) => [c.name, c.value]))
  );

  return (
    <Paper p={{ base: 'md', md: 'lg' }} radius="md" className="gts-companion-shell">
      <Stack gap="md">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Group gap="xs">
            <IconSparkles size={18} className="gts-section-icon" />
            <Stack gap={2}>
              <Text className="gts-section-heading">{labels.title}</Text>
              <Text size="xs" className="gts-text-secondary">
                {labels.characterName} • {labels.ancestryAndClass}
              </Text>
            </Stack>
          </Group>

          <Button
            size="xs"
            variant="light"
            onClick={() => {
              setActionsLeft(3);
              setReactionReady(true);
            }}
          >
            {labels.resetTurnBtn}
          </Button>
        </Group>

        {/* 3-Action Economy + Reaction + Hero/Focus Points */}
        <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
          <Paper p="sm" radius="md" className="gts-subcard">
            <Text size="11px" className="gts-text-muted" mb={6}>
              {labels.actionsHeading}
            </Text>
            <Group gap={6}>
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  role="button"
                  tabIndex={0}
                  className="gts-sheet-action-pip"
                  data-active={idx <= actionsLeft ? 'true' : undefined}
                  onClick={() => setActionsLeft(idx === actionsLeft ? idx - 1 : idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActionsLeft(idx === actionsLeft ? idx - 1 : idx);
                    }
                  }}
                >
                  ◆
                </div>
              ))}
              <div
                role="button"
                tabIndex={0}
                className="gts-sheet-action-pip"
                data-active={reactionReady ? 'true' : undefined}
                title={labels.reactionLabel}
                onClick={() => setReactionReady((r) => !r)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setReactionReady((r) => !r);
                  }
                }}
              >
                ↺
              </div>
            </Group>
          </Paper>

          <Paper p="sm" radius="md" className="gts-subcard">
            <Text size="11px" className="gts-text-muted">
              {labels.heroPointsLabel} ({heroPoints}/3)
            </Text>
            <Group gap={4} mt={6}>
              <Button
                size="compact-xs"
                variant="default"
                onClick={() => setHeroPoints((h) => Math.max(0, h - 1))}
              >
                -1
              </Button>
              <Button
                size="compact-xs"
                variant="default"
                onClick={() => setHeroPoints((h) => Math.min(3, h + 1))}
              >
                +1
              </Button>
            </Group>
          </Paper>

          <Paper p="sm" radius="md" className="gts-subcard">
            <Text size="11px" className="gts-text-muted">
              {labels.focusPointsLabel} ({focusPoints}/3)
            </Text>
            <Group gap={4} mt={6}>
              <Button
                size="compact-xs"
                variant="default"
                onClick={() => setFocusPoints((f) => Math.max(0, f - 1))}
              >
                -1
              </Button>
              <Button
                size="compact-xs"
                variant="default"
                onClick={() => setFocusPoints((f) => Math.min(3, f + 1))}
              >
                +1
              </Button>
            </Group>
          </Paper>

          <Paper p="sm" radius="md" className="gts-subcard">
            <Text size="11px" className="gts-text-muted">
              {labels.shieldHpLabel}: {shieldHp}/20
            </Text>
            <Group gap={4} mt={6}>
              <Button
                size="compact-xs"
                variant="default"
                onClick={() => setShieldHp((s) => Math.max(0, s - 5))}
              >
                -5
              </Button>
              <Button
                size="compact-xs"
                variant="default"
                onClick={() => setShieldHp(20)}
              >
                20
              </Button>
            </Group>
          </Paper>
        </SimpleGrid>

        {/* TEML Proficiencies & Numeric Conditions */}
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          <Paper p="md" radius="md" className="gts-subcard">
            <Text size="xs" fw={700} className="gts-text-secondary" mb="xs">
              {labels.proficienciesHeading}
            </Text>
            <Stack gap={6}>
              {labels.proficiencies.map((p) => (
                <Group key={p.name} justify="space-between">
                  <Group gap={6}>
                    <Badge size="xs" variant="filled" color="cyan">
                      {p.rank}
                    </Badge>
                    <Text size="xs" fw={600} className="gts-text-heading">
                      {p.name}
                    </Text>
                  </Group>
                  <Badge size="xs" variant="outline">
                    {p.bonus}
                  </Badge>
                </Group>
              ))}
            </Stack>
          </Paper>

          <Paper p="md" radius="md" className="gts-subcard">
            <Text size="xs" fw={700} className="gts-text-secondary" mb="xs">
              {labels.conditionsHeading}
            </Text>
            <Stack gap={6}>
              {labels.conditions.map((c) => {
                const val = condValues[c.name] ?? 0;
                return (
                  <Group key={c.name} justify="space-between">
                    <Text size="xs" fw={600} className="gts-text-heading">
                      {c.name} {val > 0 ? val : ''}
                    </Text>
                    <Group gap={4}>
                      <Button
                        size="compact-xs"
                        variant="default"
                        onClick={() =>
                          setCondValues((prev) => ({
                            ...prev,
                            [c.name]: Math.max(0, (prev[c.name] || 0) - 1),
                          }))
                        }
                      >
                        -
                      </Button>
                      <Button
                        size="compact-xs"
                        variant="default"
                        onClick={() =>
                          setCondValues((prev) => ({
                            ...prev,
                            [c.name]: (prev[c.name] || 0) + 1,
                          }))
                        }
                      >
                        +
                      </Button>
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
