'use client';

import React, { useState } from 'react';
import {
  ActionIcon,
  Badge,
  Button,
  Divider,
  Group,
  Paper,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import {
  IconCards,
  IconGitBranch,
  IconPlus,
  IconTrash,
  IconX,
} from '@tabler/icons-react';
import type {
  CampaignForceData,
  CampaignForceMissionNode,
  CampaignMissionOutcome,
  WargamingCampaignStudioLabels,
} from './types';

export interface MissionTreePaneProps {
  force: CampaignForceData;
  onChangeForce: (updater: (prev: CampaignForceData) => CampaignForceData) => void;
  labels: WargamingCampaignStudioLabels;
}

export function MissionTreePane({
  force,
  onChangeForce,
  labels,
}: MissionTreePaneProps) {
  const [mCode, setMCode] = useState('');
  const [mTitle, setMTitle] = useState('');
  const [mWinNext, setMWinNext] = useState('');
  const [mLossNext, setMLossNext] = useState('');
  const [mBonus, setMBonus] = useState('');
  const [cardName, setCardName] = useState('');

  return (
    <Stack gap="md">
      {/* Branching Operational Mission Tree */}
      <Paper p="sm" radius="md" className="gts-rpg-vital-card">
        <Stack gap="xs">
          <Group gap="xs">
            <IconGitBranch size={16} className="gts-text-accent" />
            <Text size="sm" fw={800}>
              {labels.missionTreeHeading} ({force.missionNodes.length})
            </Text>
          </Group>

          {force.missionNodes.map((node) => {
            const activeBranch =
              node.outcome === 'Win'
                ? node.winNextCode
                : node.outcome === 'Loss'
                  ? node.lossNextCode
                  : null;
            return (
              <Paper key={node.id} p="xs" radius="sm" className="gts-rpg-list-row">
                <Stack gap={6}>
                  <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                    <Group gap="xs" wrap="wrap">
                      <Badge size="xs" variant="filled" color="brandBlue" ff="monospace">
                        {node.code}
                      </Badge>
                      <Text size="xs" fw={800}>
                        {node.title}
                      </Text>
                      {node.winNextCode && (
                        <Badge size="xs" variant="light" color="teal" ff="monospace">
                          {labels.missionOutcomeLabels.Win} → {node.winNextCode}
                        </Badge>
                      )}
                      {node.lossNextCode && (
                        <Badge size="xs" variant="light" color="orange" ff="monospace">
                          {labels.missionOutcomeLabels.Loss} → {node.lossNextCode}
                        </Badge>
                      )}
                      {activeBranch && (
                        <Badge size="xs" variant="outline" color="cyan" ff="monospace">
                          → {activeBranch}
                        </Badge>
                      )}
                    </Group>

                    <Group gap="xs" wrap="nowrap">
                      <SegmentedControl
                        size="xs"
                        value={node.outcome}
                        onChange={(val) =>
                          onChangeForce((prev) => ({
                            ...prev,
                            missionNodes: prev.missionNodes.map((n) =>
                              n.id === node.id
                                ? { ...n, outcome: val as CampaignMissionOutcome }
                                : n
                            ),
                          }))
                        }
                        data={[
                          { value: 'Pending', label: labels.missionOutcomeLabels.Pending },
                          { value: 'Win', label: labels.missionOutcomeLabels.Win },
                          { value: 'Loss', label: labels.missionOutcomeLabels.Loss },
                        ]}
                      />
                      <ActionIcon
                        size="xs"
                        variant="subtle"
                        color="red"
                        onClick={() =>
                          onChangeForce((prev) => ({
                            ...prev,
                            missionNodes: prev.missionNodes.filter((n) => n.id !== node.id),
                          }))
                        }
                      >
                        <IconTrash size={12} />
                      </ActionIcon>
                    </Group>
                  </Group>

                  {node.bonus && (
                    <Text size="xs" c="dimmed">
                      {node.bonus}
                    </Text>
                  )}
                </Stack>
              </Paper>
            );
          })}

          <Divider />

          <Group gap="xs" wrap="wrap">
            <TextInput
              size="xs"
              placeholder={labels.missionCodePlaceholder}
              value={mCode}
              onChange={(e) => setMCode(e.currentTarget.value)}
              className="gts-rpg-num-sm"
            />
            <TextInput
              size="xs"
              placeholder={labels.missionTitlePlaceholder}
              value={mTitle}
              onChange={(e) => setMTitle(e.currentTarget.value)}
              className="gts-flex-1"
            />
            <TextInput
              size="xs"
              placeholder={labels.missionWinNextPlaceholder}
              value={mWinNext}
              onChange={(e) => setMWinNext(e.currentTarget.value)}
              className="gts-rpg-num-sm"
            />
            <TextInput
              size="xs"
              placeholder={labels.missionLossNextPlaceholder}
              value={mLossNext}
              onChange={(e) => setMLossNext(e.currentTarget.value)}
              className="gts-rpg-num-sm"
            />
            <TextInput
              size="xs"
              placeholder={labels.missionBonusPlaceholder}
              value={mBonus}
              onChange={(e) => setMBonus(e.currentTarget.value)}
              className="gts-rpg-role-input"
            />
            <Button
              size="xs"
              variant="light"
              leftSection={<IconPlus size={13} />}
              onClick={() => {
                if (!mTitle.trim()) return;
                const entry: CampaignForceMissionNode = {
                  id: `m-${Date.now()}`,
                  code: mCode.trim() || `M${force.missionNodes.length + 1}`,
                  title: mTitle.trim(),
                  outcome: 'Pending',
                  winNextCode: mWinNext.trim(),
                  lossNextCode: mLossNext.trim(),
                  bonus: mBonus.trim(),
                };
                onChangeForce((prev) => ({
                  ...prev,
                  missionNodes: [...prev.missionNodes, entry],
                }));
                setMCode('');
                setMTitle('');
                setMWinNext('');
                setMLossNext('');
                setMBonus('');
              }}
            >
              {labels.addMissionNodeBtn}
            </Button>
          </Group>
        </Stack>
      </Paper>

      {/* Campaign Upgrades / Team Tactic Cards / Off-Table Support Deck */}
      <Paper p="sm" radius="md" className="gts-rpg-vital-card">
        <Stack gap="xs">
          <Group gap="xs">
            <IconCards size={16} className="gts-text-accent" />
            <Text size="sm" fw={800}>
              {labels.tacticCardsHeading} ({force.tacticCards.length})
            </Text>
          </Group>

          <Group gap={6} wrap="wrap">
            {force.tacticCards.map((card, idx) => (
              <Badge
                key={`${card}-${idx}`}
                size="sm"
                variant="light"
                color="cyan"
                rightSection={
                  <IconX
                    size={11}
                    className="gts-clickable-pill"
                    onClick={() =>
                      onChangeForce((prev) => ({
                        ...prev,
                        tacticCards: prev.tacticCards.filter((_, i) => i !== idx),
                      }))
                    }
                  />
                }
              >
                {card}
              </Badge>
            ))}
          </Group>

          <Group gap="xs" wrap="wrap">
            <TextInput
              size="xs"
              placeholder={labels.tacticCardPlaceholder}
              value={cardName}
              onChange={(e) => setCardName(e.currentTarget.value)}
              className="gts-flex-1"
            />
            <Button
              size="xs"
              variant="light"
              leftSection={<IconPlus size={13} />}
              onClick={() => {
                if (!cardName.trim()) return;
                onChangeForce((prev) => ({
                  ...prev,
                  tacticCards: [...prev.tacticCards, cardName.trim()],
                }));
                setCardName('');
              }}
            >
              {labels.addTacticCardBtn}
            </Button>
          </Group>
        </Stack>
      </Paper>
    </Stack>
  );
}
