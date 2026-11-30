'use client';

import React, { useEffect, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Button,
  Divider,
  Group,
  NumberInput,
  Paper,
  Progress,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconAward,
  IconCheck,
  IconCoins,
  IconCompass,
  IconDeviceFloppy,
  IconGitBranch,
  IconMapPin,
  IconMinus,
  IconPlus,
  IconTrash,
  IconTrophy,
} from '@tabler/icons-react';
import { CampaignArchetype } from '../types';
import type { UICampaignParticipant } from './CampaignCard';

export interface CampaignArchetypeLabels {
  heading: string;
  saveBoardBtn: string;
  savingBoardBtn: string;
  archetypeNames: Record<CampaignArchetype, string>;
  // Archetype A: Skirmish & Sports Leagues
  phaseLabel: string;
  syncPlayersBtn: string;
  winsShort: string;
  drawsShort: string;
  lossesShort: string;
  turfOrTdShort: string;
  pointsShort: string;
  // Archetype B: Army Narrative & Map
  supplyCapLabel: string;
  sectorNamePlaceholder: string;
  controllerPlaceholder: string;
  boonPlaceholder: string;
  addSectorBtn: string;
  contestedBadge: string;
  securedBadge: string;
  // Archetype C: Mission Tree
  nodeCodePlaceholder: string;
  nodeTitlePlaceholder: string;
  winNextPlaceholder: string;
  lossNextPlaceholder: string;
  winnerBonusPlaceholder: string;
  addNodeBtn: string;
  // Archetype D: Heroic Level RPG
  partyLevelLabel: string;
  partyGoldLabel: string;
  bastionPlaceholder: string;
  questTitlePlaceholder: string;
  questRewardPlaceholder: string;
  addQuestBtn: string;
  completedBadge: string;
  activeBadge: string;
  // Archetype E: Skill / Investigation / Gig RPG
  threatClockLabel: string;
  threatNamePlaceholder: string;
  leadTitlePlaceholder: string;
  leadDetailPlaceholder: string;
  addLeadBtn: string;
  emptyBoardHint: string;
}

export interface CampaignArchetypePanelProps {
  category: string;
  system: string;
  archetype?: string;
  archetypeState?: Record<string, any>;
  participants: UICampaignParticipant[];
  canManage: boolean;
  onSaveArchetypeState?: (payload: {
    archetype: CampaignArchetype;
    state_data: Record<string, any>;
  }) => Promise<boolean>;
  labels?: Partial<CampaignArchetypeLabels>;
}

export function inferClientCampaignArchetype(category: string, system: string): CampaignArchetype {
  const s = (system || '').toLowerCase();
  const cat = (category || '').toLowerCase();
  if (
    cat === 'rpg' ||
    s.includes('d&d') ||
    s.includes('dungeons') ||
    s.includes('pathfinder') ||
    s.includes('cthulhu') ||
    s.includes('schwarze auge') ||
    s.includes('dsa') ||
    s.includes('shadowrun') ||
    s.includes('cyberpunk')
  ) {
    if (
      s.includes('cthulhu') ||
      s.includes('schwarze auge') ||
      s.includes('dsa') ||
      s.includes('shadowrun') ||
      s.includes('cyberpunk')
    ) {
      return CampaignArchetype.RPG_SKILL_GIG;
    }
    return CampaignArchetype.RPG_HEROIC_LEVEL;
  }
  if (s.includes('necromunda') || s.includes('blood bowl') || s.includes('kill team')) {
    return CampaignArchetype.SKIRMISH_LEAGUE;
  }
  if (s.includes('bolt action') || s.includes('legion') || s.includes('crisis') || s.includes('marvel')) {
    return CampaignArchetype.MISSION_TREE;
  }
  return CampaignArchetype.ARMY_NARRATIVE;
}

const ALL_ARCHETYPES: CampaignArchetype[] = [
  CampaignArchetype.SKIRMISH_LEAGUE,
  CampaignArchetype.ARMY_NARRATIVE,
  CampaignArchetype.MISSION_TREE,
  CampaignArchetype.RPG_HEROIC_LEVEL,
  CampaignArchetype.RPG_SKILL_GIG,
];

