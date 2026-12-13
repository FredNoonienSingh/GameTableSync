'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActionIcon,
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
  IconVault,
  IconX,
} from '@tabler/icons-react';
import {
  NECROMUNDA_HOUSES,
  NECROMUNDA_STAT_KEYS,
  compressImageToDataUrl,
  computeGangRating,
  computeGangWealth,
  computeVaultValue,
  createDefaultNecromundaGang,
  createStarterFighter,
  parseRosterToNecromundaGang,
  rollD66LastingInjury,
} from './necromundaEngine';
import { NecromundaLiveBattlePane } from './NecromundaLiveBattlePane';
import type {
  NecromundaBattleLogEntry,
  NecromundaCompanionStudioProps,
  NecromundaFighter,
  NecromundaFighterRole,
  NecromundaFighterStatus,
  NecromundaGangData,
  NecromundaHouse,
  NecromundaTerritory,
  NecromundaVaultItem,
} from './types';

const FIGHTER_ROLES: NecromundaFighterRole[] = [
  'Leader',
  'Champion',
  'Specialist',
  'Ganger',
  'Juve',
  'Prospect',
  'Brute',
  'Hanger-on',
];

const FIGHTER_STATUSES: NecromundaFighterStatus[] = [
  'Active',
  'In Recovery',
  'Captured',
  'Dead',
];

const VAULT_CATEGORIES: NecromundaVaultItem['category'][] = [
  'Weapon',
  'Wargear',
  'Ammo',
  'Bionic',
  'Relic',
];

function getStatusColor(status: NecromundaFighterStatus): string {
  if (status === 'Active') return 'teal';
  if (status === 'In Recovery') return 'yellow';
  if (status === 'Captured') return 'orange';
  return 'red';
}

