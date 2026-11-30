'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActionIcon,
  Autocomplete,
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Drawer,
  Group,
  Modal,
  Notification,
  NumberInput,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
  Textarea,
  TextInput,
  Tooltip,
} from '@mantine/core';
import {
  IconArrowLeft,
  IconAward,
  IconBandage,
  IconCamera,
  IconCheck,
  IconCoins,
  IconDeviceFloppy,
  IconDice5,
  IconFileImport,
  IconFilePlus,
  IconFirstAidKit,
  IconFlame,
  IconMapPin,
  IconMenu2,
  IconMinus,
  IconPlus,
  IconSkull,
  IconSwords,
  IconTrash,
  IconUpload,
  IconUsers,
  IconX,
} from '@tabler/icons-react';
import { compressImageToDataUrl } from '../../utils/image';
import { CampaignArchetype } from '../types';
import { ArmyNarrativePane } from './ArmyNarrativePane';
import {
  WARGAMING_FORCE_SYSTEMS,
  computeForceRating,
  computeUnitRankTitle,
  createDefaultCampaignForce,
  createStarterCampaignUnit,
  getWargamingSystemMeta,
  parseRosterToCampaignForce,
  rollCampaignCasualtyOrScar,
} from './campaignForceEngine';
import { MissionTreePane } from './MissionTreePane';
import { SkirmishLeaguePane } from './SkirmishLeaguePane';
import type {
  CampaignBattleOutcome,
  CampaignForceBattleLogEntry,
  CampaignForceData,
  CampaignForceUnit,
  CampaignUnitStatus,
  CampaignUnitVeterancy,
  WargamingCampaignStudioProps,
  WargamingForceSystemId,
} from './types';
import { WargamingLiveCompanionPane } from './WargamingLiveCompanionPane';

const UNIT_STATUSES: CampaignUnitStatus[] = ['Active', 'Miss Next Game', 'Destroyed'];
const VETERANCY_TIERS: CampaignUnitVeterancy[] = ['Inexperienced', 'Regular', 'Veteran'];

function getStatusColor(status: CampaignUnitStatus): string {
  if (status === 'Active') return 'teal';
  if (status === 'Miss Next Game') return 'yellow';
  return 'red';
}

