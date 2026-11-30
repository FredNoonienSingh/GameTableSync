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
import { IconShield } from '@tabler/icons-react';

export interface CharacterSheetDsaLabels {
  title: string;
  heroName: string;
  profession: string;
  lepLabel: string;
  aspLabel: string;
  kapLabel: string;
  schipLabel: string;
  painLevelLabel: string;
  talentsHeading: string;
  roll3d20Btn: string;
  attributes: { key: string; value: number }[];
  talents: { name: string; checks: [string, string, string]; fw: number }[];
}

export interface CharacterSheetDsaProps {
  labels: CharacterSheetDsaLabels;
}

export function CharacterSheetDsa({ labels }: CharacterSheetDsaProps) {
  const [lep, setLep] = useState(32);
  const [asp, setAsp] = useState(28);
  const [kap, setKap] = useState(0);
  const [schip, setSchip] = useState(3);
  const [pain, setPain] = useState(0);
  const [probeResult, setProbeResult] = useState<string | null>(null);

  const attrMap = Object.fromEntries(labels.attributes.map((a) => [a.key, a.value]));

  const roll3d20 = (talent: { name: string; checks: [string, string, string]; fw: number }) => {
    const rolls = [
      Math.floor(Math.random() * 20) + 1,
      Math.floor(Math.random() * 20) + 1,
      Math.floor(Math.random() * 20) + 1,
    ];
    let remainingFw = talent.fw;
    talent.checks.forEach((attrKey, idx) => {
      const target = (attrMap[attrKey] || 12) - pain;
      if (rolls[idx] > target) {
        remainingFw -= rolls[idx] - target;
      }
    });
    const qs = remainingFw < 0 ? 0 : Math.min(6, Math.max(1, Math.ceil(remainingFw / 3)));
    setProbeResult(
      `${talent.name}: [${rolls.join(', ')}] • FW ${remainingFw} → ${qs > 0 ? `QS ${qs}` : 'Miss'}`
    );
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
                {labels.heroName} • {labels.profession}
              </Text>
            </Stack>
          </Group>

          {probeResult && (
            <Badge color="cyan" variant="light">
              {probeResult}
            </Badge>
          )}
        </Group>

        {/* 8 DSA Attributes: MU KL IN CH FF GE KO KK */}
        <SimpleGrid cols={{ base: 4, sm: 8 }} spacing="xs">
          {labels.attributes.map((attr) => (
            <div key={attr.key} className="gts-sheet-ability-box">
              <Text size="11px" fw={700} className="gts-text-muted">
                {attr.key}
              </Text>
              <div className="gts-sheet-ability-mod">{attr.value}</div>
            </div>
          ))}
        </SimpleGrid>

        {/* LeP / AsP / KaP / Schip / Pain I-IV */}
        <SimpleGrid cols={{ base: 2, sm: 5 }} spacing="xs">
          {[
            { label: labels.lepLabel, val: lep, setVal: setLep },
            { label: labels.aspLabel, val: asp, setVal: setAsp },
            { label: labels.kapLabel, val: kap, setVal: setKap },
            { label: labels.schipLabel, val: schip, setVal: setSchip },
            { label: `${labels.painLevelLabel} (0-4)`, val: pain, setVal: setPain },
          ].map((p) => (
            <Paper key={p.label} p="xs" radius="md" className="gts-subcard">
              <Text size="11px" className="gts-text-muted">
                {p.label}
              </Text>
              <Group justify="space-between" align="center" mt={4}>
                <Text fw={800} size="md" className="gts-text-heading">
                  {p.val}
                </Text>
                <Group gap={2}>
                  <Button
                    size="compact-xs"
                    variant="default"
                    onClick={() => p.setVal((v) => Math.max(0, v - 1))}
                  >
                    -
                  </Button>
                  <Button
                    size="compact-xs"
                    variant="default"
                    onClick={() => p.setVal((v) => v + 1)}
                  >
                    +
                  </Button>
                </Group>
              </Group>
            </Paper>
          ))}
        </SimpleGrid>

        {/* 3d20 Talents */}
        <Paper p="md" radius="md" className="gts-subcard">
          <Text size="xs" fw={700} className="gts-text-secondary" mb="xs">
            {labels.talentsHeading}
          </Text>
          <Stack gap={6}>
            {labels.talents.map((tal) => (
              <Group key={tal.name} justify="space-between" wrap="wrap" gap="xs">
                <Group gap="xs">
                  <Text size="xs" fw={700} className="gts-text-heading">
                    {tal.name}
                  </Text>
                  <Badge size="xs" variant="outline">
                    {tal.checks.join('/')}
                  </Badge>
                  <Badge size="xs" variant="light">
                    FW {tal.fw}
                  </Badge>
                </Group>
                <Button size="compact-xs" variant="light" onClick={() => roll3d20(tal)}>
                  {labels.roll3d20Btn}
                </Button>
              </Group>
            ))}
          </Stack>
        </Paper>
      </Stack>
    </Paper>
  );
}
