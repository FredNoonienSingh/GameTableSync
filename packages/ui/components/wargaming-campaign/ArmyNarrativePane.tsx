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
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core';
import { IconMapPin, IconPlus, IconTrash, IconVault } from '@tabler/icons-react';
import type {
  CampaignForceData,
  CampaignForceTerritory,
  CampaignForceVaultItem,
  WargamingCampaignStudioLabels,
} from './types';

export interface ArmyNarrativePaneProps {
  force: CampaignForceData;
  onChangeForce: (updater: (prev: CampaignForceData) => CampaignForceData) => void;
  labels: WargamingCampaignStudioLabels;
}

export function ArmyNarrativePane({
  force,
  onChangeForce,
  labels,
}: ArmyNarrativePaneProps) {
  const [vaultName, setVaultName] = useState('');
  const [vaultCategory, setVaultCategory] = useState('');
  const [vaultCost, setVaultCost] = useState<number>(1);

  const [terrName, setTerrName] = useState('');
  const [terrSector, setTerrSector] = useState('');
  const [terrBoon, setTerrBoon] = useState('');

  return (
    <Stack gap="md">
      {/* Crusade Relics / Path to Glory Artefacts / Armoury Vault */}
      <Paper p="sm" radius="md" className="gts-rpg-vital-card">
        <Stack gap="xs">
          <Group gap="xs">
            <IconVault size={16} className="gts-text-accent" />
            <Text size="sm" fw={800}>
              {labels.vaultHeading} ({force.vault.length})
            </Text>
          </Group>

          {force.vault.map((item) => (
            <Group
              key={item.id}
              justify="space-between"
              align="center"
              wrap="wrap"
              className="gts-rpg-list-row"
            >
              <Group gap="xs">
                {item.category && (
                  <Badge size="xs" variant="light" color="cyan">
                    {item.category}
                  </Badge>
                )}
                <Text size="xs" fw={800}>
                  {item.name}
                </Text>
                {item.cost > 0 && (
                  <Badge size="xs" variant="outline" color="yellow" ff="monospace">
                    {item.cost}
                  </Badge>
                )}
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

          <Divider />

          <Group gap="xs" wrap="wrap">
            <TextInput
              size="xs"
              placeholder={labels.vaultNamePlaceholder}
              value={vaultName}
              onChange={(e) => setVaultName(e.currentTarget.value)}
              className="gts-flex-1"
            />
            <TextInput
              size="xs"
              placeholder={labels.vaultCategoryPlaceholder}
              value={vaultCategory}
              onChange={(e) => setVaultCategory(e.currentTarget.value)}
              className="gts-rpg-role-input"
            />
            <NumberInput
              size="xs"
              min={0}
              max={100}
              value={vaultCost}
              onChange={(v) => setVaultCost(typeof v === 'number' ? v : 1)}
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
                  category: vaultCategory.trim(),
                  cost: vaultCost,
                };
                onChangeForce((prev) => ({ ...prev, vault: [...prev.vault, entry] }));
                setVaultName('');
                setVaultCategory('');
              }}
            >
              {labels.addVaultBtn}
            </Button>
          </Group>
        </Stack>
      </Paper>

      {/* Stronghold Upgrades & Strategic Hex / Sector Territories */}
      <Paper p="sm" radius="md" className="gts-rpg-vital-card">
        <Stack gap="xs">
          <Group gap="xs">
            <IconMapPin size={16} className="gts-text-accent" />
            <Text size="sm" fw={800}>
              {labels.territoriesHeading} ({force.territories.length})
            </Text>
          </Group>

          {force.territories.map((t) => (
            <Group
              key={t.id}
              justify="space-between"
              align="center"
              wrap="wrap"
              className="gts-rpg-list-row"
            >
              <Stack gap={2} className="gts-flex-1">
                <Group gap="xs">
                  <Text size="xs" fw={800}>
                    {t.name}
                  </Text>
                  {t.sectorType && (
                    <Badge size="xs" variant="outline" color="cyan">
                      {t.sectorType}
                    </Badge>
                  )}
                  <Badge size="xs" variant="light" color={t.controlled ? 'teal' : 'orange'}>
                    {t.controlled ? labels.controlledLabel : labels.contestedLabel}
                  </Badge>
                </Group>
                {t.boon && (
                  <Text size="xs" c="dimmed">
                    {t.boon}
                  </Text>
                )}
              </Stack>

              <Group gap="xs" wrap="nowrap">
                <Switch
                  size="xs"
                  checked={t.controlled}
                  onChange={(e) => {
                    const checked = e.currentTarget.checked;
                    onChangeForce((prev) => ({
                      ...prev,
                      territories: prev.territories.map((item) =>
                        item.id === t.id ? { ...item, controlled: checked } : item
                      ),
                    }));
                  }}
                />
                <ActionIcon
                  size="xs"
                  variant="subtle"
                  color="red"
                  onClick={() =>
                    onChangeForce((prev) => ({
                      ...prev,
                      territories: prev.territories.filter((item) => item.id !== t.id),
                    }))
                  }
                >
                  <IconTrash size={12} />
                </ActionIcon>
              </Group>
            </Group>
          ))}

          <Divider />

          <Group gap="xs" wrap="wrap">
            <TextInput
              size="xs"
              placeholder={labels.territoryNamePlaceholder}
              value={terrName}
              onChange={(e) => setTerrName(e.currentTarget.value)}
              className="gts-rpg-role-input"
            />
            <TextInput
              size="xs"
              placeholder={labels.territorySectorPlaceholder}
              value={terrSector}
              onChange={(e) => setTerrSector(e.currentTarget.value)}
              className="gts-rpg-num-md"
            />
            <TextInput
              size="xs"
              placeholder={labels.territoryBoonPlaceholder}
              value={terrBoon}
              onChange={(e) => setTerrBoon(e.currentTarget.value)}
              className="gts-flex-1"
            />
            <Button
              size="xs"
              variant="light"
              leftSection={<IconPlus size={13} />}
              onClick={() => {
                if (!terrName.trim()) return;
                const entry: CampaignForceTerritory = {
                  id: `t-${Date.now()}`,
                  name: terrName.trim(),
                  sectorType: terrSector.trim(),
                  boon: terrBoon.trim(),
                  controlled: true,
                };
                onChangeForce((prev) => ({
                  ...prev,
                  territories: [...prev.territories, entry],
                }));
                setTerrName('');
                setTerrSector('');
                setTerrBoon('');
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
