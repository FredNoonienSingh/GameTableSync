'use client';

import React, { useState } from 'react';
import {
  ActionIcon,
  Badge,
  Button,
  Divider,
  Group,
  NumberInput,
  Paper,
  Progress,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core';
import {
  IconAward,
  IconFirstAidKit,
  IconMapPin,
  IconPlus,
  IconTrash,
  IconVault,
} from '@tabler/icons-react';
import type {
  CampaignForceData,
  CampaignForceTerritory,
  CampaignForceUnit,
  CampaignForceVaultItem,
  WargamingCampaignStudioLabels,
  WargamingForceSystemId,
} from './types';

export interface SkirmishLeaguePaneProps {
  system: WargamingForceSystemId;
  force: CampaignForceData;
  onChangeForce: (updater: (prev: CampaignForceData) => CampaignForceData) => void;
  onAwardSpp?: (unit: CampaignForceUnit, amount: number, reason: string) => void;
  labels: WargamingCampaignStudioLabels;
}

export function SkirmishLeaguePane({
  system,
  force,
  onChangeForce,
  onAwardSpp,
  labels,
}: SkirmishLeaguePaneProps) {
  const [vaultName, setVaultName] = useState('');
  const [vaultCost, setVaultCost] = useState<number>(2);
  const [assetName, setAssetName] = useState('');
  const [assetBoon, setAssetBoon] = useState('');

  if (system === 'Blood Bowl') {
    const activePlayers = force.units.filter((u) => u.status === 'Active');
    return (
      <Stack gap="md">
        <Paper p="sm" radius="md" className="gts-rpg-vital-card">
          <Stack gap="sm">
            <Text size="sm" fw={800}>
              {labels.bbStaffHeading}
            </Text>
            <SimpleGrid cols={{ base: 1, sm: 2, md: 5 }} spacing="sm">
              <NumberInput
                size="xs"
                label={labels.bbRerollsLabel}
                min={0}
                max={8}
                value={force.staff.rerolls}
                onChange={(v) =>
                  onChangeForce((prev) => ({
                    ...prev,
                    staff: { ...prev.staff, rerolls: typeof v === 'number' ? v : 0 },
                  }))
                }
              />
              <NumberInput
                size="xs"
                label={labels.bbFansLabel}
                min={1}
                max={12}
                value={force.staff.dedicatedFans}
                onChange={(v) => {
                  const num = typeof v === 'number' ? v : 1;
                  onChangeForce((prev) => ({
                    ...prev,
                    reputation: num,
                    staff: { ...prev.staff, dedicatedFans: num },
                  }));
                }}
              />
              <NumberInput
                size="xs"
                label={labels.bbCoachesLabel}
                min={0}
                max={6}
                value={force.staff.assistantCoaches}
                onChange={(v) =>
                  onChangeForce((prev) => ({
                    ...prev,
                    staff: { ...prev.staff, assistantCoaches: typeof v === 'number' ? v : 0 },
                  }))
                }
              />
              <NumberInput
                size="xs"
                label={labels.bbCheerleadersLabel}
                min={0}
                max={12}
                value={force.staff.cheerleaders}
                onChange={(v) =>
                  onChangeForce((prev) => ({
                    ...prev,
                    staff: { ...prev.staff, cheerleaders: typeof v === 'number' ? v : 0 },
                  }))
                }
              />
              <Group align="flex-end" pb={4}>
                <Switch
                  size="sm"
                  label={labels.bbApothecaryLabel}
                  checked={force.staff.apothecary}
                  onChange={(e) => {
                    const checked = e.currentTarget.checked;
                    onChangeForce((prev) => ({
                      ...prev,
                      staff: { ...prev.staff, apothecary: checked },
                    }));
                  }}
                />
              </Group>
            </SimpleGrid>
          </Stack>
        </Paper>

        <Paper p="sm" radius="md" className="gts-rpg-vital-card">
          <Stack gap="sm">
            <Group gap="xs">
              <IconAward size={16} className="gts-text-accent" />
              <Text size="sm" fw={800}>
                {labels.bbSppQuickHeading}
              </Text>
            </Group>

            {activePlayers.map((u) => (
              <Group
                key={u.id}
                justify="space-between"
                align="center"
                wrap="wrap"
                gap="xs"
                className="gts-rpg-list-row"
              >
                <Group gap="xs">
                  <Text size="xs" fw={800}>
                    {u.name}
                  </Text>
                  <Badge size="xs" variant="outline" color="gray">
                    {u.role}
                  </Badge>
                  <Badge size="xs" variant="light" color="brandBlue" ff="monospace">
                    {u.xp} SPP
                  </Badge>
                </Group>

                <Group gap={4} wrap="wrap">
                  <Button
                    size="compact-xs"
                    variant="light"
                    color="teal"
                    onClick={() => onAwardSpp?.(u, 3, labels.bbTdBtn)}
                  >
                    {labels.bbTdBtn} (+3)
                  </Button>
                  <Button
                    size="compact-xs"
                    variant="light"
                    color="red"
                    onClick={() => onAwardSpp?.(u, 2, labels.bbCasBtn)}
                  >
                    {labels.bbCasBtn} (+2)
                  </Button>
                  <Button
                    size="compact-xs"
                    variant="light"
                    color="cyan"
                    onClick={() => onAwardSpp?.(u, 1, labels.bbCompBtn)}
                  >
                    {labels.bbCompBtn} (+1)
                  </Button>
                  <Button
                    size="compact-xs"
                    variant="light"
                    color="grape"
                    onClick={() => onAwardSpp?.(u, 2, labels.bbIntBtn)}
                  >
                    {labels.bbIntBtn} (+2)
                  </Button>
                  <Button
                    size="compact-xs"
                    variant="filled"
                    color="yellow"
                    onClick={() => onAwardSpp?.(u, 4, labels.bbMvpBtn)}
                  >
                    {labels.bbMvpBtn} (+4)
                  </Button>
                </Group>
              </Group>
            ))}
          </Stack>
        </Paper>
      </Stack>
    );
  }

  // Kill Team Spec Ops (Active Spec Op + Rare Equipment Stash + Base of Operations Strategic Assets)
  const specPct =
    force.staff.specOpMax > 0
      ? Math.min(100, Math.round((force.staff.specOpProgress / force.staff.specOpMax) * 100))
      : 0;

  return (
    <Stack gap="md">
      <Paper p="sm" radius="md" className="gts-rpg-vital-card">
        <Stack gap="xs">
          <Group justify="space-between" align="center" wrap="wrap" gap="xs">
            <Group gap="xs">
              <IconFirstAidKit size={16} className="gts-text-accent" />
              <Text size="sm" fw={800}>
                {labels.ktSpecOpHeading}
              </Text>
            </Group>
            <Group gap="xs" wrap="nowrap">
              <NumberInput
                size="xs"
                min={0}
                max={20}
                value={force.staff.specOpProgress}
                onChange={(v) =>
                  onChangeForce((prev) => ({
                    ...prev,
                    staff: { ...prev.staff, specOpProgress: typeof v === 'number' ? v : 0 },
                  }))
                }
                className="gts-rpg-num-sm"
              />
              <Text size="xs" c="dimmed">
                /
              </Text>
              <NumberInput
                size="xs"
                min={1}
                max={20}
                value={force.staff.specOpMax}
                onChange={(v) =>
                  onChangeForce((prev) => ({
                    ...prev,
                    staff: { ...prev.staff, specOpMax: typeof v === 'number' ? v : 5 },
                  }))
                }
                className="gts-rpg-num-sm"
              />
            </Group>
          </Group>

          <TextInput
            size="xs"
            placeholder={labels.ktSpecOpPlaceholder}
            value={force.staff.activeSpecOp}
            onChange={(e) => {
              const val = e.currentTarget.value;
              onChangeForce((prev) => ({
                ...prev,
                staff: { ...prev.staff, activeSpecOp: val },
              }));
            }}
          />

          <Progress value={specPct} size="sm" radius="xl" color="teal" />
        </Stack>
      </Paper>

      {/* Rare Equipment Stash */}
      <Paper p="sm" radius="md" className="gts-rpg-vital-card">
        <Stack gap="xs">
          <Group gap="xs">
            <IconVault size={16} className="gts-text-accent" />
            <Text size="sm" fw={800}>
              {labels.vaultHeading}
            </Text>
          </Group>

          {force.vault.map((item) => (
            <Group
              key={item.id}
              justify="space-between"
              align="center"
              className="gts-rpg-list-row"
            >
              <Group gap="xs">
                <Text size="xs" fw={700}>
                  {item.name}
                </Text>
                <Badge size="xs" variant="light" color="yellow" ff="monospace">
                  {item.cost} EP
                </Badge>
              </Group>
              <ActionIcon
                size="xs"
                variant="subtle"
                color="red"
                onClick={() =>
                  onChangeForce((prev) => ({
                    ...prev,
                    vault: prev.vault.filter((v) => v.id !== item.id),
                  }))
                }
              >
                <IconTrash size={12} />
              </ActionIcon>
            </Group>
          ))}

          <Group gap="xs" wrap="wrap">
            <TextInput
              size="xs"
              placeholder={labels.vaultNamePlaceholder}
              value={vaultName}
              onChange={(e) => setVaultName(e.currentTarget.value)}
              className="gts-flex-1"
            />
            <NumberInput
              size="xs"
              suffix=" EP"
              min={0}
              max={10}
              value={vaultCost}
              onChange={(v) => setVaultCost(typeof v === 'number' ? v : 2)}
              className="gts-rpg-num-sm"
            />
            <Button
              size="xs"
              variant="light"
              leftSection={<IconPlus size={13} />}
              onClick={() => {
                if (!vaultName.trim()) return;
                const entry: CampaignForceVaultItem = {
                  id: `v-${Date.now()}`,
                  name: vaultName.trim(),
                  category: 'Rare Equipment',
                  cost: vaultCost,
                };
                onChangeForce((prev) => ({ ...prev, vault: [...prev.vault, entry] }));
                setVaultName('');
              }}
            >
              {labels.addVaultBtn}
            </Button>
          </Group>
        </Stack>
      </Paper>

      {/* Base of Operations & Strategic Assets */}
      <Paper p="sm" radius="md" className="gts-rpg-vital-card">
        <Stack gap="xs">
          <Group gap="xs">
            <IconMapPin size={16} className="gts-text-accent" />
            <Text size="sm" fw={800}>
              {labels.ktBaseHeading}
            </Text>
          </Group>

          {force.territories.map((t) => (
            <Group
              key={t.id}
              justify="space-between"
              align="center"
              className="gts-rpg-list-row"
            >
              <Stack gap={2} className="gts-flex-1">
                <Text size="xs" fw={800}>
                  {t.name}
                </Text>
                {t.boon && (
                  <Text size="xs" c="dimmed">
                    {t.boon}
                  </Text>
                )}
              </Stack>
              <ActionIcon
                size="xs"
                variant="subtle"
                color="red"
                onClick={() =>
                  onChangeForce((prev) => ({
                    ...prev,
                    territories: prev.territories.filter((x) => x.id !== t.id),
                  }))
                }
              >
                <IconTrash size={12} />
              </ActionIcon>
            </Group>
          ))}

          <Divider />

          <Group gap="xs" wrap="wrap">
            <TextInput
              size="xs"
              placeholder={labels.territoryNamePlaceholder}
              value={assetName}
              onChange={(e) => setAssetName(e.currentTarget.value)}
              className="gts-rpg-role-input"
            />
            <TextInput
              size="xs"
              placeholder={labels.territoryBoonPlaceholder}
              value={assetBoon}
              onChange={(e) => setAssetBoon(e.currentTarget.value)}
              className="gts-flex-1"
            />
            <Button
              size="xs"
              variant="light"
              leftSection={<IconPlus size={13} />}
              onClick={() => {
                if (!assetName.trim()) return;
                const entry: CampaignForceTerritory = {
                  id: `t-${Date.now()}`,
                  name: assetName.trim(),
                  sectorType: 'Strategic Asset',
                  boon: assetBoon.trim(),
                  controlled: true,
                };
                onChangeForce((prev) => ({
                  ...prev,
                  territories: [...prev.territories, entry],
                }));
                setAssetName('');
                setAssetBoon('');
              }}
            >
              {labels.addTerritoryBtn}
            </Button>
          </Group>
        </Stack>
      </Paper>
    </Stack>
  );
}
