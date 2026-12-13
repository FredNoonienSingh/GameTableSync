'use client';

import React, { useState } from 'react';
import {
  Badge,
  Button,
  Group,
  Paper,
  Progress,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import { IconEye } from '@tabler/icons-react';

export interface CharacterSheetCocLabels {
  title: string;
  investigatorName: string;
  occupation: string;
  sanityLabel: string;
  luckLabel: string;
  hpLabel: string;
  mpLabel: string;
  majorWoundBadge: string;
  madnessBadge: string;
  colSkill: string;
  colRegular: string;
  colHard: string;
  colExtreme: string;
  rollD100Btn: string;
  skills: { name: string; value: number }[];
}

export interface CharacterSheetCocProps {
  labels: CharacterSheetCocLabels;
}

export function CharacterSheetCoc({ labels }: CharacterSheetCocProps) {
  const [sanity, setSanity] = useState(58);
  const [luck, setLuck] = useState(65);
  const [hp, setHp] = useState(11);
  const [mp, setMp] = useState(13);
  const [majorWound, setMajorWound] = useState(false);
  const [madness, setMadness] = useState(false);
  const [lastD100, setLastD100] = useState<string | null>(null);

  const rollPercentile = (skillName: string, target: number) => {
    const roll = Math.floor(Math.random() * 100) + 1;
    let tier = 'Fail';
    if (roll <= Math.floor(target / 5)) tier = 'Extreme (1/5)';
    else if (roll <= Math.floor(target / 2)) tier = 'Hard (1/2)';
    else if (roll <= target) tier = 'Regular';
    setLastD100(`${skillName}: ${roll} / ${target} (${tier})`);
  };

  return (
    <Paper p={{ base: 'md', md: 'lg' }} radius="md" className="gts-companion-shell">
      <Stack gap="md">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Group gap="xs">
            <IconEye size={18} className="gts-section-icon" />
            <Stack gap={2}>
              <Text className="gts-section-heading">{labels.title}</Text>
              <Text size="xs" className="gts-text-secondary">
                {labels.investigatorName} • {labels.occupation}
              </Text>
            </Stack>
          </Group>

          <Group gap="xs" wrap="wrap">
            {lastD100 && (
              <Badge color="cyan" variant="light">
                {lastD100}
              </Badge>
            )}
            <Badge
              variant={majorWound ? 'filled' : 'outline'}
              color="red"
              className="gts-clickable"
              onClick={() => setMajorWound((v) => !v)}
            >
              {labels.majorWoundBadge}
            </Badge>
            <Badge
              variant={madness ? 'filled' : 'outline'}
              color="grape"
              className="gts-clickable"
              onClick={() => setMadness((v) => !v)}
            >
              {labels.madnessBadge}
            </Badge>
          </Group>
        </Group>

        <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
          {[
            { label: labels.sanityLabel, val: sanity, setVal: setSanity, max: 99 },
            { label: labels.luckLabel, val: luck, setVal: setLuck, max: 99 },
            { label: labels.hpLabel, val: hp, setVal: setHp, max: 14 },
            { label: labels.mpLabel, val: mp, setVal: setMp, max: 16 },
          ].map((pool) => (
            <Paper key={pool.label} p="sm" radius="md" className="gts-subcard">
              <Group justify="space-between" mb={4}>
                <Text size="11px" className="gts-text-muted">
                  {pool.label}
                </Text>
                <Text size="sm" fw={800} className="gts-text-heading">
                  {pool.val}
                </Text>
              </Group>
              <Progress value={Math.round((pool.val / pool.max) * 100)} size="xs" mb={6} />
              <Group gap={4}>
                <Button
                  size="compact-xs"
                  variant="default"
                  onClick={() => pool.setVal((v) => Math.max(0, v - 1))}
                >
                  -1
                </Button>
                <Button
                  size="compact-xs"
                  variant="default"
                  onClick={() => pool.setVal((v) => Math.min(pool.max, v + 1))}
                >
                  +1
                </Button>
              </Group>
            </Paper>
          ))}
        </SimpleGrid>

        <Table.ScrollContainer minWidth={440}>
          <Table highlightOnHover verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{labels.colSkill}</Table.Th>
                <Table.Th>{labels.colRegular}</Table.Th>
                <Table.Th>{labels.colHard}</Table.Th>
                <Table.Th>{labels.colExtreme}</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {labels.skills.map((sk) => (
                <Table.Tr key={sk.name}>
                  <Table.Td>
                    <Text size="xs" fw={700} className="gts-text-heading">
                      {sk.name}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="xs">{sk.value}%</Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="xs" className="gts-text-secondary">
                      {Math.floor(sk.value / 2)}%
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="xs" className="gts-text-muted">
                      {Math.floor(sk.value / 5)}%
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Button
                      size="compact-xs"
                      variant="light"
                      onClick={() => rollPercentile(sk.name, sk.value)}
                    >
                      {labels.rollD100Btn}
                    </Button>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Stack>
    </Paper>
  );
}