export function WargamingCampaignStudio({
  savedForces,
  uploadedRosters = [],
  onLoadUploadedRoster,
  onSaveForce,
  onDeleteForce,
  initialSystem = 'Warhammer 40k',
  initialForceId = null,
  backHref,
  backLabel,
  labels,
}: WargamingCampaignStudioProps) {
  const validInitialSys: WargamingForceSystemId = WARGAMING_FORCE_SYSTEMS.includes(initialSystem)
    ? initialSystem
    : 'Warhammer 40k';

  const [system, setSystem] = useState<WargamingForceSystemId>(validInitialSys);
  const [activeForceId, setActiveForceId] = useState<string | null>(initialForceId);
  const [forceName, setForceName] = useState('');
  const [force, setForce] = useState<CampaignForceData>(() =>
    createDefaultCampaignForce(validInitialSys)
  );
  const [hydratedInitial, setHydratedInitial] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [selectedRosterId, setSelectedRosterId] = useState<string | null>(null);
  const [importingRoster, setImportingRoster] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const [advInputs, setAdvInputs] = useState<Record<string, string>>({});
  const [gearInputs, setGearInputs] = useState<Record<string, string>>({});
  const [newUnitName, setNewUnitName] = useState('');
  const [newUnitRole, setNewUnitRole] = useState('');
  const [newUnitCost, setNewUnitCost] = useState<number>(100);

  const [logOpp, setLogOpp] = useState('');
  const [logScenario, setLogScenario] = useState('');
  const [logOutcome, setLogOutcome] = useState<CampaignBattleOutcome>('Win');
  const [logTreasury, setLogTreasury] = useState<number>(1);
  const [logRep, setLogRep] = useState<number>(1);

  const meta = useMemo(() => getWargamingSystemMeta(system), [system]);
  const rating = useMemo(() => computeForceRating(system, force), [system, force]);
  const overSupply = force.supplyLimit > 0 && rating > force.supplyLimit;

  useEffect(() => {
    if (!initialForceId || hydratedInitial || savedForces.length === 0) return;
    const found = savedForces.find((f) => f.id === initialForceId);
    if (!found) return;
    const matchedSys = getWargamingSystemMeta(found.system).system;
    const defaults = createDefaultCampaignForce(matchedSys);
    setSystem(matchedSys);
    setActiveForceId(found.id);
    setForceName(found.name);
    setForce({
      ...defaults,
      ...(found.force || {}),
      staff: { ...defaults.staff, ...(found.force?.staff || {}) },
    });
    setHydratedInitial(true);
  }, [initialForceId, hydratedInitial, savedForces]);

  const handleSwitchSystem = (nextSys: WargamingForceSystemId) => {
    setSystem(nextSys);
    setActiveForceId(null);
    setForceName('');
    setForce(createDefaultCampaignForce(nextSys));
    setFeedback(null);
  };

  const updateUnit = (id: string, patch: Partial<CampaignForceUnit>) => {
    setForce((prev) => ({
      ...prev,
      units: prev.units.map((u) => (u.id === id ? { ...u, ...patch } : u)),
    }));
  };

  const handleUploadPortrait = async (unitId: string, file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 360, 0.78);
      updateUnit(unitId, { imageUrl: dataUrl });
    } catch {
      setFeedback({ kind: 'error', text: labels.saveErrorToast });
    }
  };

  const handleRollScar = (unit: CampaignForceUnit) => {
    const res = rollCampaignCasualtyOrScar(system);
    setForce((prev) => ({
      ...prev,
      units: prev.units.map((u) => {
        if (u.id !== unit.id) return u;
        const nextStatus: CampaignUnitStatus = res.setsDestroyed
          ? 'Destroyed'
          : res.setsMissNext
            ? 'Miss Next Game'
            : u.status;
        const nextScars = res.addsScar
          ? [...u.injuries, `${res.name} (${res.dieLabel}:${res.roll})`]
          : u.injuries;
        return { ...u, status: nextStatus, injuries: nextScars };
      }),
    }));
    setFeedback({
      kind: res.setsDestroyed ? 'error' : res.addsScar || res.setsMissNext ? 'info' : 'success',
      text: `${unit.name} — ${res.dieLabel} ${res.roll}: ${res.name} — ${res.effect}`,
    });
  };

  const handleSpendXp = (unit: CampaignForceUnit) => {
    if (unit.xp < meta.spendXpCost) return;
    const text = (advInputs[unit.id] || '').trim() || labels.defaultAdvancementText;
    updateUnit(unit.id, {
      xp: unit.xp - meta.spendXpCost,
      cost: unit.cost + meta.costIncrementOnAdvance,
      advancements: [...unit.advancements, text],
    });
    setAdvInputs((prev) => ({ ...prev, [unit.id]: '' }));
    setFeedback({
      kind: 'success',
      text: `${unit.name}: ${text} (-${meta.spendXpCost} ${meta.xpShort})`,
    });
  };

  const applyImportedRoster = (rawData: unknown) => {
    const parsed = parseRosterToCampaignForce(rawData, system);
    setActiveForceId(null);
    setForceName(parsed.name);
    setForce(parsed.force);
    setImportModalOpen(false);
    setFeedback({
      kind: 'success',
      text: `${parsed.name} — ${labels.importSuccessToast}`,
    });
  };

  const handleImportSelectedRoster = async () => {
    if (!selectedRosterId || !onLoadUploadedRoster) return;
    setImportingRoster(true);
    try {
      const detail = await onLoadUploadedRoster(selectedRosterId);
      if (!detail?.roster_data) {
        setFeedback({ kind: 'error', text: labels.importErrorToast });
        return;
      }
      applyImportedRoster(detail.roster_data);
    } catch {
      setFeedback({ kind: 'error', text: labels.importErrorToast });
    } finally {
      setImportingRoster(false);
    }
  };

  const handleImportJsonFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      applyImportedRoster(JSON.parse(text));
    } catch {
      setFeedback({ kind: 'error', text: labels.importErrorToast });
    }
  };

  const handleSave = async () => {
    if (!onSaveForce) return;
    const trimmed = forceName.trim() || `${force.faction || system}`;
    setSaving(true);
    setFeedback(null);
    try {
      const saved = await onSaveForce({
        id: activeForceId,
        name: trimmed,
        system,
        faction: force.faction,
        rating,
        force,
      });
      if (saved) {
        setActiveForceId(saved.id);
        setForceName(saved.name);
        setFeedback({ kind: 'success', text: labels.savedToast });
      } else {
        setFeedback({ kind: 'error', text: labels.saveErrorToast });
      }
    } catch {
      setFeedback({ kind: 'error', text: labels.saveErrorToast });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!activeForceId || !onDeleteForce) return;
    const ok = await onDeleteForce(activeForceId);
    if (ok) {
      setActiveForceId(null);
      setForceName('');
      setForce(createDefaultCampaignForce(system));
      setMenuOpen(false);
      setFeedback({ kind: 'success', text: labels.deletedToast });
    }
  };

  const handleLoadSaved = (id: string | null) => {
    if (!id) return;
    const found = savedForces.find((f) => f.id === id);
    if (!found) return;
    const matchedSys = getWargamingSystemMeta(found.system).system;
    const defaults = createDefaultCampaignForce(matchedSys);
    setSystem(matchedSys);
    setActiveForceId(found.id);
    setForceName(found.name);
    setForce({
      ...defaults,
      ...(found.force || {}),
      staff: { ...defaults.staff, ...(found.force?.staff || {}) },
    });
    setMenuOpen(false);
  };

  const activeCount = force.units.filter((u) => u.status === 'Active').length;
  const missCount = force.units.filter((u) => u.status === 'Miss Next Game').length;

  return (
    <Box className="gts-md-studio-shell">
      {/* Slim Top Command Bar */}
      <Paper px="sm" py="xs" radius="md" className="gts-panel-card gts-md-topbar">
        <Group justify="space-between" align="center" gap="xs" wrap="wrap">
          <Group gap="xs" align="center" wrap="wrap" className="gts-md-topbar-left">
            {backHref && backLabel && (
              <Tooltip label={backLabel}>
                <ActionIcon
                  component="a"
                  href={backHref}
                  size="md"
                  variant="default"
                  aria-label={backLabel}
                >
                  <IconArrowLeft size={16} />
                </ActionIcon>
              </Tooltip>
            )}

            <Badge size="sm" variant="light" color="brandBlue">
              {labels.archetypeLabels[meta.archetype]}
            </Badge>

            <Select
              size="xs"
              value={system}
              onChange={(v) => v && handleSwitchSystem(v as WargamingForceSystemId)}
              data={WARGAMING_FORCE_SYSTEMS.map((s) => ({ value: s, label: s }))}
              className="gts-md-format-select"
            />

            <TextInput
              size="xs"
              placeholder={labels.forceNamePlaceholder}
              value={forceName}
              onChange={(e) => setForceName(e.currentTarget.value)}
              className="gts-md-deckname-input"
            />

            <Autocomplete
              size="xs"
              placeholder={labels.factionPlaceholder}
              value={force.faction}
              onChange={(val) => setForce((prev) => ({ ...prev, faction: val }))}
              data={meta.factions}
              className="gts-md-format-select"
            />

            <Badge
              size="sm"
              variant="light"
              color={overSupply ? 'red' : 'teal'}
              ff="monospace"
            >
              {labels.supplyUsedLabel}: {rating} / {force.supplyLimit}
            </Badge>
          </Group>

          <Group gap="xs" align="center" wrap="nowrap">
            <Button
              size="xs"
              variant="default"
              leftSection={<IconFileImport size={14} />}
              onClick={() => setImportModalOpen(true)}
            >
              {labels.importRosterBtn}
            </Button>

            {onSaveForce && (
              <Button
                size="xs"
                color="brandBlue"
                loading={saving}
                leftSection={<IconDeviceFloppy size={14} />}
                onClick={handleSave}
              >
                {saving ? labels.savingBtn : labels.saveBtn}
              </Button>
            )}

            <Tooltip label={labels.menuTitle}>
              <ActionIcon
                size="md"
                variant="default"
                onClick={() => setMenuOpen(true)}
                aria-label={labels.menuTitle}
              >
                <IconMenu2 size={16} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Group>
      </Paper>

      {feedback && (
        <Notification
          color={
            feedback.kind === 'success' ? 'teal' : feedback.kind === 'error' ? 'red' : 'yellow'
          }
          icon={feedback.kind === 'success' ? <IconCheck size={16} /> : <IconDice5 size={16} />}
          onClose={() => setFeedback(null)}
          withBorder
        >
          {feedback.text}
        </Notification>
      )}

      {/* Campaign Economy, Supply Limit & Quick Post-Battle Bar */}
      <Paper p="sm" radius="md" className="gts-panel-card">
        <Group justify="space-between" align="center" gap="sm" wrap="wrap">
          <Group gap="md" wrap="wrap">
            {/* Supply / Roster Cap */}
            <Group gap={6} wrap="nowrap">
              <Text size="xs" fw={700}>
                {labels.supplyLimitLabel}:
              </Text>
              <NumberInput
                size="xs"
                min={1}
                max={10000}
                value={force.supplyLimit}
                onChange={(v) =>
                  setForce((prev) => ({ ...prev, supplyLimit: typeof v === 'number' ? v : 1000 }))
                }
                className="gts-rpg-level-input"
              />
            </Group>

            {/* Treasury / RP / Glory / Supply Tokens */}
            <Group gap={6} wrap="nowrap">
              <IconCoins size={16} className="gts-ygo-star-icon" />
              <Text size="xs" fw={700}>
                {labels.treasuryLabel}:
              </Text>
              <ActionIcon
                size="xs"
                variant="default"
                onClick={() =>
                  setForce((prev) => ({ ...prev, treasury: Math.max(0, prev.treasury - 1) }))
                }
              >
                <IconMinus size={11} />
              </ActionIcon>
              <NumberInput
                size="xs"
                min={0}
                max={99999}
                value={force.treasury}
                onChange={(v) =>
                  setForce((prev) => ({ ...prev, treasury: typeof v === 'number' ? v : 0 }))
                }
                className="gts-rpg-num-sm"
              />
              <ActionIcon
                size="xs"
                variant="light"
                color="teal"
                onClick={() => setForce((prev) => ({ ...prev, treasury: prev.treasury + 1 }))}
              >
                <IconPlus size={11} />
              </ActionIcon>
            </Group>

            {/* Reputation / Dedicated Fans / Glory */}
            <Group gap={6} wrap="nowrap">
              <IconAward size={16} className="gts-text-accent" />
              <Text size="xs" fw={700}>
                {labels.reputationLabel}:
              </Text>
              <ActionIcon
                size="xs"
                variant="default"
                onClick={() =>
                  setForce((prev) => ({ ...prev, reputation: Math.max(0, prev.reputation - 1) }))
                }
              >
                <IconMinus size={11} />
              </ActionIcon>
              <Badge size="sm" variant="filled" color="cyan" ff="monospace">
                {force.reputation}
              </Badge>
              <ActionIcon
                size="xs"
                variant="light"
                color="cyan"
                onClick={() => setForce((prev) => ({ ...prev, reputation: prev.reputation + 1 }))}
              >
                <IconPlus size={11} />
              </ActionIcon>
            </Group>
          </Group>

          {/* Post-Battle Quick Actions */}
          <Group gap="xs" wrap="wrap">
            <Button
              size="compact-xs"
              variant="light"
              color="brandBlue"
              leftSection={<IconPlus size={13} />}
              onClick={() => {
                setForce((prev) => ({
                  ...prev,
                  units: prev.units.map((u) =>
                    u.status === 'Active' ? { ...u, xp: u.xp + 1 } : u
                  ),
                }));
                setFeedback({
                  kind: 'success',
                  text: `${labels.postBattleXpAllBtn} (${activeCount})`,
                });
              }}
            >
              {labels.postBattleXpAllBtn}
            </Button>

            <Button
              size="compact-xs"
              variant="light"
              color="teal"
              leftSection={<IconFirstAidKit size={13} />}
              disabled={missCount === 0}
              onClick={() =>
                setForce((prev) => ({
                  ...prev,
                  units: prev.units.map((u) =>
                    u.status === 'Miss Next Game' ? { ...u, status: 'Active' } : u
                  ),
                }))
              }
            >
              {labels.recoverAllBtn}
            </Button>
          </Group>
        </Group>
      </Paper>

      {/* Main 4-Tab Archetype Workspace */}
      <Paper p="sm" radius="md" className="gts-panel-card">
        <Tabs defaultValue="roster" variant="outline" radius="sm">
          <Tabs.List mb="md">
            <Tabs.Tab value="roster" leftSection={<IconUsers size={15} />}>
              {labels.tabRoster} ({force.units.length})
            </Tabs.Tab>
            <Tabs.Tab value="archetype" leftSection={<IconMapPin size={15} />}>
              {labels.tabArchetype}
            </Tabs.Tab>
            <Tabs.Tab value="live" leftSection={<IconFlame size={15} />}>
              {labels.tabLive}
            </Tabs.Tab>
            <Tabs.Tab value="battles" leftSection={<IconSwords size={15} />}>
              {labels.tabBattles} ({force.battleLog.length})
            </Tabs.Tab>
          </Tabs.List>

          {/* TAB 1: ORDER OF BATTLE / DATASLATE / TEAM ROSTER */}
          <Tabs.Panel value="roster">
            <Stack gap="md">
              {force.units.map((u) => {
                const rankTitle = computeUnitRankTitle(system, u.xp);
                return (
                  <Paper key={u.id} p="sm" radius="md" className="gts-rpg-vital-card">
                    <Stack gap="sm">
                      <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                        <Group gap="xs" wrap="wrap" className="gts-flex-1">
                          <label className="gts-necro-portrait-upload">
                            <Avatar
                              src={u.imageUrl || undefined}
                              size={44}
                              radius="sm"
                              color="brandBlue"
                            >
                              <IconCamera size={18} />
                            </Avatar>
                            <input
                              type="file"
                              accept="image/*"
                              hidden
                              onChange={(e) => {
                                const file = e.currentTarget.files?.[0];
                                handleUploadPortrait(u.id, file);
                                e.currentTarget.value = '';
                              }}
                            />
                          </label>

                          <TextInput
                            size="xs"
                            value={u.name}
                            onChange={(e) => {
                              const val = e.currentTarget.value;
                              updateUnit(u.id, { name: val });
                            }}
                            className="gts-rpg-role-input"
                          />

                          <Select
                            size="xs"
                            value={u.role}
                            onChange={(val) => val && updateUnit(u.id, { role: val })}
                            data={Array.from(new Set([...meta.roles, u.role])).map((r) => ({
                              value: r,
                              label: r,
                            }))}
                            className="gts-rpg-num-md"
                          />

                          {meta.archetype === CampaignArchetype.MISSION_TREE && (
                            <Select
                              size="xs"
                              value={u.veterancy}
                              onChange={(val) =>
                                val &&
                                updateUnit(u.id, { veterancy: val as CampaignUnitVeterancy })
                              }
                              data={VETERANCY_TIERS.map((v) => ({
                                value: v,
                                label: labels.veterancyLabels[v],
                              }))}
                              className="gts-rpg-num-md"
                            />
                          )}

                          <Select
                            size="xs"
                            value={u.status}
                            onChange={(val) =>
                              val && updateUnit(u.id, { status: val as CampaignUnitStatus })
                            }
                            data={UNIT_STATUSES.map((s) => ({
                              value: s,
                              label: labels.statusLabels[s],
                            }))}
                            className="gts-rpg-num-md"
                          />

                          <Badge size="xs" variant="light" color="cyan">
                            {rankTitle}
                          </Badge>
                          <Badge size="xs" variant="filled" color={getStatusColor(u.status)}>
                            {labels.statusLabels[u.status]}
                          </Badge>
                        </Group>

                        <Group gap="xs" wrap="nowrap">
                          <NumberInput
                            size="xs"
                            min={0}
                            max={5000}
                            value={u.cost}
                            onChange={(v) =>
                              updateUnit(u.id, { cost: typeof v === 'number' ? v : 0 })
                            }
                            className="gts-rpg-level-input"
                          />
                          <ActionIcon
                            size="sm"
                            variant="subtle"
                            color="red"
                            onClick={() =>
                              setForce((prev) => ({
                                ...prev,
                                units: prev.units.filter((item) => item.id !== u.id),
                              }))
                            }
                          >
                            <IconTrash size={14} />
                          </ActionIcon>
                        </Group>
                      </Group>

                      {/* Dynamic System Stat Profile Grid */}
                      <Box className="gts-necro-stat-grid">
                        {meta.statKeys.map((statKey) => (
                          <Box key={statKey} className="gts-necro-stat-cell">
                            <Text size="10px" fw={800} c="dimmed" ta="center">
                              {statKey}
                            </Text>
                            <TextInput
                              size="xs"
                              value={u.stats[statKey] || ''}
                              onChange={(e) => {
                                const val = e.currentTarget.value;
                                updateUnit(u.id, { stats: { ...u.stats, [statKey]: val } });
                              }}
                              className="gts-necro-stat-input"
                            />
                          </Box>
                        ))}
                      </Box>

                      {/* XP / Honours & Battle Scars */}
                      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
                        <Paper p="xs" radius="sm" className="gts-rpg-list-row">
                          <Stack gap={6}>
                            <Group justify="space-between" align="center" wrap="wrap" gap={4}>
                              <Group gap={6}>
                                <Badge size="sm" variant="light" color="brandBlue" ff="monospace">
                                  {meta.xpShort}: {u.xp}
                                </Badge>
                                <Button
                                  size="compact-xs"
                                  variant="light"
                                  color="brandBlue"
                                  onClick={() => updateUnit(u.id, { xp: u.xp + 1 })}
                                >
                                  +1
                                </Button>
                                <Button
                                  size="compact-xs"
                                  variant="light"
                                  color="cyan"
                                  onClick={() => updateUnit(u.id, { xp: u.xp + 3 })}
                                >
                                  +3
                                </Button>
                              </Group>

                              <Button
                                size="compact-xs"
                                color="teal"
                                disabled={u.xp < meta.spendXpCost}
                                onClick={() => handleSpendXp(u)}
                              >
                                {labels.spendXpBtn} ({meta.spendXpCost})
                              </Button>
                            </Group>

                            <TextInput
                              size="xs"
                              placeholder={labels.advancementPlaceholder}
                              value={advInputs[u.id] || ''}
                              onChange={(e) => {
                                const val = e.currentTarget.value;
                                setAdvInputs((prev) => ({ ...prev, [u.id]: val }));
                              }}
                            />

                            {u.advancements.length > 0 && (
                              <Group gap={4} wrap="wrap">
                                {u.advancements.map((adv, idx) => (
                                  <Badge
                                    key={`${adv}-${idx}`}
                                    size="xs"
                                    variant="light"
                                    color="teal"
                                    rightSection={
                                      <IconX
                                        size={10}
                                        className="gts-clickable-pill"
                                        onClick={() =>
                                          updateUnit(u.id, {
                                            advancements: u.advancements.filter(
                                              (_, i) => i !== idx
                                            ),
                                          })
                                        }
                                      />
                                    }
                                  >
                                    {adv}
                                  </Badge>
                                ))}
                              </Group>
                            )}
                          </Stack>
                        </Paper>

                        <Paper p="xs" radius="sm" className="gts-rpg-list-row">
                          <Stack gap={6}>
                            <Group justify="space-between" align="center">
                              <Group gap={6}>
                                <IconBandage size={14} className="gts-text-danger" />
                                <Text size="xs" fw={700}>
                                  {labels.scarsHeading} ({u.injuries.length})
                                </Text>
                              </Group>

                              <Button
                                size="compact-xs"
                                variant="light"
                                color="red"
                                leftSection={<IconSkull size={12} />}
                                onClick={() => handleRollScar(u)}
                              >
                                {labels.rollScarBtn}
                              </Button>
                            </Group>

                            {u.injuries.length === 0 ? (
                              <Text size="xs" c="dimmed">
                                {labels.noScarsLabel}
                              </Text>
                            ) : (
                              <Group gap={4} wrap="wrap">
                                {u.injuries.map((inj, idx) => (
                                  <Badge
                                    key={`${inj}-${idx}`}
                                    size="xs"
                                    variant="filled"
                                    color="red"
                                    rightSection={
                                      <IconX
                                        size={10}
                                        className="gts-clickable-pill"
                                        onClick={() =>
                                          updateUnit(u.id, {
                                            injuries: u.injuries.filter((_, i) => i !== idx),
                                          })
                                        }
                                      />
                                    }
                                  >
                                    {inj}
                                  </Badge>
                                ))}
                              </Group>
                            )}
                          </Stack>
                        </Paper>
                      </SimpleGrid>

                      {/* Weapons & Gear Strip */}
                      <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                        <Group gap={4} wrap="wrap" className="gts-flex-1">
                          <Text size="xs" fw={700} c="dimmed">
                            {labels.weaponsLabel}:
                          </Text>
                          {u.weapons.map((w, idx) => (
                            <Badge
                              key={`${w}-${idx}`}
                              size="xs"
                              variant="outline"
                              color="gray"
                              rightSection={
                                <IconX
                                  size={10}
                                  className="gts-clickable-pill"
                                  onClick={() =>
                                    updateUnit(u.id, {
                                      weapons: u.weapons.filter((_, i) => i !== idx),
                                    })
                                  }
                                />
                              }
                            >
                              {w}
                            </Badge>
                          ))}
                        </Group>

                        <Group gap={4} wrap="nowrap">
                          <TextInput
                            size="xs"
                            placeholder={labels.addGearPlaceholder}
                            value={gearInputs[u.id] || ''}
                            onChange={(e) => {
                              const val = e.currentTarget.value;
                              setGearInputs((prev) => ({ ...prev, [u.id]: val }));
                            }}
                            className="gts-rpg-role-input"
                          />
                          <ActionIcon
                            size="sm"
                            variant="light"
                            color="brandBlue"
                            onClick={() => {
                              const val = (gearInputs[u.id] || '').trim();
                              if (!val) return;
                              updateUnit(u.id, { weapons: [...u.weapons, val] });
                              setGearInputs((prev) => ({ ...prev, [u.id]: '' }));
                            }}
                          >
                            <IconPlus size={13} />
                          </ActionIcon>
                        </Group>
                      </Group>

                      {/* Unit Lore / Backstory */}
                      <Textarea
                        size="xs"
                        minRows={2}
                        maxRows={4}
                        autosize
                        placeholder={labels.backstoryPlaceholder}
                        value={u.backstory || ''}
                        onChange={(e) => {
                          const val = e.currentTarget.value;
                          updateUnit(u.id, { backstory: val });
                        }}
                      />
                    </Stack>
                  </Paper>
                );
              })}

              <Divider />

              <Group gap="xs" wrap="wrap">
                <TextInput
                  size="xs"
                  placeholder={labels.unitNamePlaceholder}
                  value={newUnitName}
                  onChange={(e) => setNewUnitName(e.currentTarget.value)}
                  className="gts-flex-1"
                />
                <Select
                  size="xs"
                  value={newUnitRole || meta.roles[0]}
                  onChange={(val) => val && setNewUnitRole(val)}
                  data={meta.roles.map((r) => ({ value: r, label: r }))}
                  className="gts-rpg-num-md"
                />
                <NumberInput
                  size="xs"
                  min={0}
                  max={3000}
                  value={newUnitCost}
                  onChange={(v) => setNewUnitCost(typeof v === 'number' ? v : 100)}
                  className="gts-rpg-level-input"
                />
                <Button
                  size="xs"
                  color="brandBlue"
                  leftSection={<IconPlus size={14} />}
                  onClick={() => {
                    if (!newUnitName.trim()) return;
                    const created = createStarterCampaignUnit(
                      system,
                      newUnitRole || meta.roles[0],
                      newUnitName.trim(),
                      newUnitCost
                    );
                    setForce((prev) => ({ ...prev, units: [...prev.units, created] }));
                    setNewUnitName('');
                  }}
                >
                  {labels.addUnitBtn}
                </Button>
              </Group>
            </Stack>
          </Tabs.Panel>

          {/* TAB 2: ARCHETYPE-SPECIFIC CAMPAIGN MECHANICS */}
          <Tabs.Panel value="archetype">
            {meta.archetype === CampaignArchetype.SKIRMISH_LEAGUE && (
              <SkirmishLeaguePane
                system={system}
                force={force}
                onChangeForce={setForce}
                onAwardSpp={(unit, amount, reason) => {
                  updateUnit(unit.id, { xp: unit.xp + amount });
                  setFeedback({
                    kind: 'success',
                    text: `${unit.name}: +${amount} ${meta.xpShort} (${reason})`,
                  });
                }}
                labels={labels}
              />
            )}
            {meta.archetype === CampaignArchetype.ARMY_NARRATIVE && (
              <ArmyNarrativePane force={force} onChangeForce={setForce} labels={labels} />
            )}
            {meta.archetype === CampaignArchetype.MISSION_TREE && (
              <MissionTreePane force={force} onChangeForce={setForce} labels={labels} />
            )}
          </Tabs.Panel>

          {/* TAB 3: LIVE IN-GAME COMPANION */}
          <Tabs.Panel value="live">
            <WargamingLiveCompanionPane
              system={system}
              force={force}
              onRollScar={handleRollScar}
              onAddKill={(unitId) =>
                setForce((prev) => ({
                  ...prev,
                  units: prev.units.map((u) =>
                    u.id === unitId ? { ...u, kills: u.kills + 1 } : u
                  ),
                }))
              }
              onAwardMarkedXp={(unitId, amount) =>
                setForce((prev) => ({
                  ...prev,
                  units: prev.units.map((u) =>
                    u.id === unitId ? { ...u, xp: u.xp + amount } : u
                  ),
                }))
              }
              labels={labels}
            />
          </Tabs.Panel>

          {/* TAB 4: BATTLE LOG & FORCE NOTES */}
          <Tabs.Panel value="battles">
            <Stack gap="sm">
              <Text size="sm" fw={800}>
                {labels.battleLogHeading}
              </Text>

              <Group gap="xs" wrap="wrap">
                <TextInput
                  size="xs"
                  placeholder={labels.opponentPlaceholder}
                  value={logOpp}
                  onChange={(e) => setLogOpp(e.currentTarget.value)}
                  className="gts-rpg-role-input"
                />
                <TextInput
                  size="xs"
                  placeholder={labels.scenarioPlaceholder}
                  value={logScenario}
                  onChange={(e) => setLogScenario(e.currentTarget.value)}
                  className="gts-flex-1"
                />
                <Select
                  size="xs"
                  value={logOutcome}
                  onChange={(v) => v && setLogOutcome(v as CampaignBattleOutcome)}
                  data={[
                    { value: 'Win', label: labels.outcomeLabels.Win },
                    { value: 'Loss', label: labels.outcomeLabels.Loss },
                    { value: 'Draw', label: labels.outcomeLabels.Draw },
                  ]}
                  className="gts-rpg-num-md"
                />
                <NumberInput
                  size="xs"
                  value={logTreasury}
                  onChange={(v) => setLogTreasury(typeof v === 'number' ? v : 0)}
                  className="gts-rpg-num-sm"
                />
                <NumberInput
                  size="xs"
                  value={logRep}
                  onChange={(v) => setLogRep(typeof v === 'number' ? v : 0)}
                  className="gts-rpg-num-sm"
                />
                <Button
                  size="xs"
                  color="brandBlue"
                  leftSection={<IconPlus size={13} />}
                  onClick={() => {
                    if (!logOpp.trim() && !logScenario.trim()) return;
                    const entry: CampaignForceBattleLogEntry = {
                      id: `b-${Date.now()}`,
                      date: new Date().toISOString().slice(0, 10),
                      opponent: logOpp.trim() || labels.defaultOpponent,
                      scenario: logScenario.trim() || labels.defaultScenario,
                      outcome: logOutcome,
                      treasuryDelta: logTreasury,
                      reputationDelta: logRep,
                    };
                    setForce((prev) => ({
                      ...prev,
                      treasury: Math.max(0, prev.treasury + logTreasury),
                      reputation: Math.max(0, prev.reputation + logRep),
                      battleLog: [entry, ...prev.battleLog],
                    }));
                    setLogOpp('');
                    setLogScenario('');
                  }}
                >
                  {labels.logBattleBtn}
                </Button>
              </Group>

              {force.battleLog.map((b) => (
                <Group
                  key={b.id}
                  justify="space-between"
                  align="center"
                  wrap="wrap"
                  className="gts-rpg-list-row"
                >
                  <Group gap="xs">
                    <Badge
                      size="xs"
                      variant="filled"
                      color={b.outcome === 'Win' ? 'teal' : b.outcome === 'Loss' ? 'red' : 'gray'}
                    >
                      {labels.outcomeLabels[b.outcome]}
                    </Badge>
                    <Text size="sm" fw={700}>
                      {labels.vsLabel} {b.opponent}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {b.scenario} • {b.date}
                    </Text>
                  </Group>
                  <Group gap="xs">
                    <Badge size="xs" variant="light" color="yellow" ff="monospace">
                      {b.treasuryDelta >= 0 ? `+${b.treasuryDelta}` : b.treasuryDelta}
                    </Badge>
                    <Badge size="xs" variant="light" color="cyan" ff="monospace">
                      {b.reputationDelta >= 0 ? `+${b.reputationDelta}` : b.reputationDelta}
                    </Badge>
                  </Group>
                </Group>
              ))}

              <Divider />

              <Textarea
                label={labels.notesLabel}
                placeholder={labels.notesPlaceholder}
                minRows={4}
                autosize
                value={force.notes}
                onChange={(e) => {
                  const val = e.currentTarget.value;
                  setForce((prev) => ({ ...prev, notes: val }));
                }}
              />
            </Stack>
          </Tabs.Panel>
        </Tabs>
      </Paper>

      {/* Slide-out Saved Campaign Forces Drawer */}
      <Drawer
        opened={menuOpen}
        onClose={() => setMenuOpen(false)}
        position="right"
        size="sm"
        title={labels.menuTitle}
      >
        <Stack gap="md">
          <Select
            size="xs"
            label={labels.savedForcesLabel}
            placeholder={labels.savedForcesPlaceholder}
            value={activeForceId}
            onChange={handleLoadSaved}
            data={savedForces
              .filter((f) => f.kind !== 'necromunda_gang')
              .map((f) => ({
                value: f.id,
                label: `${f.name} (${f.system} • ${f.rating})`,
              }))}
            clearable
          />

          <Divider />

          <Stack gap="xs">
            <Button
              size="xs"
              variant="default"
              fullWidth
              leftSection={<IconFilePlus size={14} />}
              onClick={() => {
                setActiveForceId(null);
                setForceName('');
                setForce(createDefaultCampaignForce(system));
                setMenuOpen(false);
                setFeedback(null);
              }}
            >
              {labels.newForceBtn}
            </Button>

            {activeForceId && onDeleteForce && (
              <Button
                size="xs"
                variant="light"
                color="red"
                fullWidth
                leftSection={<IconTrash size={14} />}
                onClick={handleDelete}
              >
                {labels.deleteForceBtn}
              </Button>
            )}
          </Stack>
        </Stack>
      </Drawer>

      {/* Import Starting Roster Modal */}
      <Modal
        opened={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        title={labels.importModalTitle}
        size="md"
        centered
      >
        <Stack gap="md">
          {uploadedRosters.length > 0 && onLoadUploadedRoster && (
            <Stack gap="xs">
              <Select
                size="xs"
                label={labels.importSelectLabel}
                placeholder={labels.importSelectPlaceholder}
                value={selectedRosterId}
                onChange={setSelectedRosterId}
                data={uploadedRosters.map((r) => ({
                  value: r.id,
                  label: `${r.name} (${r.system} • ${r.points})`,
                }))}
                clearable
              />
              <Button
                size="xs"
                color="brandBlue"
                loading={importingRoster}
                disabled={!selectedRosterId}
                leftSection={<IconFileImport size={14} />}
                onClick={handleImportSelectedRoster}
              >
                {labels.importApplyBtn}
              </Button>
              <Divider label="JSON" labelPosition="center" />
            </Stack>
          )}

          <label className="gts-clickable-pill">
            <Button
              component="span"
              size="xs"
              variant="default"
              fullWidth
              leftSection={<IconUpload size={14} />}
            >
              {labels.importFileBtn}
            </Button>
            <input
              type="file"
              accept=".json,application/json"
              hidden
              onChange={(e) => {
                const file = e.currentTarget.files?.[0];
                handleImportJsonFile(file);
                e.currentTarget.value = '';
              }}
            />
          </label>
        </Stack>
      </Modal>
    </Box>
  );
}
