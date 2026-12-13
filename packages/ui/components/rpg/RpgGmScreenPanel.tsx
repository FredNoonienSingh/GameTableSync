'use client';

import React, { useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Menu,
  NumberInput,
  Paper,
  Progress,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import {
  IconArrowsSort,
  IconDice5,
  IconHeart,
  IconMinus,
  IconPlayerTrackNext,
  IconPlus,
  IconRefresh,
  IconShield,
  IconSword,
  IconTrash,
  IconUserCheck,
} from '@tabler/icons-react';
import type { UICampaignParticipant } from '../tournament/CampaignCard';
import { rollDie } from './diceEngine';
import type { SavedRpgCharacterSummary } from './types';

export interface GmEncounterCombatant {
  id: string;
  name: string;
  isPlayer: boolean;
  initiative: number;
  hpCurrent: number;
  hpMax: number;
  defense: number;
  conditions: string[];
}

export interface RpgGmScreenLabels {
  heading: string;
  partyHeading: string;
  linkCharacterLabel: string;
  linkCharacterPlaceholder: string;
  noLinkedCharacter: string;
  encounterHeading: string;
  roundLabel: string;
  loadPartyBtn: string;
  sortInitBtn: string;
  nextTurnBtn: string;
  resetEncounterBtn: string;
  addCombatantNamePlaceholder: string;
  addCombatantBtn: string;
  conditionsBtn: string;
  emptyEncounterHint: string;
}

export interface RpgGmScreenPanelProps {
  campaignSystem: string;
  participants: UICampaignParticipant[];
  canManage: boolean;
  isParticipant: boolean;
  myCharacters?: SavedRpgCharacterSummary[];
  myLinkedCharacterId?: string | null;
  onLinkMyCharacter?: (characterId: string | null) => Promise<void> | void;
  labels?: Partial<RpgGmScreenLabels>;
}

const DEFAULT_CONDITIONS = [
  'Poisoned',
  'Stunned',
  'Prone',
  'Blinded',
  'Frightened',
  'Concentrating',
  'Unconscious',
];

export function RpgGmScreenPanel({
  campaignSystem,
  participants,
  canManage,
  isParticipant,
  myCharacters = [],
  myLinkedCharacterId = null,
  onLinkMyCharacter,
  labels,
}: RpgGmScreenPanelProps) {
  const [combatants, setCombatants] = useState<GmEncounterCombatant[]>([]);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [roundNum, setRoundNum] = useState<number>(1);

  const [newName, setNewName] = useState('');
  const [newHp, setNewHp] = useState<number>(25);
  const [newDef, setNewDef] = useState<number>(14);
  const [newInit, setNewInit] = useState<number>(12);

  const l: RpgGmScreenLabels = {
    heading: labels?.heading || 'GM Screen & Party Overview',
    partyHeading: labels?.partyHeading || 'Party Vitals',
    linkCharacterLabel: labels?.linkCharacterLabel || 'My Linked Character',
    linkCharacterPlaceholder: labels?.linkCharacterPlaceholder || 'Select saved character...',
    noLinkedCharacter: labels?.noLinkedCharacter || 'No sheet linked yet',
    encounterHeading: labels?.encounterHeading || 'Initiative & Encounter Tracker',
    roundLabel: labels?.roundLabel || 'Round',
    loadPartyBtn: labels?.loadPartyBtn || 'Load Party',
    sortInitBtn: labels?.sortInitBtn || 'Sort',
    nextTurnBtn: labels?.nextTurnBtn || 'Next Turn',
    resetEncounterBtn: labels?.resetEncounterBtn || 'Reset',
    addCombatantNamePlaceholder: labels?.addCombatantNamePlaceholder || 'Monster / NPC name...',
    addCombatantBtn: labels?.addCombatantBtn || 'Add',
    conditionsBtn: labels?.conditionsBtn || 'Condition',
    emptyEncounterHint:
      labels?.emptyEncounterHint ||
      'Click "Load Party" or add monsters/NPCs below to start tracking combat initiative.',
  };

  const handleLoadParty = () => {
    const partyRows: GmEncounterCombatant[] = participants.map((p) => {
      const ch = p.character_summary;
      return {
        id: `pc-${p.id}`,
        name: ch ? `${ch.name} (${p.display_name})` : p.faction_or_character || p.display_name,
        isPlayer: true,
        initiative: rollDie(20),
        hpCurrent: ch?.hp_current ?? 20,
        hpMax: ch?.hp_max ?? 20,
        defense: ch?.defense_value ?? 12,
        conditions: [],
      };
    });
    setCombatants((prev) => {
      const nonPc = prev.filter((c) => !c.isPlayer);
      return [...partyRows, ...nonPc].sort((a, b) => b.initiative - a.initiative);
    });
    setActiveIndex(0);
    setRoundNum(1);
  };

  const handleAddCombatant = () => {
    if (!newName.trim()) return;
    const entry: GmEncounterCombatant = {
      id: `npc-${Date.now()}`,
      name: newName.trim(),
      isPlayer: false,
      initiative: newInit,
      hpCurrent: newHp,
      hpMax: newHp,
      defense: newDef,
      conditions: [],
    };
    setCombatants((prev) => [...prev, entry].sort((a, b) => b.initiative - a.initiative));
    setNewName('');
  };

  const handleNextTurn = () => {
    if (combatants.length === 0) return;
    if (activeIndex + 1 >= combatants.length) {
      setActiveIndex(0);
      setRoundNum((r) => r + 1);
    } else {
      setActiveIndex((idx) => idx + 1);
    }
  };

  const adjustCombatantHp = (id: string, delta: number) => {
    setCombatants((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, hpCurrent: Math.max(0, Math.min(c.hpMax + 50, c.hpCurrent + delta)) }
          : c
      )
    );
  };

  const toggleCondition = (id: string, cond: string) => {
    setCombatants((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const exists = c.conditions.includes(cond);
        return {
          ...c,
          conditions: exists
            ? c.conditions.filter((item) => item !== cond)
            : [...c.conditions, cond],
        };
      })
    );
  };

  const charOptions = myCharacters.map((c) => ({
    value: c.id,
    label: `${c.name} (${c.system} • ${c.subtitle || `Lv.${c.level}`})`,
  }));

  return (
    <Paper p="lg" radius="md" className="gts-panel-card">
      <Stack gap="md">
        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
          <Group gap="xs">
            <IconDice5 size={20} className="gts-text-accent" />
            <Title order={4}>{l.heading}</Title>
            <Badge size="xs" variant="light" color="brandBlue">
              {campaignSystem}
            </Badge>
          </Group>

          {isParticipant && onLinkMyCharacter && (
            <Select
              size="xs"
              placeholder={l.linkCharacterPlaceholder}
              leftSection={<IconUserCheck size={14} />}
              value={myLinkedCharacterId || null}
              onChange={(val) => onLinkMyCharacter(val)}
              data={charOptions}
              clearable
              className="gts-md-deckname-input"
            />
          )}
        </Group>

        {/* Party Vitals Overview */}
        <Stack gap="xs">
          <Text size="xs" fw={800} tt="uppercase" c="dimmed">
            {l.partyHeading} ({participants.length})
          </Text>

          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="sm">
            {participants.map((p) => {
              const ch = p.character_summary;
              const hpPct =
                ch && ch.hp_max > 0 ? Math.min(100, Math.round((ch.hp_current / ch.hp_max) * 100)) : 0;

              return (
                <Paper key={p.id} p="sm" radius="sm" className="gts-rpg-vital-card">
                  <Stack gap={6}>
                    <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
                      <Box className="gts-flex-1">
                        <Text size="sm" fw={700} lineClamp={1}>
                          {ch ? ch.name : p.faction_or_character || p.display_name}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {p.display_name}
                          {ch?.role_or_class ? ` • ${ch.role_or_class}` : ''}
                        </Text>
                      </Box>

                      {ch ? (
                        <Badge size="xs" variant="outline" color="cyan" ff="monospace">
                          {ch.defense_label} {ch.defense_value}
                        </Badge>
                      ) : (
                        <Badge size="xs" variant="light" color="gray">
                          {l.noLinkedCharacter}
                        </Badge>
                      )}
                    </Group>

                    {ch && (
                      <>
                        <Group justify="space-between" align="center">
                          <Group gap={4}>
                            <IconHeart size={12} className="gts-text-danger" />
                            <Text size="xs" ff="monospace" fw={700}>
                              {ch.hp_current} / {ch.hp_max}
                            </Text>
                          </Group>
                          <Text size="xs" c="dimmed" ff="monospace">
                            {ch.system === 'DSA 5' ? `${ch.level} AP` : `Lv.${ch.level}`}
                          </Text>
                        </Group>
                        <Progress
                          value={hpPct}
                          size="xs"
                          radius="xl"
                          color={hpPct > 50 ? 'teal' : hpPct > 25 ? 'yellow' : 'red'}
                        />
                        {ch.resources && ch.resources.length > 0 && (
                          <Group gap={4} wrap="wrap">
                            {ch.resources.map((r) => (
                              <Badge key={r.key} size="xs" variant="light" color="gray" ff="monospace">
                                {r.label}: {r.current}/{r.max}
                              </Badge>
                            ))}
                          </Group>
                        )}
                      </>
                    )}
                  </Stack>
                </Paper>
              );
            })}
          </SimpleGrid>
        </Stack>

        {/* GM Initiative & Encounter Tracker */}
        {canManage && (
          <>
            <Divider />

            <Stack gap="sm">
              <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                <Group gap="xs">
                  <IconSword size={16} className="gts-text-accent" />
                  <Text size="sm" fw={800}>
                    {l.encounterHeading}
                  </Text>
                  <Badge size="sm" variant="filled" color="brandBlue" ff="monospace">
                    {l.roundLabel} {roundNum}
                  </Badge>
                </Group>

                <Group gap="xs" wrap="wrap">
                  <Button
                    size="compact-xs"
                    variant="light"
                    color="cyan"
                    leftSection={<IconDice5 size={13} />}
                    onClick={handleLoadParty}
                  >
                    {l.loadPartyBtn}
                  </Button>
                  <Button
                    size="compact-xs"
                    variant="default"
                    leftSection={<IconArrowsSort size={13} />}
                    onClick={() =>
                      setCombatants((prev) => [...prev].sort((a, b) => b.initiative - a.initiative))
                    }
                    disabled={combatants.length === 0}
                  >
                    {l.sortInitBtn}
                  </Button>
                  <Button
                    size="compact-xs"
                    color="brandBlue"
                    leftSection={<IconPlayerTrackNext size={13} />}
                    onClick={handleNextTurn}
                    disabled={combatants.length === 0}
                  >
                    {l.nextTurnBtn}
                  </Button>
                  <ActionIcon
                    size="sm"
                    variant="subtle"
                    color="gray"
                    disabled={combatants.length === 0}
                    onClick={() => {
                      setCombatants([]);
                      setActiveIndex(0);
                      setRoundNum(1);
                    }}
                    aria-label={l.resetEncounterBtn}
                  >
                    <IconRefresh size={14} />
                  </ActionIcon>
                </Group>
              </Group>

              {/* Quick Add Monster / NPC Row */}
              <Group gap="xs" wrap="wrap">
                <TextInput
                  size="xs"
                  placeholder={l.addCombatantNamePlaceholder}
                  value={newName}
                  onChange={(e) => setNewName(e.currentTarget.value)}
                  className="gts-flex-1"
                />
                <NumberInput
                  size="xs"
                  prefix="HP "
                  min={1}
                  max={999}
                  value={newHp}
                  onChange={(v) => setNewHp(typeof v === 'number' ? v : 20)}
                  className="gts-rpg-num-sm"
                />
                <NumberInput
                  size="xs"
                  prefix="AC "
                  min={0}
                  max={50}
                  value={newDef}
                  onChange={(v) => setNewDef(typeof v === 'number' ? v : 12)}
                  className="gts-rpg-num-sm"
                />
                <Group gap={4} wrap="nowrap">
                  <NumberInput
                    size="xs"
                    prefix="Init "
                    min={-10}
                    max={50}
                    value={newInit}
                    onChange={(v) => setNewInit(typeof v === 'number' ? v : 10)}
                    className="gts-rpg-num-sm"
                  />
                  <ActionIcon
                    size="sm"
                    variant="light"
                    color="brandBlue"
                    onClick={() => setNewInit(rollDie(20))}
                    aria-label="Roll Initiative"
                  >
                    <IconDice5 size={14} />
                  </ActionIcon>
                </Group>
                <Button
                  size="xs"
                  variant="light"
                  leftSection={<IconPlus size={13} />}
                  onClick={handleAddCombatant}
                >
                  {l.addCombatantBtn}
                </Button>
              </Group>

              {/* Initiative List */}
              {combatants.length === 0 ? (
                <Text size="xs" c="dimmed">
                  {l.emptyEncounterHint}
                </Text>
              ) : (
                <Stack gap="xs">
                  {combatants.map((c, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <Paper
                        key={c.id}
                        p="xs"
                        radius="sm"
                        className={`gts-rpg-list-row ${isActive ? 'gts-rpg-turn-active' : ''}`}
                      >
                        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                          <Group gap="xs" wrap="wrap" className="gts-flex-1">
                            <Badge
                              size="sm"
                              variant={isActive ? 'filled' : 'light'}
                              color={isActive ? 'brandBlue' : 'gray'}
                              ff="monospace"
                            >
                              {c.initiative}
                            </Badge>
                            <Text size="sm" fw={700}>
                              {c.name}
                            </Text>
                            <Badge
                              size="xs"
                              variant="outline"
                              color={c.isPlayer ? 'teal' : 'orange'}
                            >
                              {c.isPlayer ? 'PC' : 'NPC'}
                            </Badge>
                            <Badge
                              size="xs"
                              variant="light"
                              color="gray"
                              leftSection={<IconShield size={10} />}
                              ff="monospace"
                            >
                              {c.defense}
                            </Badge>
                            {c.conditions.map((cond) => (
                              <Badge
                                key={cond}
                                size="xs"
                                variant="filled"
                                color="red"
                                className="gts-clickable-pill"
                                onClick={() => toggleCondition(c.id, cond)}
                              >
                                {cond} ×
                              </Badge>
                            ))}
                          </Group>

                          <Group gap={6} wrap="nowrap">
                            <ActionIcon
                              size="xs"
                              variant="default"
                              onClick={() => adjustCombatantHp(c.id, -1)}
                            >
                              <IconMinus size={11} />
                            </ActionIcon>
                            <Text size="xs" ff="monospace" fw={800}>
                              {c.hpCurrent}/{c.hpMax}
                            </Text>
                            <ActionIcon
                              size="xs"
                              variant="light"
                              color="teal"
                              onClick={() => adjustCombatantHp(c.id, 1)}
                            >
                              <IconPlus size={11} />
                            </ActionIcon>

                            <Menu shadow="md" width={160} position="bottom-end">
                              <Menu.Target>
                                <Button size="compact-xs" variant="subtle" color="gray">
                                  + {l.conditionsBtn}
                                </Button>
                              </Menu.Target>
                              <Menu.Dropdown>
                                {DEFAULT_CONDITIONS.map((cond) => (
                                  <Menu.Item
                                    key={cond}
                                    onClick={() => toggleCondition(c.id, cond)}
                                  >
                                    {cond}
                                  </Menu.Item>
                                ))}
                              </Menu.Dropdown>
                            </Menu>

                            <ActionIcon
                              size="xs"
                              variant="subtle"
                              color="red"
                              onClick={() =>
                                setCombatants((prev) => prev.filter((item) => item.id !== c.id))
                              }
                            >
                              <IconTrash size={12} />
                            </ActionIcon>
                          </Group>
                        </Group>
                      </Paper>
                    );
                  })}
                </Stack>
              )}
            </Stack>
          </>
        )}
      </Stack>
    </Paper>
  );
}