export function NecromundaCompanionStudio({
  savedGangs,
  uploadedRosters = [],
  onLoadUploadedRoster,
  onSaveGang,
  onDeleteGang,
  initialGangId = null,
  backHref,
  backLabel,
  labels,
}: NecromundaCompanionStudioProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [selectedRosterId, setSelectedRosterId] = useState<string | null>(null);
  const [importingRoster, setImportingRoster] = useState(false);
  const [activeGangId, setActiveGangId] = useState<string | null>(initialGangId);
  const [gangName, setGangName] = useState<string>('');
  const [gang, setGang] = useState<NecromundaGangData>(() =>
    createDefaultNecromundaGang('House Escher')
  );
  const [hydratedInitial, setHydratedInitial] = useState(false);

  // Per-fighter quick input states
  const [advInputs, setAdvInputs] = useState<Record<string, string>>({});
  const [gearInputs, setGearInputs] = useState<Record<string, string>>({});

  // Add Fighter form
  const [newFighterName, setNewFighterName] = useState('');
  const [newFighterRole, setNewFighterRole] = useState<NecromundaFighterRole>('Ganger');
  const [newFighterCost, setNewFighterCost] = useState<number>(75);

  // Add Vault Item form
  const [newVaultName, setNewVaultName] = useState('');
  const [newVaultCat, setNewVaultCat] = useState<NecromundaVaultItem['category']>('Wargear');
  const [newVaultCost, setNewVaultCost] = useState<number>(25);

  // Add Territory form
  const [newTerrName, setNewTerrName] = useState('');
  const [newTerrBoon, setNewTerrBoon] = useState('');
  const [newTerrDice, setNewTerrDice] = useState<number>(1);

  // Battle Log form
  const [logOpp, setLogOpp] = useState('');
  const [logScenario, setLogScenario] = useState('');
  const [logOutcome, setLogOutcome] = useState<'Win' | 'Loss' | 'Draw'>('Win');
  const [logCredits, setLogCredits] = useState<number>(60);
  const [logRep, setLogRep] = useState<number>(1);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!initialGangId || hydratedInitial || savedGangs.length === 0) return;
    const found = savedGangs.find((g) => g.id === initialGangId);
    if (!found) return;
    setActiveGangId(found.id);
    setGangName(found.name);
    const house = NECROMUNDA_HOUSES.includes(found.house as NecromundaHouse)
      ? (found.house as NecromundaHouse)
      : 'House Escher';
    setGang({ ...createDefaultNecromundaGang(house), ...(found.gang || {}), house });
    setHydratedInitial(true);
  }, [initialGangId, hydratedInitial, savedGangs]);

  const rating = useMemo(() => computeGangRating(gang), [gang]);
  const vaultValue = useMemo(() => computeVaultValue(gang), [gang]);
  const wealth = useMemo(() => computeGangWealth(gang), [gang]);

  const activeCount = gang.fighters.filter((f) => f.status === 'Active').length;
  const recoveryCount = gang.fighters.filter((f) => f.status === 'In Recovery').length;
  const capturedCount = gang.fighters.filter((f) => f.status === 'Captured').length;

  const updateFighter = (id: string, patch: Partial<NecromundaFighter>) => {
    setGang((prev) => ({
      ...prev,
      fighters: prev.fighters.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const handleUploadFighterPortrait = async (fighterId: string, file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 360, 0.78);
      updateFighter(fighterId, { imageUrl: dataUrl });
    } catch {
      setFeedback({ kind: 'error', text: labels.saveErrorToast });
    }
  };

  const applyImportedRosterData = (rawData: unknown) => {
    const parsed = parseRosterToNecromundaGang(rawData);
    setActiveGangId(null);
    setGangName(parsed.name);
    setGang(parsed.gang);
    setImportModalOpen(false);
    setFeedback({
      kind: 'success',
      text: `${parsed.name} — ${labels.importSuccessToast || labels.savedToast}`,
    });
  };

  const handleImportSelectedRoster = async () => {
    if (!selectedRosterId || !onLoadUploadedRoster) return;
    setImportingRoster(true);
    try {
      const detail = await onLoadUploadedRoster(selectedRosterId);
      if (!detail?.roster_data) {
        setFeedback({ kind: 'error', text: labels.importErrorToast || labels.saveErrorToast });
        return;
      }
      applyImportedRosterData(detail.roster_data);
    } catch {
      setFeedback({ kind: 'error', text: labels.importErrorToast || labels.saveErrorToast });
    } finally {
      setImportingRoster(false);
    }
  };

  const handleImportJsonFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsedJson = JSON.parse(text);
      applyImportedRosterData(parsedJson);
    } catch {
      setFeedback({ kind: 'error', text: labels.importErrorToast || labels.saveErrorToast });
    }
  };

  const handleRollD66Injury = (fighter: NecromundaFighter) => {
    const res = rollD66LastingInjury();
    setGang((prev) => ({
      ...prev,
      fighters: prev.fighters.map((f) => {
        if (f.id !== fighter.id) return f;
        const nextStatus: NecromundaFighterStatus = res.setsDead
          ? 'Dead'
          : res.setsRecovery
            ? 'In Recovery'
            : f.status;
        const nextInjuries = res.addsScar
          ? [...f.injuries, `${res.name} (D66:${res.roll})`]
          : f.injuries;
        return {
          ...f,
          status: nextStatus,
          xp: f.xp + (res.xpBonus || 0),
          injuries: nextInjuries,
        };
      }),
    }));
    setFeedback({
      kind: res.setsDead ? 'error' : res.addsScar || res.setsRecovery ? 'info' : 'success',
      text: `${fighter.name} — D66 ${res.roll}: ${res.name} — ${res.effect}`,
    });
  };

  const handleSpendXpAdvancement = (fighter: NecromundaFighter) => {
    const advText =
      (advInputs[fighter.id] || '').trim() ||
      labels.defaultAdvancementText ||
      '+1 Stat / Skill';
    if (fighter.xp < 6) return;
    updateFighter(fighter.id, {
      xp: fighter.xp - 6,
      cost: fighter.cost + 20,
      advancements: [...fighter.advancements, advText],
    });
    setAdvInputs((prev) => ({ ...prev, [fighter.id]: '' }));
    setFeedback({
      kind: 'success',
      text: `${fighter.name}: ${advText} (-6 ${labels.xpLabel}, +20 ${labels.currencyUnit || 'Cr'})`,
    });
  };

  const handleAddFighter = () => {
    if (!newFighterName.trim()) return;
    const starter = createStarterFighter(gang.house, newFighterRole, newFighterName.trim());
    starter.cost = newFighterCost;
    setGang((prev) => ({ ...prev, fighters: [...prev.fighters, starter] }));
    setNewFighterName('');
  };

  const handleAddVaultItem = () => {
    if (!newVaultName.trim()) return;
    const item: NecromundaVaultItem = {
      id: `v-${Date.now()}`,
      name: newVaultName.trim(),
      category: newVaultCat,
      cost: newVaultCost,
      quantity: 1,
    };
    setGang((prev) => ({ ...prev, vault: [...prev.vault, item] }));
    setNewVaultName('');
  };

  const handleAddTerritory = () => {
    if (!newTerrName.trim()) return;
    const terr: NecromundaTerritory = {
      id: `t-${Date.now()}`,
      name: newTerrName.trim(),
      boon: newTerrBoon.trim(),
      incomeDice: newTerrDice,
      incomeMultiplier: 10,
      controlled: true,
    };
    setGang((prev) => ({ ...prev, territories: [...prev.territories, terr] }));
    setNewTerrName('');
    setNewTerrBoon('');
  };

  const handleCollectTerritoryIncome = (terr: NecromundaTerritory) => {
    let sum = 0;
    for (let i = 0; i < Math.max(1, terr.incomeDice); i += 1) {
      sum += Math.floor(Math.random() * 6) + 1;
    }
    const earned = sum * (terr.incomeMultiplier || 10);
    setGang((prev) => ({ ...prev, credits: prev.credits + earned }));
    setFeedback({
      kind: 'success',
      text: `${terr.name}: +${earned} Cr (${terr.incomeDice}D6×${terr.incomeMultiplier})`,
    });
  };

  const handleLogBattle = () => {
    if (!logOpp.trim() && !logScenario.trim()) return;
    const entry: NecromundaBattleLogEntry = {
      id: `b-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      opponent: logOpp.trim() || labels.defaultOpponent || '—',
      scenario: logScenario.trim() || labels.defaultScenario || '—',
      outcome: logOutcome,
      creditsEarned: logCredits,
      reputationDelta: logRep,
      notes: '',
    };
    setGang((prev) => ({
      ...prev,
      credits: Math.max(0, prev.credits + logCredits),
      reputation: Math.max(0, prev.reputation + logRep),
      battleLog: [entry, ...prev.battleLog],
    }));
    setLogOpp('');
    setLogScenario('');
  };

  const handleSave = async () => {
    if (!onSaveGang) return;
    const trimmed = gangName.trim() || `${gang.house} Gang`;
    setSaving(true);
    setFeedback(null);
    try {
      const saved = await onSaveGang({
        id: activeGangId,
        name: trimmed,
        house: gang.house,
        rating,
        gang,
      });
      if (saved) {
        setActiveGangId(saved.id);
        setGangName(saved.name);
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
    if (!activeGangId || !onDeleteGang) return;
    const ok = await onDeleteGang(activeGangId);
    if (ok) {
      setActiveGangId(null);
      setGangName('');
      setGang(createDefaultNecromundaGang('House Escher'));
      setMenuOpen(false);
      setFeedback({ kind: 'success', text: labels.deletedToast });
    }
  };

  const handleLoadGang = (gangId: string | null) => {
    if (!gangId) return;
    const found = savedGangs.find((g) => g.id === gangId);
    if (!found) return;
    const house = NECROMUNDA_HOUSES.includes(found.house as NecromundaHouse)
      ? (found.house as NecromundaHouse)
      : 'House Escher';
    setActiveGangId(found.id);
    setGangName(found.name);
    setGang({ ...createDefaultNecromundaGang(house), ...(found.gang || {}), house });
    setMenuOpen(false);
  };

  return (
    <Box className="gts-md-studio-shell">
      {/* Slim Top Bar */}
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

            <Badge size="sm" variant="light" color="orange">
              {labels.eyebrow}
            </Badge>

            <TextInput
              size="xs"
              placeholder={labels.gangNamePlaceholder}
              value={gangName}
              onChange={(e) => setGangName(e.currentTarget.value)}
              className="gts-md-deckname-input"
            />

            <Select
              size="xs"
              value={gang.house}
              onChange={(val) =>
                val && setGang((prev) => ({ ...prev, house: val as NecromundaHouse }))
              }
              data={NECROMUNDA_HOUSES.map((h) => ({ value: h, label: h }))}
              className="gts-md-format-select"
            />

            <Badge size="sm" variant="light" color="brandBlue" ff="monospace">
              {labels.ratingLabel}: {rating} Cr
            </Badge>

            <Badge size="sm" variant="outline" color="yellow" ff="monospace">
              {labels.wealthLabel}: {wealth} Cr
            </Badge>
          </Group>

          <Group gap="xs" align="center" wrap="wrap">
            <Button
              size="xs"
              variant="default"
              leftSection={<IconFileImport size={14} />}
              onClick={() => setImportModalOpen(true)}
            >
              {labels.importRosterBtn || 'Import Roster'}
            </Button>

            {onSaveGang && (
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

            <Tooltip label={labels.gangMenuTitle}>
              <ActionIcon
                size="md"
                variant="default"
                onClick={() => setMenuOpen(true)}
                aria-label={labels.gangMenuTitle}
              >
                <IconMenu2 size={16} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Group>
      </Paper>

      {feedback && (
        <Notification
          color={feedback.kind === 'success' ? 'teal' : feedback.kind === 'error' ? 'red' : 'yellow'}
          icon={feedback.kind === 'success' ? <IconCheck size={16} /> : <IconDice5 size={16} />}
          onClose={() => setFeedback(null)}
          withBorder
        >
          {feedback.text}
        </Notification>
      )}

      {/* Gang Economy & Post-Battle Action Bar */}
      <Paper p="sm" radius="md" className="gts-panel-card">
        <Group justify="space-between" align="center" gap="sm" wrap="wrap">
          <Group gap="md" wrap="wrap">
            {/* Credits Stash */}
            <Group gap={6} wrap="nowrap">
              <IconCoins size={16} className="gts-ygo-star-icon" />
              <Text size="xs" fw={700}>
                {labels.creditsLabel}:
              </Text>
              <ActionIcon
                size="xs"
                variant="default"
                onClick={() =>
                  setGang((prev) => ({ ...prev, credits: Math.max(0, prev.credits - 10) }))
                }
              >
                <IconMinus size={11} />
              </ActionIcon>
              <NumberInput
                size="xs"
                min={0}
                max={99999}
                value={gang.credits}
                onChange={(v) =>
                  setGang((prev) => ({ ...prev, credits: typeof v === 'number' ? v : 0 }))
                }
                className="gts-rpg-num-sm"
              />
              <ActionIcon
                size="xs"
                variant="light"
                color="teal"
                onClick={() => setGang((prev) => ({ ...prev, credits: prev.credits + 10 }))}
              >
                <IconPlus size={11} />
              </ActionIcon>
              <Button
                size="compact-xs"
                variant="subtle"
                color="teal"
                onClick={() => setGang((prev) => ({ ...prev, credits: prev.credits + 50 }))}
              >
                +50
              </Button>
            </Group>

            {/* Reputation */}
            <Group gap={6} wrap="nowrap">
              <IconAward size={16} className="gts-text-accent" />
              <Text size="xs" fw={700}>
                {labels.reputationLabel}:
              </Text>
              <ActionIcon
                size="xs"
                variant="default"
                onClick={() =>
                  setGang((prev) => ({ ...prev, reputation: Math.max(0, prev.reputation - 1) }))
                }
              >
                <IconMinus size={11} />
              </ActionIcon>
              <Badge size="sm" variant="filled" color="cyan" ff="monospace">
                {gang.reputation}
              </Badge>
              <ActionIcon
                size="xs"
                variant="light"
                color="cyan"
                onClick={() => setGang((prev) => ({ ...prev, reputation: prev.reputation + 1 }))}
              >
                <IconPlus size={11} />
              </ActionIcon>
            </Group>

            {/* Live Fighter Status Pills */}
            <Group gap={6}>
              <Badge size="xs" variant="light" color="teal">
                {labels.statusLabels.Active}: {activeCount}
              </Badge>
              {recoveryCount > 0 && (
                <Badge size="xs" variant="light" color="yellow">
                  {labels.statusLabels['In Recovery']}: {recoveryCount}
                </Badge>
              )}
              {capturedCount > 0 && (
                <Badge size="xs" variant="light" color="orange">
                  {labels.statusLabels.Captured}: {capturedCount}
                </Badge>
              )}
            </Group>
          </Group>

          {/* Post-Battle Quick Sequence Buttons */}
          <Group gap="xs" wrap="wrap">
            <Button
              size="compact-xs"
              variant="light"
              color="brandBlue"
              leftSection={<IconPlus size={13} />}
              onClick={() => {
                setGang((prev) => ({
                  ...prev,
                  fighters: prev.fighters.map((f) =>
                    f.status === 'Active' ? { ...f, xp: f.xp + 1 } : f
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
              disabled={recoveryCount === 0}
              onClick={() => {
                setGang((prev) => ({
                  ...prev,
                  fighters: prev.fighters.map((f) =>
                    f.status === 'In Recovery' ? { ...f, status: 'Active' } : f
                  ),
                }));
              }}
            >
              {labels.recoverAllBtn}
            </Button>
          </Group>
        </Group>
      </Paper>

      {/* Main 4-Tab Necromunda Campaign Workspace */}
      <Paper p="sm" radius="md" className="gts-panel-card">
        <Tabs defaultValue="fighters" variant="outline" radius="sm" className="gts-scroll-tabs">
          <Tabs.List mb="md">
            <Tabs.Tab value="fighters" leftSection={<IconUsers size={15} />}>
              {labels.tabFighters} ({gang.fighters.length})
            </Tabs.Tab>
            <Tabs.Tab value="live" leftSection={<IconFlame size={15} />}>
              {labels.tabLiveBattle || 'Live In-Game'}
            </Tabs.Tab>
            <Tabs.Tab value="vault" leftSection={<IconVault size={15} />}>
              {labels.tabVault} ({gang.vault.length})
            </Tabs.Tab>
            <Tabs.Tab value="territories" leftSection={<IconMapPin size={15} />}>
              {labels.tabTerritories} ({gang.territories.length})
            </Tabs.Tab>
            <Tabs.Tab value="battles" leftSection={<IconSwords size={15} />}>
              {labels.tabBattleLog} ({gang.battleLog.length})
            </Tabs.Tab>
          </Tabs.List>

          {/* TAB 1: FIGHTERS (ROSTER, 12 STATS, XP, ADVANCEMENTS, D66 BATTLE SCARS) */}
          <Tabs.Panel value="fighters">
            <Stack gap="md">
              {gang.fighters.map((f) => (
                <Paper key={f.id} p="sm" radius="md" className="gts-rpg-vital-card">
                  <Stack gap="sm">
                    {/* Fighter Header + Painted Model Portrait Upload */}
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                      <Group gap="xs" wrap="wrap" className="gts-flex-1">
                        <label className="gts-necro-portrait-upload">
                          <Avatar
                            src={f.imageUrl || undefined}
                            size={46}
                            radius="sm"
                            color="orange"
                          >
                            <IconCamera size={18} />
                          </Avatar>
                          <input
                            type="file"
                            accept="image/*"
                            hidden
                            onChange={(e) => {
                              const file = e.currentTarget.files?.[0];
                              handleUploadFighterPortrait(f.id, file);
                              e.currentTarget.value = '';
                            }}
                          />
                        </label>
                        <TextInput
                          size="xs"
                          value={f.name}
                          onChange={(e) => {
                            const val = e.currentTarget.value;
                            updateFighter(f.id, { name: val });
                          }}
                          className="gts-rpg-role-input"
                        />
                        <Select
                          size="xs"
                          value={f.role}
                          onChange={(val) =>
                            val && updateFighter(f.id, { role: val as NecromundaFighterRole })
                          }
                          data={FIGHTER_ROLES.map((r) => ({ value: r, label: r }))}
                          className="gts-rpg-num-md"
                        />
                        <Select
                          size="xs"
                          value={f.status}
                          onChange={(val) =>
                            val && updateFighter(f.id, { status: val as NecromundaFighterStatus })
                          }
                          data={FIGHTER_STATUSES.map((s) => ({
                            value: s,
                            label: labels.statusLabels[s],
                          }))}
                          className="gts-rpg-num-md"
                        />
                        <Badge size="xs" variant="filled" color={getStatusColor(f.status)}>
                          {labels.statusLabels[f.status]}
                        </Badge>
                      </Group>

                      <Group gap="xs" wrap="nowrap">
                        <NumberInput
                          size="xs"
                          suffix=" Cr"
                          min={0}
                          max={2000}
                          value={f.cost}
                          onChange={(v) =>
                            updateFighter(f.id, { cost: typeof v === 'number' ? v : 0 })
                          }
                          className="gts-rpg-level-input"
                        />
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          color="red"
                          onClick={() =>
                            setGang((prev) => ({
                              ...prev,
                              fighters: prev.fighters.filter((item) => item.id !== f.id),
                            }))
                          }
                        >
                          <IconTrash size={14} />
                        </ActionIcon>
                      </Group>
                    </Group>

                    {/* Full 12-Stat Necromunda Profile Grid */}
                    <Box className="gts-necro-stat-grid">
                      {NECROMUNDA_STAT_KEYS.map((statKey) => (
                        <Box key={statKey} className="gts-necro-stat-cell">
                          <Text size="10px" fw={800} c="dimmed" ta="center">
                            {statKey}
                          </Text>
                          <TextInput
                            size="xs"
                            value={f.stats[statKey]}
                            onChange={(e) => {
                              const val = e.currentTarget.value;
                              updateFighter(f.id, {
                                stats: { ...f.stats, [statKey]: val },
                              });
                            }}
                            className="gts-necro-stat-input"
                          />
                        </Box>
                      ))}
                    </Box>

                    {/* XP & Advancements + Lasting Injuries (Battle Scars) */}
                    <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
                      {/* XP & Advancements */}
                      <Paper p="xs" radius="sm" className="gts-rpg-list-row">
                        <Stack gap={6}>
                          <Group justify="space-between" align="center">
                            <Group gap={6}>
                              <Badge size="sm" variant="light" color="brandBlue" ff="monospace">
                                {labels.xpLabel}: {f.xp}
                              </Badge>
                              <Button
                                size="compact-xs"
                                variant="light"
                                color="brandBlue"
                                onClick={() => updateFighter(f.id, { xp: f.xp + 1 })}
                              >
                                +1
                              </Button>
                              <Button
                                size="compact-xs"
                                variant="light"
                                color="cyan"
                                onClick={() => updateFighter(f.id, { xp: f.xp + 2 })}
                              >
                                +2
                              </Button>
                            </Group>

                            <Button
                              size="compact-xs"
                              color="teal"
                              disabled={f.xp < 6}
                              onClick={() => handleSpendXpAdvancement(f)}
                            >
                              {labels.spendXpBtn} (6 XP)
                            </Button>
                          </Group>

                          <TextInput
                            size="xs"
                            placeholder={labels.advancementPlaceholder}
                            value={advInputs[f.id] || ''}
                            onChange={(e) => {
                              const val = e.currentTarget.value;
                              setAdvInputs((prev) => ({ ...prev, [f.id]: val }));
                            }}
                          />

                          {f.advancements.length > 0 && (
                            <Group gap={4} wrap="wrap">
                              {f.advancements.map((adv, idx) => (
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
                                        updateFighter(f.id, {
                                          advancements: f.advancements.filter((_, i) => i !== idx),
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

                      {/* Lasting Injuries / Battle Scars */}
                      <Paper p="xs" radius="sm" className="gts-rpg-list-row">
                        <Stack gap={6}>
                          <Group justify="space-between" align="center">
                            <Group gap={6}>
                              <IconBandage size={14} className="gts-text-danger" />
                              <Text size="xs" fw={700}>
                                {labels.injuriesHeading} ({f.injuries.length})
                              </Text>
                            </Group>

                            <Button
                              size="compact-xs"
                              variant="light"
                              color="red"
                              leftSection={<IconSkull size={12} />}
                              onClick={() => handleRollD66Injury(f)}
                            >
                              {labels.rollInjuryBtn}
                            </Button>
                          </Group>

                          {f.injuries.length === 0 ? (
                            <Text size="xs" c="dimmed">
                              {labels.noInjuriesLabel}
                            </Text>
                          ) : (
                            <Group gap={4} wrap="wrap">
                              {f.injuries.map((inj, idx) => (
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
                                        updateFighter(f.id, {
                                          injuries: f.injuries.filter((_, i) => i !== idx),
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

                    {/* Weapons & Skills Strip */}
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                      <Group gap={4} wrap="wrap" className="gts-flex-1">
                        <Text size="xs" fw={700} c="dimmed">
                          {labels.weaponsLabel}:
                        </Text>
                        {f.weapons.map((w, idx) => (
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
                                  updateFighter(f.id, {
                                    weapons: f.weapons.filter((_, i) => i !== idx),
                                  })
                                }
                              />
                            }
                          >
                            {w}
                          </Badge>
                        ))}
                        {f.skills.map((sk, idx) => (
                          <Badge key={`sk-${sk}-${idx}`} size="xs" variant="light" color="grape">
                            {sk}
                          </Badge>
                        ))}
                      </Group>

                      <Group gap={4} wrap="nowrap">
                        <TextInput
                          size="xs"
                          placeholder={labels.addGearPlaceholder}
                          value={gearInputs[f.id] || ''}
                          onChange={(e) => {
                            const val = e.currentTarget.value;
                            setGearInputs((prev) => ({ ...prev, [f.id]: val }));
                          }}
                          className="gts-rpg-role-input"
                        />
                        <ActionIcon
                          size="sm"
                          variant="light"
                          color="brandBlue"
                          onClick={() => {
                            const val = (gearInputs[f.id] || '').trim();
                            if (!val) return;
                            updateFighter(f.id, { weapons: [...f.weapons, val] });
                            setGearInputs((prev) => ({ ...prev, [f.id]: '' }));
                          }}
                        >
                          <IconPlus size={13} />
                        </ActionIcon>
                      </Group>
                    </Group>

                    {/* Fighter Backstory / Lore */}
                    <Textarea
                      size="xs"
                      minRows={2}
                      maxRows={4}
                      autosize
                      placeholder={
                        labels.backstoryPlaceholder ||
                        'Short backstory, model lore & Underhive deeds...'
                      }
                      value={f.backstory || ''}
                      onChange={(e) => {
                        const val = e.currentTarget.value;
                        updateFighter(f.id, { backstory: val });
                      }}
                    />
                  </Stack>
                </Paper>
              ))}

              <Divider />

              {/* Recruit New Fighter Row */}
              <Group gap="xs" wrap="wrap">
                <TextInput
                  size="xs"
                  placeholder={labels.fighterNamePlaceholder}
                  value={newFighterName}
                  onChange={(e) => setNewFighterName(e.currentTarget.value)}
                  className="gts-flex-1"
                />
                <Select
                  size="xs"
                  value={newFighterRole}
                  onChange={(val) => val && setNewFighterRole(val as NecromundaFighterRole)}
                  data={FIGHTER_ROLES.map((r) => ({ value: r, label: r }))}
                  className="gts-rpg-num-md"
                />
                <NumberInput
                  size="xs"
                  suffix=" Cr"
                  min={0}
                  max={1000}
                  value={newFighterCost}
                  onChange={(v) => setNewFighterCost(typeof v === 'number' ? v : 75)}
                  className="gts-rpg-level-input"
                />
                <Button
                  size="xs"
                  color="brandBlue"
                  leftSection={<IconPlus size={14} />}
                  onClick={handleAddFighter}
                >
                  {labels.addFighterBtn}
                </Button>
              </Group>
            </Stack>
          </Tabs.Panel>

          {/* TAB 1B: LIVE IN-GAME BATTLE COMPANION */}
          <Tabs.Panel value="live">
            <NecromundaLiveBattlePane
              fighters={gang.fighters}
              onRollD66Injury={handleRollD66Injury}
              onBottleResult={(msg, bottled) =>
                setFeedback({ kind: bottled ? 'error' : 'success', text: msg })
              }
              labels={labels}
            />
          </Tabs.Panel>

          {/* TAB 2: GANG VAULT / STASH */}
          <Tabs.Panel value="vault">
            <Stack gap="sm">
              <Group justify="space-between" align="center">
                <Text size="sm" fw={800}>
                  {labels.vaultHeading}
                </Text>
                <Badge size="sm" variant="light" color="yellow" ff="monospace">
                  {labels.vaultValueLabel}: {vaultValue} Cr
                </Badge>
              </Group>

              {gang.vault.map((item) => (
                <Group
                  key={item.id}
                  justify="space-between"
                  align="center"
                  wrap="wrap"
                  className="gts-rpg-list-row"
                >
                  <Group gap="xs" className="gts-flex-1">
                    <Badge size="xs" variant="light" color="cyan">
                      {item.category}
                    </Badge>
                    <Text size="sm" fw={700}>
                      {item.name}
                    </Text>
                    <Badge size="xs" variant="outline" color="gray" ff="monospace">
                      {item.cost} Cr
                    </Badge>
                  </Group>

                  <Group gap="xs" wrap="nowrap">
                    <ActionIcon
                      size="xs"
                      variant="default"
                      onClick={() =>
                        setGang((prev) => ({
                          ...prev,
                          vault: prev.vault
                            .map((v) => (v.id === item.id ? { ...v, quantity: v.quantity - 1 } : v))
                            .filter((v) => v.quantity > 0),
                        }))
                      }
                    >
                      <IconMinus size={11} />
                    </ActionIcon>
                    <Text size="xs" fw={800} ff="monospace">
                      ×{item.quantity}
                    </Text>
                    <ActionIcon
                      size="xs"
                      variant="light"
                      color="teal"
                      onClick={() =>
                        setGang((prev) => ({
                          ...prev,
                          vault: prev.vault.map((v) =>
                            v.id === item.id ? { ...v, quantity: v.quantity + 1 } : v
                          ),
                        }))
                      }
                    >
                      <IconPlus size={11} />
                    </ActionIcon>
                    <ActionIcon
                      size="sm"
                      variant="subtle"
                      color="red"
                      onClick={() =>
                        setGang((prev) => ({
                          ...prev,
                          vault: prev.vault.filter((v) => v.id !== item.id),
                        }))
                      }
                    >
                      <IconTrash size={13} />
                    </ActionIcon>
                  </Group>
                </Group>
              ))}

              <Divider />

              <Group gap="xs" wrap="wrap">
                <TextInput
                  size="xs"
                  placeholder={labels.vaultItemNamePlaceholder}
                  value={newVaultName}
                  onChange={(e) => setNewVaultName(e.currentTarget.value)}
                  className="gts-flex-1"
                />
                <Select
                  size="xs"
                  value={newVaultCat}
                  onChange={(val) => val && setNewVaultCat(val as NecromundaVaultItem['category'])}
                  data={VAULT_CATEGORIES.map((c) => ({ value: c, label: c }))}
                  className="gts-rpg-num-md"
                />
                <NumberInput
                  size="xs"
                  suffix=" Cr"
                  min={0}
                  max={2000}
                  value={newVaultCost}
                  onChange={(v) => setNewVaultCost(typeof v === 'number' ? v : 25)}
                  className="gts-rpg-level-input"
                />
                <Button
                  size="xs"
                  variant="light"
                  leftSection={<IconPlus size={13} />}
                  onClick={handleAddVaultItem}
                >
                  {labels.addVaultItemBtn}
                </Button>
              </Group>
            </Stack>
          </Tabs.Panel>

          {/* TAB 3: TERRITORIES & BOONS */}
          <Tabs.Panel value="territories">
            <Stack gap="sm">
              <Text size="sm" fw={800}>
                {labels.territoriesHeading}
              </Text>

              {gang.territories.map((terr) => (
                <Group
                  key={terr.id}
                  justify="space-between"
                  align="center"
                  wrap="wrap"
                  className="gts-rpg-list-row"
                >
                  <Stack gap={2} className="gts-flex-1">
                    <Group gap="xs">
                      <Text size="sm" fw={700}>
                        {terr.name}
                      </Text>
                      <Badge size="xs" variant="light" color="yellow" ff="monospace">
                        {terr.incomeDice}D6×{terr.incomeMultiplier} Cr
                      </Badge>
                    </Group>
                    {terr.boon && (
                      <Text size="xs" c="dimmed">
                        {terr.boon}
                      </Text>
                    )}
                  </Stack>

                  <Group gap="xs" wrap="nowrap">
                    <Button
                      size="compact-xs"
                      variant="light"
                      color="teal"
                      leftSection={<IconCoins size={12} />}
                      onClick={() => handleCollectTerritoryIncome(terr)}
                    >
                      {labels.collectIncomeBtn}
                    </Button>
                    <ActionIcon
                      size="sm"
                      variant="subtle"
                      color="red"
                      onClick={() =>
                        setGang((prev) => ({
                          ...prev,
                          territories: prev.territories.filter((t) => t.id !== terr.id),
                        }))
                      }
                    >
                      <IconTrash size={13} />
                    </ActionIcon>
                  </Group>
                </Group>
              ))}

              <Divider />

              <Group gap="xs" wrap="wrap">
                <TextInput
                  size="xs"
                  placeholder={labels.territoryNamePlaceholder}
                  value={newTerrName}
                  onChange={(e) => setNewTerrName(e.currentTarget.value)}
                  className="gts-rpg-role-input"
                />
                <TextInput
                  size="xs"
                  placeholder={labels.territoryBoonPlaceholder}
                  value={newTerrBoon}
                  onChange={(e) => setNewTerrBoon(e.currentTarget.value)}
                  className="gts-flex-1"
                />
                <NumberInput
                  size="xs"
                  suffix=" D6"
                  min={1}
                  max={6}
                  value={newTerrDice}
                  onChange={(v) => setNewTerrDice(typeof v === 'number' ? v : 1)}
                  className="gts-rpg-num-sm"
                />
                <Button
                  size="xs"
                  variant="light"
                  leftSection={<IconPlus size={13} />}
                  onClick={handleAddTerritory}
                >
                  {labels.addTerritoryBtn}
                </Button>
              </Group>
            </Stack>
          </Tabs.Panel>

          {/* TAB 4: CAMPAIGN BATTLE LOG & NOTES */}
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
                  onChange={(v) => v && setLogOutcome(v as 'Win' | 'Loss' | 'Draw')}
                  data={[
                    { value: 'Win', label: labels.outcomeLabels.Win },
                    { value: 'Loss', label: labels.outcomeLabels.Loss },
                    { value: 'Draw', label: labels.outcomeLabels.Draw },
                  ]}
                  className="gts-rpg-num-md"
                />
                <NumberInput
                  size="xs"
                  suffix=" Cr"
                  value={logCredits}
                  onChange={(v) => setLogCredits(typeof v === 'number' ? v : 0)}
                  className="gts-rpg-level-input"
                />
                <NumberInput
                  size="xs"
                  prefix="Rep "
                  value={logRep}
                  onChange={(v) => setLogRep(typeof v === 'number' ? v : 0)}
                  className="gts-rpg-num-sm"
                />
                <Button
                  size="xs"
                  color="brandBlue"
                  leftSection={<IconPlus size={13} />}
                  onClick={handleLogBattle}
                >
                  {labels.logBattleBtn}
                </Button>
              </Group>

              {gang.battleLog.map((b) => (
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
                      {labels.vsLabel || 'vs.'} {b.opponent}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {b.scenario} • {b.date}
                    </Text>
                  </Group>
                  <Group gap="xs">
                    <Badge size="xs" variant="light" color="yellow" ff="monospace">
                      {b.creditsEarned >= 0 ? `+${b.creditsEarned}` : b.creditsEarned} Cr
                    </Badge>
                    <Badge size="xs" variant="light" color="cyan" ff="monospace">
                      Rep {b.reputationDelta >= 0 ? `+${b.reputationDelta}` : b.reputationDelta}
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
                value={gang.notes}
                onChange={(e) => {
                  const val = e.currentTarget.value;
                  setGang((prev) => ({ ...prev, notes: val }));
                }}
              />
            </Stack>
          </Tabs.Panel>
        </Tabs>
      </Paper>

      {/* Slide-out Gang Menu Drawer */}
      <Drawer
        opened={menuOpen}
        onClose={() => setMenuOpen(false)}
        position="right"
        size="sm"
        title={labels.gangMenuTitle}
      >
        <Stack gap="md">
          <Select
            size="xs"
            label={labels.savedGangsLabel}
            placeholder={labels.savedGangsPlaceholder}
            value={activeGangId}
            onChange={handleLoadGang}
            data={savedGangs.map((g) => ({
              value: g.id,
              label: `${g.name} (${g.house} • ${g.rating} Cr)`,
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
                setActiveGangId(null);
                setGangName('');
                setGang(createDefaultNecromundaGang(gang.house));
                setMenuOpen(false);
                setFeedback(null);
              }}
            >
              {labels.newGangBtn}
            </Button>

            {activeGangId && onDeleteGang && (
              <Button
                size="xs"
                variant="light"
                color="red"
                fullWidth
                leftSection={<IconTrash size={14} />}
                onClick={handleDelete}
              >
                {labels.deleteGangBtn}
              </Button>
            )}
          </Stack>
        </Stack>
      </Drawer>

      {/* Import Starting Gang from Uploaded Roster or NewRecruit/YakTribe JSON */}
      <Modal
        opened={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        title={labels.importModalTitle || 'Import Starting Gang'}
        size="md"
        centered
      >
        <Stack gap="md">
          {uploadedRosters.length > 0 && onLoadUploadedRoster && (
            <Stack gap="xs">
              <Select
                size="xs"
                label={labels.importUploadedSelectLabel || 'From your uploaded Army Lists'}
                placeholder={labels.importUploadedSelectPlaceholder || 'Select an uploaded roster...'}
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
                {labels.importUploadedApplyBtn || 'Use Selected Roster as Starting Gang'}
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
              {labels.importFileBtn || 'Upload NewRecruit / YakTribe (.json)'}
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