export function CampaignArchetypePanel({
  category,
  system,
  archetype,
  archetypeState,
  participants,
  canManage,
  onSaveArchetypeState,
  labels,
}: CampaignArchetypePanelProps) {
  const resolvedArch = ALL_ARCHETYPES.includes(archetype as CampaignArchetype)
    ? (archetype as CampaignArchetype)
    : inferClientCampaignArchetype(category, system);

  const [activeArch, setActiveArch] = useState<CampaignArchetype>(resolvedArch);
  const [board, setBoard] = useState<Record<string, any>>(archetypeState || {});
  const [saving, setSaving] = useState(false);

  // Quick add inputs
  const [f1, setF1] = useState('');
  const [f2, setF2] = useState('');
  const [f3, setF3] = useState('');
  const [f4, setF4] = useState('');

  useEffect(() => {
    setActiveArch(resolvedArch);
  }, [resolvedArch]);

  useEffect(() => {
    if (archetypeState) setBoard(archetypeState);
  }, [archetypeState]);

  const l: CampaignArchetypeLabels = {
    heading: labels?.heading || 'Campaign Command Board',
    saveBoardBtn: labels?.saveBoardBtn || 'Save Board',
    savingBoardBtn: labels?.savingBoardBtn || 'Saving...',
    archetypeNames: labels?.archetypeNames || {
      [CampaignArchetype.SKIRMISH_LEAGUE]: 'Skirmish & League Standings',
      [CampaignArchetype.ARMY_NARRATIVE]: 'Strategic Theatre & Supply',
      [CampaignArchetype.MISSION_TREE]: 'Branching Mission Tree',
      [CampaignArchetype.RPG_HEROIC_LEVEL]: 'Party Milestones, Treasury & Quests',
      [CampaignArchetype.RPG_SKILL_GIG]: 'Clues, Gigs & Threat Clock',
    },
    phaseLabel: labels?.phaseLabel || 'Cycle / Phase',
    syncPlayersBtn: labels?.syncPlayersBtn || 'Sync Roster',
    winsShort: labels?.winsShort || 'W',
    drawsShort: labels?.drawsShort || 'D',
    lossesShort: labels?.lossesShort || 'L',
    turfOrTdShort: labels?.turfOrTdShort || 'Turf/TD',
    pointsShort: labels?.pointsShort || 'Pts',
    supplyCapLabel: labels?.supplyCapLabel || 'Supply Cap',
    sectorNamePlaceholder: labels?.sectorNamePlaceholder || 'Sector / Hex name...',
    controllerPlaceholder: labels?.controllerPlaceholder || 'Controlled by...',
    boonPlaceholder: labels?.boonPlaceholder || 'Strategic bonus...',
    addSectorBtn: labels?.addSectorBtn || 'Add Sector',
    contestedBadge: labels?.contestedBadge || 'Contested',
    securedBadge: labels?.securedBadge || 'Secured',
    nodeCodePlaceholder: labels?.nodeCodePlaceholder || 'M1',
    nodeTitlePlaceholder: labels?.nodeTitlePlaceholder || 'Mission title...',
    winNextPlaceholder: labels?.winNextPlaceholder || 'Win → M2A',
    lossNextPlaceholder: labels?.lossNextPlaceholder || 'Loss → M2B',
    winnerBonusPlaceholder: labels?.winnerBonusPlaceholder || 'Winner / Bonus...',
    addNodeBtn: labels?.addNodeBtn || 'Add Mission',
    partyLevelLabel: labels?.partyLevelLabel || 'Party Tier / Lv.',
    partyGoldLabel: labels?.partyGoldLabel || 'Party Gold',
    bastionPlaceholder: labels?.bastionPlaceholder || 'Bastion / Camp / Ship...',
    questTitlePlaceholder: labels?.questTitlePlaceholder || 'Quest objective...',
    questRewardPlaceholder: labels?.questRewardPlaceholder || 'Reward / Patron...',
    addQuestBtn: labels?.addQuestBtn || 'Add Quest',
    completedBadge: labels?.completedBadge || 'Done',
    activeBadge: labels?.activeBadge || 'Active',
    threatClockLabel: labels?.threatClockLabel || 'Threat / Heat Clock',
    threatNamePlaceholder: labels?.threatNamePlaceholder || 'Corp Alert / Mythos Doom...',
    leadTitlePlaceholder: labels?.leadTitlePlaceholder || 'Clue / Gig / Contract...',
    leadDetailPlaceholder: labels?.leadDetailPlaceholder || 'Details / Payout (¥ / eb / AP)...',
    addLeadBtn: labels?.addLeadBtn || 'Add Entry',
    emptyBoardHint:
      labels?.emptyBoardHint || 'No campaign board entries recorded yet.',
  };

  const handleSave = async () => {
    if (!onSaveArchetypeState) return;
    setSaving(true);
    try {
      await onSaveArchetypeState({ archetype: activeArch, state_data: board });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Paper p="lg" radius="md" className="gts-panel-card">
      <Stack gap="md">
        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
          <Group gap="xs" wrap="wrap">
            <IconCompass size={20} className="gts-text-accent" />
            <Title order={4}>{l.heading}</Title>
            <Badge size="sm" variant="light" color="brandBlue">
              {l.archetypeNames[activeArch]}
            </Badge>
          </Group>

          {canManage && (
            <Group gap="xs" wrap="wrap">
              <Select
                size="xs"
                value={activeArch}
                onChange={(v) => v && setActiveArch(v as CampaignArchetype)}
                data={ALL_ARCHETYPES.map((a) => ({
                  value: a,
                  label: l.archetypeNames[a],
                }))}
                className="gts-md-deckname-input"
              />
              {onSaveArchetypeState && (
                <Button
                  size="xs"
                  color="brandBlue"
                  loading={saving}
                  leftSection={<IconDeviceFloppy size={14} />}
                  onClick={handleSave}
                >
                  {saving ? l.savingBoardBtn : l.saveBoardBtn}
                </Button>
              )}
            </Group>
          )}
        </Group>

        {/* =============================================================== */}
        {/* ARCHETYPE A: SKIRMISH & SPORTS LEAGUE STANDINGS                 */}
        {/* =============================================================== */}
        {activeArch === CampaignArchetype.SKIRMISH_LEAGUE && (
          <Stack gap="sm">
            <Group justify="space-between" align="center" wrap="wrap" gap="xs">
              <Group gap="xs">
                <IconTrophy size={16} className="gts-ygo-star-icon" />
                <Text size="xs" fw={700}>
                  {l.phaseLabel}:
                </Text>
                {canManage ? (
                  <TextInput
                    size="xs"
                    value={board.phase_name || ''}
                    onChange={(e) => {
                      const val = e.currentTarget.value;
                      setBoard((prev) => ({ ...prev, phase_name: val }));
                    }}
                    className="gts-rpg-role-input"
                  />
                ) : (
                  <Badge size="sm" variant="outline" color="cyan">
                    {board.phase_name || 'Cycle 1'}
                  </Badge>
                )}
              </Group>

              {canManage && (
                <Button
                  size="compact-xs"
                  variant="light"
                  onClick={() => {
                    const existing: any[] = Array.isArray(board.standings) ? board.standings : [];
                    const existingIds = new Set(existing.map((r) => r.id));
                    const added = participants
                      .filter((p) => !existingIds.has(p.id))
                      .map((p) => ({
                        id: p.id,
                        name:
                          p.force_summary?.name ||
                          p.gang_summary?.name ||
                          p.faction_or_character ||
                          p.display_name,
                        wins: 0,
                        draws: 0,
                        losses: 0,
                        turf: p.force_summary?.territories_count || 0,
                        pts: 0,
                      }));
                    setBoard((prev) => ({ ...prev, standings: [...existing, ...added] }));
                  }}
                >
                  {l.syncPlayersBtn}
                </Button>
              )}
            </Group>

            {(Array.isArray(board.standings) ? board.standings : []).length === 0 ? (
              <Text size="xs" c="dimmed">
                {l.emptyBoardHint}
              </Text>
            ) : (
              <Stack gap="xs">
                {(board.standings as any[]).map((row, idx) => (
                  <Group
                    key={row.id || idx}
                    justify="space-between"
                    align="center"
                    wrap="wrap"
                    gap="xs"
                    className="gts-rpg-list-row"
                  >
                    <Text size="sm" fw={800} className="gts-flex-1">
                      #{idx + 1} {row.name}
                    </Text>

                    {canManage ? (
                      <Group gap={6} wrap="wrap">
                        <NumberInput
                          size="xs"
                          prefix={`${l.winsShort} `}
                          min={0}
                          value={row.wins || 0}
                          onChange={(v) =>
                            setBoard((prev) => ({
                              ...prev,
                              standings: (prev.standings as any[]).map((r, i) =>
                                i === idx ? { ...r, wins: typeof v === 'number' ? v : 0 } : r
                              ),
                            }))
                          }
                          className="gts-rpg-num-sm"
                        />
                        <NumberInput
                          size="xs"
                          prefix={`${l.drawsShort} `}
                          min={0}
                          value={row.draws || 0}
                          onChange={(v) =>
                            setBoard((prev) => ({
                              ...prev,
                              standings: (prev.standings as any[]).map((r, i) =>
                                i === idx ? { ...r, draws: typeof v === 'number' ? v : 0 } : r
                              ),
                            }))
                          }
                          className="gts-rpg-num-sm"
                        />
                        <NumberInput
                          size="xs"
                          prefix={`${l.lossesShort} `}
                          min={0}
                          value={row.losses || 0}
                          onChange={(v) =>
                            setBoard((prev) => ({
                              ...prev,
                              standings: (prev.standings as any[]).map((r, i) =>
                                i === idx ? { ...r, losses: typeof v === 'number' ? v : 0 } : r
                              ),
                            }))
                          }
                          className="gts-rpg-num-sm"
                        />
                        <NumberInput
                          size="xs"
                          prefix={`${l.turfOrTdShort} `}
                          min={0}
                          value={row.turf || 0}
                          onChange={(v) =>
                            setBoard((prev) => ({
                              ...prev,
                              standings: (prev.standings as any[]).map((r, i) =>
                                i === idx ? { ...r, turf: typeof v === 'number' ? v : 0 } : r
                              ),
                            }))
                          }
                          className="gts-rpg-level-input"
                        />
                        <NumberInput
                          size="xs"
                          prefix={`${l.pointsShort} `}
                          min={0}
                          value={row.pts || 0}
                          onChange={(v) =>
                            setBoard((prev) => ({
                              ...prev,
                              standings: (prev.standings as any[]).map((r, i) =>
                                i === idx ? { ...r, pts: typeof v === 'number' ? v : 0 } : r
                              ),
                            }))
                          }
                          className="gts-rpg-num-sm"
                        />
                      </Group>
                    ) : (
                      <Group gap="xs">
                        <Badge size="xs" variant="outline" color="gray" ff="monospace">
                          {row.wins || 0}-{row.draws || 0}-{row.losses || 0}
                        </Badge>
                        <Badge size="xs" variant="light" color="cyan" ff="monospace">
                          {l.turfOrTdShort}: {row.turf || 0}
                        </Badge>
                        <Badge size="xs" variant="filled" color="brandBlue" ff="monospace">
                          {row.pts || 0} {l.pointsShort}
                        </Badge>
                      </Group>
                    )}
                  </Group>
                ))}
              </Stack>
            )}
          </Stack>
        )}

        {/* =============================================================== */}
        {/* ARCHETYPE B: ARMY NARRATIVE STRATEGIC THEATRE / HEX MAP         */}
        {/* =============================================================== */}
        {activeArch === CampaignArchetype.ARMY_NARRATIVE && (
          <Stack gap="sm">
            <Group gap="md" wrap="wrap">
              <Group gap="xs">
                <Text size="xs" fw={700}>
                  {l.supplyCapLabel}:
                </Text>
                {canManage ? (
                  <NumberInput
                    size="xs"
                    min={250}
                    max={10000}
                    step={250}
                    value={board.supply_cap || 1000}
                    onChange={(v) =>
                      setBoard((prev) => ({
                        ...prev,
                        supply_cap: typeof v === 'number' ? v : 1000,
                      }))
                    }
                    className="gts-rpg-level-input"
                  />
                ) : (
                  <Badge size="sm" variant="filled" color="teal" ff="monospace">
                    {board.supply_cap || 1000}
                  </Badge>
                )}
              </Group>
            </Group>

            {(Array.isArray(board.territories) ? board.territories : []).length === 0 ? (
              <Text size="xs" c="dimmed">
                {l.emptyBoardHint}
              </Text>
            ) : (
              <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="xs">
                {(board.territories as any[]).map((sec, idx) => (
                  <Paper key={sec.id || idx} p="xs" radius="sm" className="gts-rpg-vital-card">
                    <Stack gap={4}>
                      <Group justify="space-between" align="center" wrap="nowrap">
                        <Group gap={6}>
                          <IconMapPin size={14} className="gts-text-accent" />
                          <Text size="xs" fw={800}>
                            {sec.name}
                          </Text>
                        </Group>
                        <Badge
                          size="xs"
                          variant="light"
                          color={sec.contested ? 'orange' : 'teal'}
                        >
                          {sec.contested ? l.contestedBadge : l.securedBadge}
                        </Badge>
                      </Group>
                      {sec.controller && (
                        <Badge size="xs" variant="outline" color="cyan">
                          {sec.controller}
                        </Badge>
                      )}
                      {sec.boon && (
                        <Text size="xs" c="dimmed">
                          {sec.boon}
                        </Text>
                      )}
                      {canManage && (
                        <Group justify="space-between" align="center" mt={2}>
                          <Switch
                            size="xs"
                            label={l.contestedBadge}
                            checked={Boolean(sec.contested)}
                            onChange={(e) => {
                              const checked = e.currentTarget.checked;
                              setBoard((prev) => ({
                                ...prev,
                                territories: (prev.territories as any[]).map((t, i) =>
                                  i === idx ? { ...t, contested: checked } : t
                                ),
                              }));
                            }}
                          />
                          <ActionIcon
                            size="xs"
                            variant="subtle"
                            color="red"
                            onClick={() =>
                              setBoard((prev) => ({
                                ...prev,
                                territories: (prev.territories as any[]).filter(
                                  (_, i) => i !== idx
                                ),
                              }))
                            }
                          >
                            <IconTrash size={12} />
                          </ActionIcon>
                        </Group>
                      )}
                    </Stack>
                  </Paper>
                ))}
              </SimpleGrid>
            )}

            {canManage && (
              <>
                <Divider />
                <Group gap="xs" wrap="wrap">
                  <TextInput
                    size="xs"
                    placeholder={l.sectorNamePlaceholder}
                    value={f1}
                    onChange={(e) => setF1(e.currentTarget.value)}
                    className="gts-rpg-role-input"
                  />
                  <TextInput
                    size="xs"
                    placeholder={l.controllerPlaceholder}
                    value={f2}
                    onChange={(e) => setF2(e.currentTarget.value)}
                    className="gts-rpg-role-input"
                  />
                  <TextInput
                    size="xs"
                    placeholder={l.boonPlaceholder}
                    value={f3}
                    onChange={(e) => setF3(e.currentTarget.value)}
                    className="gts-flex-1"
                  />
                  <Button
                    size="xs"
                    variant="light"
                    leftSection={<IconPlus size={13} />}
                    onClick={() => {
                      if (!f1.trim()) return;
                      const existing = Array.isArray(board.territories) ? board.territories : [];
                      setBoard((prev) => ({
                        ...prev,
                        territories: [
                          ...existing,
                          {
                            id: `sec-${Date.now()}`,
                            name: f1.trim(),
                            controller: f2.trim(),
                            boon: f3.trim(),
                            contested: false,
                          },
                        ],
                      }));
                      setF1('');
                      setF2('');
                      setF3('');
                    }}
                  >
                    {l.addSectorBtn}
                  </Button>
                </Group>
              </>
            )}
          </Stack>
        )}

        {/* =============================================================== */}
        {/* ARCHETYPE C: BRANCHING OPERATIONAL MISSION TREE                 */}
        {/* =============================================================== */}
        {activeArch === CampaignArchetype.MISSION_TREE && (
          <Stack gap="sm">
            {(Array.isArray(board.nodes) ? board.nodes : []).length === 0 ? (
              <Text size="xs" c="dimmed">
                {l.emptyBoardHint}
              </Text>
            ) : (
              <Stack gap="xs">
                {(board.nodes as any[]).map((node, idx) => (
                  <Group
                    key={node.id || idx}
                    justify="space-between"
                    align="center"
                    wrap="wrap"
                    gap="xs"
                    className="gts-rpg-list-row"
                  >
                    <Group gap="xs" wrap="wrap" className="gts-flex-1">
                      <IconGitBranch size={15} className="gts-text-accent" />
                      <Badge size="xs" variant="filled" color="brandBlue" ff="monospace">
                        {node.code}
                      </Badge>
                      <Text size="xs" fw={800}>
                        {node.title}
                      </Text>
                      {node.winNext && (
                        <Badge size="xs" variant="light" color="teal" ff="monospace">
                          {node.winNext}
                        </Badge>
                      )}
                      {node.lossNext && (
                        <Badge size="xs" variant="light" color="orange" ff="monospace">
                          {node.lossNext}
                        </Badge>
                      )}
                      {node.bonus && (
                        <Badge size="xs" variant="outline" color="cyan">
                          {node.bonus}
                        </Badge>
                      )}
                    </Group>

                    {canManage && (
                      <ActionIcon
                        size="xs"
                        variant="subtle"
                        color="red"
                        onClick={() =>
                          setBoard((prev) => ({
                            ...prev,
                            nodes: (prev.nodes as any[]).filter((_, i) => i !== idx),
                          }))
                        }
                      >
                        <IconTrash size={12} />
                      </ActionIcon>
                    )}
                  </Group>
                ))}
              </Stack>
            )}

            {canManage && (
              <>
                <Divider />
                <Group gap="xs" wrap="wrap">
                  <TextInput
                    size="xs"
                    placeholder={l.nodeCodePlaceholder}
                    value={f1}
                    onChange={(e) => setF1(e.currentTarget.value)}
                    className="gts-rpg-num-sm"
                  />
                  <TextInput
                    size="xs"
                    placeholder={l.nodeTitlePlaceholder}
                    value={f2}
                    onChange={(e) => setF2(e.currentTarget.value)}
                    className="gts-flex-1"
                  />
                  <TextInput
                    size="xs"
                    placeholder={l.winNextPlaceholder}
                    value={f3}
                    onChange={(e) => setF3(e.currentTarget.value)}
                    className="gts-rpg-level-input"
                  />
                  <TextInput
                    size="xs"
                    placeholder={l.winnerBonusPlaceholder}
                    value={f4}
                    onChange={(e) => setF4(e.currentTarget.value)}
                    className="gts-rpg-role-input"
                  />
                  <Button
                    size="xs"
                    variant="light"
                    leftSection={<IconPlus size={13} />}
                    onClick={() => {
                      if (!f2.trim()) return;
                      const existing = Array.isArray(board.nodes) ? board.nodes : [];
                      setBoard((prev) => ({
                        ...prev,
                        nodes: [
                          ...existing,
                          {
                            id: `mn-${Date.now()}`,
                            code: f1.trim() || `M${existing.length + 1}`,
                            title: f2.trim(),
                            winNext: f3.trim(),
                            bonus: f4.trim(),
                          },
                        ],
                      }));
                      setF1('');
                      setF2('');
                      setF3('');
                      setF4('');
                    }}
                  >
                    {l.addNodeBtn}
                  </Button>
                </Group>
              </>
            )}
          </Stack>
        )}

        {/* =============================================================== */}
        {/* ARCHETYPE D: HEROIC LEVEL RPG (PARTY TIER, GOLD & QUEST LOG)    */}
        {/* =============================================================== */}
        {activeArch === CampaignArchetype.RPG_HEROIC_LEVEL && (
          <Stack gap="sm">
            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
              <Paper p="xs" radius="sm" className="gts-rpg-vital-card">
                <Group justify="space-between" align="center">
                  <Group gap={6}>
                    <IconAward size={15} className="gts-text-accent" />
                    <Text size="xs" fw={700}>
                      {l.partyLevelLabel}
                    </Text>
                  </Group>
                  {canManage ? (
                    <NumberInput
                      size="xs"
                      min={1}
                      max={20}
                      value={board.party_level || 1}
                      onChange={(v) =>
                        setBoard((prev) => ({
                          ...prev,
                          party_level: typeof v === 'number' ? v : 1,
                        }))
                      }
                      className="gts-rpg-num-sm"
                    />
                  ) : (
                    <Badge size="sm" variant="filled" color="brandBlue" ff="monospace">
                      {board.party_level || 1}
                    </Badge>
                  )}
                </Group>
              </Paper>

              <Paper p="xs" radius="sm" className="gts-rpg-vital-card">
                <Group justify="space-between" align="center">
                  <Group gap={6}>
                    <IconCoins size={15} className="gts-ygo-star-icon" />
                    <Text size="xs" fw={700}>
                      {l.partyGoldLabel}
                    </Text>
                  </Group>
                  {canManage ? (
                    <NumberInput
                      size="xs"
                      min={0}
                      max={999999}
                      value={board.party_gold || 0}
                      onChange={(v) =>
                        setBoard((prev) => ({
                          ...prev,
                          party_gold: typeof v === 'number' ? v : 0,
                        }))
                      }
                      className="gts-rpg-level-input"
                    />
                  ) : (
                    <Badge size="sm" variant="light" color="yellow" ff="monospace">
                      {board.party_gold || 0}
                    </Badge>
                  )}
                </Group>
              </Paper>

              <Paper p="xs" radius="sm" className="gts-rpg-vital-card">
                {canManage ? (
                  <TextInput
                    size="xs"
                    placeholder={l.bastionPlaceholder}
                    value={board.bastion_or_camp || ''}
                    onChange={(e) => {
                      const val = e.currentTarget.value;
                      setBoard((prev) => ({ ...prev, bastion_or_camp: val }));
                    }}
                  />
                ) : (
                  <Text size="xs" fw={700} lineClamp={1}>
                    {board.bastion_or_camp || '—'}
                  </Text>
                )}
              </Paper>
            </SimpleGrid>

            {(Array.isArray(board.quests) ? board.quests : []).map((q, idx) => (
              <Group
                key={q.id || idx}
                justify="space-between"
                align="center"
                wrap="wrap"
                className="gts-rpg-list-row"
              >
                <Group gap="xs">
                  <Badge size="xs" variant="filled" color={q.done ? 'teal' : 'brandBlue'}>
                    {q.done ? l.completedBadge : l.activeBadge}
                  </Badge>
                  <Text size="xs" fw={800}>
                    {q.title}
                  </Text>
                  {q.reward && (
                    <Text size="xs" c="dimmed">
                      ({q.reward})
                    </Text>
                  )}
                </Group>
                {canManage && (
                  <Group gap={4}>
                    <ActionIcon
                      size="xs"
                      variant="light"
                      color="teal"
                      onClick={() =>
                        setBoard((prev) => ({
                          ...prev,
                          quests: (prev.quests as any[]).map((item, i) =>
                            i === idx ? { ...item, done: !item.done } : item
                          ),
                        }))
                      }
                    >
                      <IconCheck size={12} />
                    </ActionIcon>
                    <ActionIcon
                      size="xs"
                      variant="subtle"
                      color="red"
                      onClick={() =>
                        setBoard((prev) => ({
                          ...prev,
                          quests: (prev.quests as any[]).filter((_, i) => i !== idx),
                        }))
                      }
                    >
                      <IconTrash size={12} />
                    </ActionIcon>
                  </Group>
                )}
              </Group>
            ))}

            {canManage && (
              <Group gap="xs" wrap="wrap">
                <TextInput
                  size="xs"
                  placeholder={l.questTitlePlaceholder}
                  value={f1}
                  onChange={(e) => setF1(e.currentTarget.value)}
                  className="gts-flex-1"
                />
                <TextInput
                  size="xs"
                  placeholder={l.questRewardPlaceholder}
                  value={f2}
                  onChange={(e) => setF2(e.currentTarget.value)}
                  className="gts-rpg-role-input"
                />
                <Button
                  size="xs"
                  variant="light"
                  leftSection={<IconPlus size={13} />}
                  onClick={() => {
                    if (!f1.trim()) return;
                    const existing = Array.isArray(board.quests) ? board.quests : [];
                    setBoard((prev) => ({
                      ...prev,
                      quests: [
                        ...existing,
                        { id: `q-${Date.now()}`, title: f1.trim(), reward: f2.trim(), done: false },
                      ],
                    }));
                    setF1('');
                    setF2('');
                  }}
                >
                  {l.addQuestBtn}
                </Button>
              </Group>
            )}
          </Stack>
        )}

        {/* =============================================================== */}
        {/* ARCHETYPE E: INVESTIGATION CLUES, GIGS & THREAT / HEAT CLOCK    */}
        {/* =============================================================== */}
        {activeArch === CampaignArchetype.RPG_SKILL_GIG && (
          <Stack gap="sm">
            <Paper p="xs" radius="sm" className="gts-rpg-vital-card">
              <Stack gap={6}>
                <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                  <Group gap="xs">
                    <IconAlertTriangle size={15} className="gts-text-danger" />
                    <Text size="xs" fw={800}>
                      {l.threatClockLabel}: {board.threat_label || ''}
                    </Text>
                  </Group>

                  <Group gap={4} wrap="nowrap">
                    {canManage && (
                      <ActionIcon
                        size="xs"
                        variant="default"
                        onClick={() =>
                          setBoard((prev) => ({
                            ...prev,
                            threat_clock: Math.max(0, (prev.threat_clock || 0) - 1),
                          }))
                        }
                      >
                        <IconMinus size={11} />
                      </ActionIcon>
                    )}
                    <Badge size="sm" variant="filled" color="red" ff="monospace">
                      {board.threat_clock || 0} / {board.threat_clock_max || 6}
                    </Badge>
                    {canManage && (
                      <ActionIcon
                        size="xs"
                        variant="light"
                        color="red"
                        onClick={() =>
                          setBoard((prev) => ({
                            ...prev,
                            threat_clock: Math.min(
                              prev.threat_clock_max || 6,
                              (prev.threat_clock || 0) + 1
                            ),
                          }))
                        }
                      >
                        <IconPlus size={11} />
                      </ActionIcon>
                    )}
                  </Group>
                </Group>

                <Progress
                  value={Math.min(
                    100,
                    Math.round(((board.threat_clock || 0) / (board.threat_clock_max || 6)) * 100)
                  )}
                  size="sm"
                  radius="xl"
                  color="red"
                />

                {canManage && (
                  <TextInput
                    size="xs"
                    placeholder={l.threatNamePlaceholder}
                    value={board.threat_label || ''}
                    onChange={(e) => {
                      const val = e.currentTarget.value;
                      setBoard((prev) => ({ ...prev, threat_label: val }));
                    }}
                  />
                )}
              </Stack>
            </Paper>

            {(Array.isArray(board.leads_or_gigs) ? board.leads_or_gigs : []).map((item, idx) => (
              <Group
                key={item.id || idx}
                justify="space-between"
                align="center"
                wrap="wrap"
                className="gts-rpg-list-row"
              >
                <Group gap="xs">
                  <Badge size="xs" variant="filled" color={item.done ? 'teal' : 'orange'}>
                    {item.done ? l.completedBadge : l.activeBadge}
                  </Badge>
                  <Text size="xs" fw={800}>
                    {item.title}
                  </Text>
                  {item.detail && (
                    <Text size="xs" c="dimmed">
                      • {item.detail}
                    </Text>
                  )}
                </Group>
                {canManage && (
                  <Group gap={4}>
                    <ActionIcon
                      size="xs"
                      variant="light"
                      color="teal"
                      onClick={() =>
                        setBoard((prev) => ({
                          ...prev,
                          leads_or_gigs: (prev.leads_or_gigs as any[]).map((x, i) =>
                            i === idx ? { ...x, done: !x.done } : x
                          ),
                        }))
                      }
                    >
                      <IconCheck size={12} />
                    </ActionIcon>
                    <ActionIcon
                      size="xs"
                      variant="subtle"
                      color="red"
                      onClick={() =>
                        setBoard((prev) => ({
                          ...prev,
                          leads_or_gigs: (prev.leads_or_gigs as any[]).filter(
                            (_, i) => i !== idx
                          ),
                        }))
                      }
                    >
                      <IconTrash size={12} />
                    </ActionIcon>
                  </Group>
                )}
              </Group>
            ))}

            {canManage && (
              <Group gap="xs" wrap="wrap">
                <TextInput
                  size="xs"
                  placeholder={l.leadTitlePlaceholder}
                  value={f1}
                  onChange={(e) => setF1(e.currentTarget.value)}
                  className="gts-rpg-role-input"
                />
                <TextInput
                  size="xs"
                  placeholder={l.leadDetailPlaceholder}
                  value={f2}
                  onChange={(e) => setF2(e.currentTarget.value)}
                  className="gts-flex-1"
                />
                <Button
                  size="xs"
                  variant="light"
                  leftSection={<IconPlus size={13} />}
                  onClick={() => {
                    if (!f1.trim()) return;
                    const existing = Array.isArray(board.leads_or_gigs) ? board.leads_or_gigs : [];
                    setBoard((prev) => ({
                      ...prev,
                      leads_or_gigs: [
                        ...existing,
                        { id: `lg-${Date.now()}`, title: f1.trim(), detail: f2.trim(), done: false },
                      ],
                    }));
                    setF1('');
                    setF2('');
                  }}
                >
                  {l.addLeadBtn}
                </Button>
              </Group>
            )}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
