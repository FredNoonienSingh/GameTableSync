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
import { IconBolt, IconCpu, IconHeart } from '@tabler/icons-react';

export interface CharacterSheetCyberpunkLabels {
  title: string;
  handleAndRole: string;
  edgeOrLuckLabel: string;
  essenceOrHumanityLabel: string;
  initiativeLabel: string;
  ammoOrRamLabel: string;
  physicalMonitorHeading: string;
  stunMonitorHeading: string;
  woundPenaltyLabel: string;
  cyberwareHeading: string;
  cyberwareList: string[];
}

export interface CharacterSheetCyberpunkProps {
  labels: CharacterSheetCyberpunkLabels;
}

export function CharacterSheetCyberpunk({ labels }: CharacterSheetCyberpunkProps) {
  const [edge, setEdge] = useState(5);
  const [ammo, setAmmo] = useState(24);
  const [physDmg, setPhysDmg] = useState(3);
  const [stunDmg, setStunDmg] = useState(2);

  const woundPenalty = -(Math.floor(physDmg / 3) + Math.floor(stunDmg / 3));

  return (
    <Paper p={{ base: 'md', md: 'lg' }} radius="md" className="gts-companion-shell">
      <Stack gap="md">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Group gap="xs">
            <IconCpu size={18} className="gts-section-icon" />
            <Stack gap={2}>
              <Text className="gts-section-heading">{labels.title}</Text>
              <Text size="xs" className="gts-text-secondary">
                {labels.handleAndRole}
              </Text>
            </Stack>
          </Group>

          <Badge color={woundPenalty < 0 ? 'red' : 'teal'} variant="light">
            {labels.woundPenaltyLabel}: {woundPenalty}
          </Badge>
        </Group>

        <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
          <Paper p="sm" radius="md" className="gts-subcard">
            <Text size="11px" className="gts-text-muted">
              {labels.edgeOrLuckLabel}
            </Text>
            <Group justify="space-between" mt={4}>
              <Text fw={800} size="lg" className="gts-text-heading">
                {edge}
              </Text>
              <Group gap={2}>
                <Button
                  size="compact-xs"
                  variant="default"
                  onClick={() => setEdge((e) => Math.max(0, e - 1))}
                >
                  -
                </Button>
                <Button
                  size="compact-xs"
                  variant="default"
                  onClick={() => setEdge((e) => e + 1)}
                >
                  +
                </Button>
              </Group>
            </Group>
          </Paper>

          <Paper p="sm" radius="md" className="gts-subcard">
            <Text size="11px" className="gts-text-muted">
              {labels.essenceOrHumanityLabel}
            </Text>
            <Text fw={800} size="lg" className="gts-text-heading" mt={4}>
              3.4 / 6.0
            </Text>
          </Paper>

          <Paper p="sm" radius="md" className="gts-subcard">
            <Text size="11px" className="gts-text-muted">
              {labels.initiativeLabel}
            </Text>
            <Text fw={800} size="lg" className="gts-text-heading" mt={4}>
              11 + 3D6
            </Text>
          </Paper>

          <Paper p="sm" radius="md" className="gts-subcard">
            <Text size="11px" className="gts-text-muted">
              {labels.ammoOrRamLabel}
            </Text>
            <Group justify="space-between" mt={4}>
              <Text fw={800} size="lg" className="gts-text-heading">
                {ammo}
              </Text>
              <Group gap={2}>
                <Button
                  size="compact-xs"
                  variant="default"
                  onClick={() => setAmmo((a) => Math.max(0, a - 1))}
                >
                  -1
                </Button>
                <Button
                  size="compact-xs"
                  variant="default"
                  onClick={() => setAmmo(30)}
                >
                  30
                </Button>
              </Group>
            </Group>
          </Paper>
        </SimpleGrid>

        {/* Physical & Stun Condition Monitors */}
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          {[
            {
              heading: labels.physicalMonitorHeading,
              dmg: physDmg,
              setDmg: setPhysDmg,
              boxes: 10,
            },
            {
              heading: labels.stunMonitorHeading,
              dmg: stunDmg,
              setDmg: setStunDmg,
              boxes: 10,
            },
          ].map((mon) => (
            <Paper key={mon.heading} p="md" radius="md" className="gts-subcard">
              <Text size="xs" fw={700} className="gts-text-secondary" mb="xs">
                {mon.heading} ({mon.dmg}/{mon.boxes})
              </Text>
              <div className="gts-sheet-monitor-grid">
                {Array.from({ length: mon.boxes }).map((_, idx) => {
                  const boxNum = idx + 1;
                  const filled = boxNum <= mon.dmg;
                  return (
                    <div
                      key={boxNum}
                      role="button"
                      tabIndex={0}
                      className="gts-sheet-monitor-box"
                      data-filled={filled ? 'true' : undefined}
                      onClick={() => mon.setDmg(mon.dmg === boxNum ? boxNum - 1 : boxNum)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          mon.setDmg(mon.dmg === boxNum ? boxNum - 1 : boxNum);
                        }
                      }}
                    >
                      {boxNum % 3 === 0 ? `-${boxNum / 3}` : boxNum}
                    </div>
                  );
                })}
              </div>
            </Paper>
          ))}
        </SimpleGrid>

        {/* Cyberware Loadout */}
        <Paper p="md" radius="md" className="gts-subcard">
          <Group gap={6} mb="xs">
            <IconHeart size={15} className="gts-section-icon" />
            <Text size="xs" fw={700} className="gts-text-secondary">
              {labels.cyberwareHeading}
            </Text>
          </Group>
          <Group gap="xs" wrap="wrap">
            {labels.cyberwareList.map((cw) => (
              <Badge key={cw} size="sm" variant="outline" leftSection={<IconBolt size={11} />}>
                {cw}
              </Badge>
            ))}
          </Group>
        </Paper>
      </Stack>
    </Paper>
  );
}
