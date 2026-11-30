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
import { IconBolt, IconShield } from '@tabler/icons-react';

export interface BattleCompanionLeaderTcgLabels {
  title: string;
  subtitle: string;
  systemSelectLabel: string;
  player1Label: string;
  player2Label: string;
  lifeOrLoreLabel: string;
  resourcePoolLabel: string;
  activeResourcesLabel: string;
  powerBoostLabel: string;
  refreshResourcesBtn: string;
}

export interface BattleCompanionLeaderTcgProps {
  systemOptions?: string[];
  labels: BattleCompanionLeaderTcgLabels;
}

export function BattleCompanionLeaderTcg({
  systemOptions = [
    'One Piece Card Game',
    'Lorcana',
    'Flesh and Blood',
    'Star Wars: Unlimited',
  ],
  labels,
}: BattleCompanionLeaderTcgProps) {
  const [system, setSystem] = useState(systemOptions[0] || 'One Piece Card Game');
  const [p1Life, setP1Life] = useState(5);
  const [p1MaxRes, setP1MaxRes] = useState(6);
  const [p1ActiveRes, setP1ActiveRes] = useState(6);
  const [p1Boost, setP1Boost] = useState(0);

  const [p2Life, setP2Life] = useState(5);
  const [p2MaxRes, setP2MaxRes] = useState(6);
  const [p2ActiveRes, setP2ActiveRes] = useState(4);
  const [p2Boost, setP2Boost] = useState(1000);

  const handleSystemSwitch = (next: string) => {
    setSystem(next);
    if (next === 'Lorcana') {
      setP1Life(0);
      setP2Life(0);
    } else if (next === 'Flesh and Blood') {
      setP1Life(40);
      setP2Life(40);
    } else if (next === 'Star Wars: Unlimited') {
      setP1Life(30);
      setP2Life(30);
    } else {
      setP1Life(5);
      setP2Life(5);
    }
  };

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

          <Select
            size="xs"
            aria-label={labels.systemSelectLabel}
            value={system}
            onChange={(v) => v && handleSystemSwitch(v)}
            data={systemOptions}
          />
        </Group>

        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          {[
            {
              key: 'p1',
              name: labels.player1Label,
              life: p1Life,
              setLife: setP1Life,
              maxRes: p1MaxRes,
              setMaxRes: setP1MaxRes,
              activeRes: p1ActiveRes,
              setActiveRes: setP1ActiveRes,
              boost: p1Boost,
              setBoost: setP1Boost,
            },
            {
              key: 'p2',
              name: labels.player2Label,
              life: p2Life,
              setLife: setP2Life,
              maxRes: p2MaxRes,
              setMaxRes: setP2MaxRes,
              activeRes: p2ActiveRes,
              setActiveRes: setP2ActiveRes,
              boost: p2Boost,
              setBoost: setP2Boost,
            },
          ].map((pl) => (
            <Paper key={pl.key} p="md" radius="md" className="gts-subcard">
              <Stack gap="sm">
                <Group justify="space-between">
                  <Text fw={700} size="sm" className="gts-text-heading">
                    {pl.name}
                  </Text>
                  <Badge size="xs" variant="outline" className="gts-tier-badge">
                    {system}
                  </Badge>
                </Group>

                <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="xs">
                  <Paper p="sm" radius="md" className="gts-panel-card">
                    <Text size="11px" className="gts-text-muted">
                      {labels.lifeOrLoreLabel}
                    </Text>
                    <Group justify="space-between" align="center" mt={4}>
                      <span className="gts-companion-score-number">{pl.life}</span>
                      <Group gap={4}>
                        <Button
                          size="compact-xs"
                          variant="default"
                          onClick={() => pl.setLife((v) => Math.max(0, v - 1))}
                        >
                          -1
                        </Button>
                        <Button
                          size="compact-xs"
                          variant="default"
                          onClick={() => pl.setLife((v) => v + 1)}
                        >
                          +1
                        </Button>
                      </Group>
                    </Group>
                  </Paper>

                  <Paper p="sm" radius="md" className="gts-panel-card">
                    <Text size="11px" className="gts-text-muted">
                      {labels.activeResourcesLabel} ({pl.activeRes}/{pl.maxRes})
                    </Text>
                    <Group justify="space-between" align="center" mt={4}>
                      <span className="gts-companion-score-number">{pl.activeRes}</span>
                      <Group gap={4}>
                        <Button
                          size="compact-xs"
                          variant="default"
                          onClick={() => pl.setActiveRes((v) => Math.max(0, v - 1))}
                        >
                          -1
                        </Button>
                        <Button
                          size="compact-xs"
                          variant="default"
                          onClick={() => {
                            pl.setMaxRes((m) => Math.min(10, m + 1));
                            pl.setActiveRes((m) => Math.min(10, m + 1));
                          }}
                        >
                          +1
                        </Button>
                      </Group>
                    </Group>
                  </Paper>

                  <Paper p="sm" radius="md" className="gts-panel-card">
                    <Text size="11px" className="gts-text-muted">
                      {labels.powerBoostLabel}
                    </Text>
                    <Group justify="space-between" align="center" mt={4}>
                      <Text fw={800} size="md" className="gts-text-heading">
                        +{pl.boost}
                      </Text>
                      <Group gap={4}>
                        <Button
                          size="compact-xs"
                          variant="default"
                          onClick={() => pl.setBoost(0)}
                        >
                          0
                        </Button>
                        <Button
                          size="compact-xs"
                          variant="default"
                          onClick={() => pl.setBoost((b) => b + 1000)}
                        >
                          +1k
                        </Button>
                      </Group>
                    </Group>
                  </Paper>
                </SimpleGrid>

                <Group justify="flex-end">
                  <Button
                    size="compact-xs"
                    variant="light"
                    leftSection={<IconBolt size={12} />}
                    onClick={() => pl.setActiveRes(pl.maxRes)}
                  >
                    {labels.refreshResourcesBtn}
                  </Button>
                </Group>
              </Stack>
            </Paper>
          ))}
        </SimpleGrid>
      </Stack>
    </Paper>
  );
}
