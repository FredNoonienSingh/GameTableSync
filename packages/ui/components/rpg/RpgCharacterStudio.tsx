'use client';

import React, { useEffect, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Divider,
  Drawer,
  Group,
  Menu,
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
  IconBackpack,
  IconBook2,
  IconCheck,
  IconCopy,
  IconDeviceFloppy,
  IconDice5,
  IconDownload,
  IconFileImport,
  IconFilePlus,
  IconHeart,
  IconListCheck,
  IconMenu2,
  IconMinus,
  IconPlus,
  IconShield,
  IconSparkles,
  IconSword,
  IconTrash,
  IconX,
} from '@tabler/icons-react';
import { triggerFileDownload } from '../deckbuilder/deckExport';
import { RpgCampaignProgressionPane } from './RpgCampaignProgressionPane';
import {
  SUPPORTED_RPG_SYSTEMS,
  createDefaultSheet,
  formatSigned,
  getD20Mod,
  rollDamageFormula,
  rollFreeDice,
  rollSystemSkillOrAttr,
} from './diceEngine';
import {
  buildRpgFoundryJson,
  buildRpgGtsJson,
  buildRpgMarkdownSheet,
} from './rpgExport';
import { RpgCompendiumDrawer } from './RpgCompendiumDrawer';
import { RpgDiceTrayPane } from './RpgDiceTrayPane';
import { RpgImportModal } from './RpgImportModal';
import type {
  RpgAbilityEntry,
  RpgAttackEntry,
  RpgCharacterSheetData,
  RpgCharacterStudioProps,
  RpgCompendiumEntry,
  RpgDiceRollResult,
  RpgSkillEntry,
  RpgSystemId,
} from './types';

export function RpgCharacterStudio({
  savedCharacters,
  onSaveCharacter,
  onDeleteCharacter,
  onImportCharacter,
  onSearchCompendium,
  initialSystem = 'D&D 5e',
  initialCharacterId = null,
  lockSystem = false,
  backHref,
  backLabel,
  labels,
}: RpgCharacterStudioProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [compendiumOpen, setCompendiumOpen] = useState(false);
  const [system, setSystem] = useState<RpgSystemId>(
    SUPPORTED_RPG_SYSTEMS.includes(initialSystem) ? initialSystem : 'D&D 5e'
  );
  const [activeCharId, setActiveCharId] = useState<string | null>(initialCharacterId);
  const [charName, setCharName] = useState<string>('');
  const [sheet, setSheet] = useState<RpgCharacterSheetData>(() =>
    createDefaultSheet(SUPPORTED_RPG_SYSTEMS.includes(initialSystem) ? initialSystem : 'D&D 5e')
  );
  const [hydratedInitial, setHydratedInitial] = useState(false);

  const [rollMode, setRollMode] = useState<'normal' | 'adv' | 'dis'>('normal');
  const [targetDc, setTargetDc] = useState<number>(15);
  const [rollLog, setRollLog] = useState<RpgDiceRollResult[]>([]);

  // Inline quick-add form states
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillAttr, setNewSkillAttr] = useState('');
  const [newSkillVal, setNewSkillVal] = useState<number>(0);

  const [newAtkName, setNewAtkName] = useState('');
  const [newAtkMod, setNewAtkMod] = useState<number>(5);
  const [newAtkDmg, setNewAtkDmg] = useState('1d8+3');

  const [newAbilName, setNewAbilName] = useState('');
  const [newAbilCost, setNewAbilCost] = useState('');
  const [newAbilDesc, setNewAbilDesc] = useState('');

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!initialCharacterId || hydratedInitial || savedCharacters.length === 0) return;
    const found = savedCharacters.find((c) => c.id === initialCharacterId);
    if (!found) return;
    const sys = SUPPORTED_RPG_SYSTEMS.includes(found.system as RpgSystemId)
      ? (found.system as RpgSystemId)
      : initialSystem;
    setSystem(sys);
    setActiveCharId(found.id);
    setCharName(found.name);
    setSheet({ ...createDefaultSheet(sys), ...(found.sheet || {}) });
    setHydratedInitial(true);
  }, [initialCharacterId, hydratedInitial, savedCharacters, initialSystem]);

  const pushRoll = (result: RpgDiceRollResult) => {
    setRollLog((prev) => [result, ...prev].slice(0, 30));
  };

  const handleSystemChange = (nextVal: string | null) => {
    if (!nextVal) return;
    const nextSys = nextVal as RpgSystemId;
    setSystem(nextSys);
    setActiveCharId(null);
    setCharName('');
    setSheet(createDefaultSheet(nextSys));
    setFeedback(null);
  };

  const handleLoadCharacter = (charId: string | null) => {
    if (!charId) return;
    const found = savedCharacters.find((c) => c.id === charId);
    if (!found) return;
    const sys = SUPPORTED_RPG_SYSTEMS.includes(found.system as RpgSystemId)
      ? (found.system as RpgSystemId)
      : 'D&D 5e';
    setSystem(sys);
    setActiveCharId(found.id);
    setCharName(found.name);
    setSheet({ ...createDefaultSheet(sys), ...(found.sheet || {}) });
    setMenuOpen(false);
    setFeedback(null);
  };

  const handleSave = async () => {
    if (!onSaveCharacter) return;
    const trimmed = charName.trim() || `${sheet.roleOrClass || system} Hero`;
    setSaving(true);
    setFeedback(null);
    try {
      const saved = await onSaveCharacter({
        id: activeCharId,
        name: trimmed,
        system,
        subtitle: sheet.roleOrClass || '',
        level: sheet.level || 1,
        sheet,
      });
      if (saved) {
        setActiveCharId(saved.id);
        setCharName(saved.name);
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
    if (!activeCharId || !onDeleteCharacter) return;
    const ok = await onDeleteCharacter(activeCharId);
    if (ok) {
      setActiveCharId(null);
      setCharName('');
      setSheet(createDefaultSheet(system));
      setMenuOpen(false);
      setFeedback({ kind: 'success', text: labels.deletedToast });
    }
  };

  const adjustHp = (delta: number) => {
    setSheet((prev) => ({
      ...prev,
      hpCurrent: Math.max(0, Math.min(prev.hpMax + 50, prev.hpCurrent + delta)),
    }));
  };

  const adjustResource = (key: string, delta: number) => {
    setSheet((prev) => ({
      ...prev,
      resources: prev.resources.map((r) =>
        r.key === key
          ? { ...r, current: Math.max(0, Math.min(Math.max(r.max, 99), r.current + delta)) }
          : r
      ),
    }));
  };

  const updateAttribute = (key: string, value: number) => {
    setSheet((prev) => ({
      ...prev,
      attributes: prev.attributes.map((a) => (a.key === key ? { ...a, value } : a)),
    }));
  };

  const addSkill = () => {
    if (!newSkillName.trim()) return;
    const defaultAttr =
      newSkillAttr.trim() ||
      (system === 'DSA 5' ? 'MU,IN,GE' : sheet.attributes[0]?.key || 'STR');
    const entry: RpgSkillEntry = {
      id: `sk-${Date.now()}`,
      name: newSkillName.trim(),
      attrKey: defaultAttr,
      value: newSkillVal,
      proficient: true,
    };
    setSheet((prev) => ({ ...prev, skills: [...prev.skills, entry] }));
    setNewSkillName('');
  };

  const addAttack = () => {
    if (!newAtkName.trim()) return;
    const entry: RpgAttackEntry = {
      id: `atk-${Date.now()}`,
      name: newAtkName.trim(),
      attackValue: newAtkMod,
      damageFormula: newAtkDmg.trim() || '1d6',
    };
    setSheet((prev) => ({ ...prev, attacks: [...prev.attacks, entry] }));
    setNewAtkName('');
  };

  const addAbility = () => {
    if (!newAbilName.trim()) return;
    const entry: RpgAbilityEntry = {
      id: `ab-${Date.now()}`,
      name: newAbilName.trim(),
      cost: newAbilCost.trim() || undefined,
      description: newAbilDesc.trim(),
    };
    setSheet((prev) => ({ ...prev, abilities: [...prev.abilities, entry] }));
    setNewAbilName('');
    setNewAbilCost('');
    setNewAbilDesc('');
  };

  const handleRollAttack = (atk: RpgAttackEntry) => {
    if (system === 'Call of Cthulhu 7e') {
      pushRoll(
        rollSystemSkillOrAttr({
          system,
          label: atk.name,
          skill: { id: atk.id, name: atk.name, attrKey: 'DEX', value: atk.attackValue },
          allAttributes: sheet.attributes,
        })
      );
      return;
    }
    if (system === 'DSA 5') {
      pushRoll(
        rollSystemSkillOrAttr({
          system,
          label: `${atk.name} (AT)`,
          attribute: { key: 'AT', label: 'AT', value: atk.attackValue },
          allAttributes: sheet.attributes,
        })
      );
      return;
    }
    pushRoll(
      rollSystemSkillOrAttr({
        system,
        label: atk.name,
        skill: { id: atk.id, name: atk.name, attrKey: 'REF', value: atk.attackValue },
        allAttributes: sheet.attributes,
        mode: rollMode,
        targetDc,
      })
    );
  };

  const handleAddCompendiumEntry = (entry: RpgCompendiumEntry) => {
    if (entry.add_target === 'attack') {
      setSheet((prev) => ({
        ...prev,
        attacks: [
          ...prev.attacks,
          {
            id: `cmp-atk-${Date.now()}`,
            name: entry.name,
            attackValue: entry.default_value ?? 5,
            damageFormula: entry.damage_formula || '1d6',
            notes: entry.subtitle || '',
          },
        ],
      }));
    } else if (entry.add_target === 'skill') {
      setSheet((prev) => ({
        ...prev,
        skills: [
          ...prev.skills,
          {
            id: `cmp-sk-${Date.now()}`,
            name: entry.name,
            attrKey: entry.attr_key || prev.attributes[0]?.key || 'STR',
            value: entry.default_value ?? 5,
            proficient: true,
          },
        ],
      }));
    } else if (entry.add_target === 'equipment') {
      setSheet((prev) => ({
        ...prev,
        equipment: prev.equipment
          ? `${prev.equipment}, ${entry.name}`
          : entry.name,
      }));
    } else {
      setSheet((prev) => ({
        ...prev,
        abilities: [
          ...prev.abilities,
          {
            id: `cmp-ab-${Date.now()}`,
            name: entry.name,
            cost: entry.cost || entry.subtitle || '',
            description: entry.description || '',
          },
        ],
      }));
    }
    setFeedback({
      kind: 'success',
      text: `${entry.name} — ${labels.compendiumAddedToast || labels.savedToast}`,
    });
  };

  const isD20System = system === 'D&D 5e' || system === 'Pathfinder 2e';
  const savedCharOptions = savedCharacters
    .filter((c) => (!lockSystem ? true : c.system === system))
    .map((c) => ({ value: c.id, label: `${c.name} (${c.system})` }));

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

            <Badge size="sm" variant="light" color="brandBlue">
              {system}
            </Badge>

            <TextInput
              size="xs"
              placeholder={labels.characterNamePlaceholder}
              value={charName}
              onChange={(e) => setCharName(e.currentTarget.value)}
              className="gts-md-deckname-input"
            />

            <TextInput
              size="xs"
              placeholder={labels.classPlaceholder}
              value={sheet.roleOrClass}
              onChange={(e) => {
                const val = e.currentTarget.value;
                setSheet((prev) => ({ ...prev, roleOrClass: val }));
              }}
              className="gts-rpg-role-input"
            />

            <NumberInput
              size="xs"
              min={0}
              max={99999}
              prefix={system === 'DSA 5' ? 'AP ' : `${labels.levelLabel} `}
              value={sheet.level}
              onChange={(val) =>
                setSheet((prev) => ({ ...prev, level: typeof val === 'number' ? val : 1 }))
              }
              className="gts-rpg-level-input"
            />
          </Group>

          <Group gap="xs" align="center" wrap="wrap">
            {onSearchCompendium && (
              <Button
                size="xs"
                variant="light"
                color="cyan"
                leftSection={<IconBook2 size={14} />}
                onClick={() => setCompendiumOpen(true)}
              >
                {labels.compendiumBtn || 'Compendium'}
              </Button>
            )}

            {onImportCharacter && (
              <Button
                size="xs"
                variant="default"
                leftSection={<IconFileImport size={14} />}
                onClick={() => setImportOpen(true)}
              >
                {labels.importBtn || 'Import'}
              </Button>
            )}

            <Menu shadow="md" width={250} position="bottom-end">
              <Menu.Target>
                <Button
                  size="xs"
                  variant="default"
                  leftSection={<IconDownload size={14} />}
                >
                  {labels.exportMenuLabel || 'Export'}
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item
                  leftSection={<IconDownload size={14} />}
                  onClick={() => {
                    const safe = (charName.trim() || system)
                      .toLowerCase()
                      .replace(/[^a-z0-9\-_]+/g, '_');
                    triggerFileDownload(
                      `${safe || 'character'}_gts.json`,
                      buildRpgGtsJson(system, charName, sheet),
                      'application/json;charset=utf-8'
                    );
                  }}
                >
                  {labels.exportGtsJsonBtn || 'Download GameTableSync (.json)'}
                </Menu.Item>
                <Menu.Item
                  leftSection={<IconDownload size={14} />}
                  onClick={() => {
                    const safe = (charName.trim() || system)
                      .toLowerCase()
                      .replace(/[^a-z0-9\-_]+/g, '_');
                    triggerFileDownload(
                      `${safe || 'character'}_foundry.json`,
                      buildRpgFoundryJson(system, charName, sheet),
                      'application/json;charset=utf-8'
                    );
                  }}
                >
                  {labels.exportFoundryJsonBtn || 'Download Foundry VTT (.json)'}
                </Menu.Item>
                <Menu.Item
                  leftSection={<IconCopy size={14} />}
                  onClick={() => {
                    const md = buildRpgMarkdownSheet(system, charName, sheet);
                    if (typeof navigator !== 'undefined' && navigator.clipboard) {
                      navigator.clipboard.writeText(md).catch(() => {});
                    }
                    setFeedback({ kind: 'success', text: labels.copiedToast || labels.savedToast });
                  }}
                >
                  {labels.exportMarkdownBtn || 'Copy Markdown Sheet'}
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>

            {onSaveCharacter && (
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

            <Tooltip label={labels.characterMenuTitle}>
              <ActionIcon
                size="md"
                variant="default"
                onClick={() => setMenuOpen(true)}
                aria-label={labels.characterMenuTitle}
              >
                <IconMenu2 size={16} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Group>
      </Paper>

      {feedback && (
        <Notification
          color={feedback.kind === 'success' ? 'teal' : 'red'}
          icon={feedback.kind === 'success' ? <IconCheck size={16} /> : <IconX size={16} />}
          onClose={() => setFeedback(null)}
          withBorder
        >
          {feedback.text}
        </Notification>
      )}

      {/* 2-Pane Full-Width RPG Workspace: Character Sheet | Live Dice Tray */}
      <Box className="gts-rpg-workspace">
        <Stack gap="sm" className="gts-rpg-sheet-pane">
          {/* Vitals & System Resources Strip */}
          <Paper p="sm" radius="md" className="gts-panel-card">
            <SimpleGrid cols={{ base: 2, sm: 3, lg: 4 }} spacing="xs">
              {/* HP Card */}
              <Paper p="xs" radius="sm" className="gts-rpg-vital-card">
                <Group justify="space-between" mb={4}>
                  <Group gap={4}>
                    <IconHeart size={14} className="gts-text-danger" />
                    <Text size="xs" fw={700}>
                      {labels.hpLabel}
                    </Text>
                  </Group>
                  <Text size="xs" ff="monospace" fw={800}>
                    {sheet.hpCurrent} / {sheet.hpMax}
                  </Text>
                </Group>
                <Group gap={4} wrap="nowrap">
                  <ActionIcon size="xs" variant="default" onClick={() => adjustHp(-1)}>
                    <IconMinus size={11} />
                  </ActionIcon>
                  <NumberInput
                    size="xs"
                    min={1}
                    max={999}
                    value={sheet.hpMax}
                    onChange={(v) =>
                      setSheet((prev) => ({
                        ...prev,
                        hpMax: typeof v === 'number' ? v : prev.hpMax,
                      }))
                    }
                    className="gts-flex-1"
                  />
                  <ActionIcon size="xs" variant="light" color="teal" onClick={() => adjustHp(1)}>
                    <IconPlus size={11} />
                  </ActionIcon>
                </Group>
              </Paper>

              {/* Defense (AC / RS / SP / Dodge) */}
              <Paper p="xs" radius="sm" className="gts-rpg-vital-card">
                <Group justify="space-between" mb={4}>
                  <Group gap={4}>
                    <IconShield size={14} className="gts-text-accent" />
                    <Text size="xs" fw={700}>
                      {sheet.defenseLabel || labels.defenseLabel}
                    </Text>
                  </Group>
                  <Text size="xs" ff="monospace" c="dimmed">
                    {sheet.speedOrInitiative}
                  </Text>
                </Group>
                <NumberInput
                  size="xs"
                  min={0}
                  max={99}
                  value={sheet.defenseValue}
                  onChange={(v) =>
                    setSheet((prev) => ({
                      ...prev,
                      defenseValue: typeof v === 'number' ? v : 0,
                    }))
                  }
                />
              </Paper>

              {/* System-Specific Resources (Sanity, Luck, AsP, KaP, Humanity, Hero Points) */}
              {sheet.resources.map((res) => (
                <Paper key={res.key} p="xs" radius="sm" className="gts-rpg-vital-card">
                  <Group justify="space-between" mb={4}>
                    <Text size="xs" fw={700} lineClamp={1}>
                      {res.label}
                    </Text>
                    <Text size="xs" ff="monospace" fw={800}>
                      {res.current} / {res.max}
                    </Text>
                  </Group>
                  <Group gap={4} justify="space-between">
                    <ActionIcon
                      size="xs"
                      variant="default"
                      onClick={() => adjustResource(res.key, -1)}
                    >
                      <IconMinus size={11} />
                    </ActionIcon>
                    <ActionIcon
                      size="xs"
                      variant="light"
                      color="brandBlue"
                      onClick={() => adjustResource(res.key, 1)}
                    >
                      <IconPlus size={11} />
                    </ActionIcon>
                  </Group>
                </Paper>
              ))}
            </SimpleGrid>
          </Paper>

          {/* Core Attributes Grid (Click to Roll) */}
          <Paper p="sm" radius="md" className="gts-panel-card">
            <Group justify="space-between" align="center" mb="xs">
              <Text size="xs" fw={800} tt="uppercase">
                {labels.attributesHeading}
              </Text>
              <Text size="xs" c="dimmed">
                {labels.clickToRollHint}
              </Text>
            </Group>

            <SimpleGrid cols={{ base: 3, sm: 4, md: 6, lg: 8 }} spacing="xs">
              {sheet.attributes.map((attr) => (
                <Paper key={attr.key} p="xs" radius="sm" className="gts-rpg-attr-tile">
                  <Stack gap={4} align="center">
                    <Button
                      size="compact-xs"
                      variant="subtle"
                      color="brandBlue"
                      leftSection={<IconDice5 size={12} />}
                      onClick={() =>
                        pushRoll(
                          rollSystemSkillOrAttr({
                            system,
                            label: attr.label,
                            attribute: attr,
                            allAttributes: sheet.attributes,
                            mode: rollMode,
                            targetDc,
                          })
                        )
                      }
                    >
                      {attr.label}
                    </Button>

                    <NumberInput
                      size="xs"
                      min={1}
                      max={99}
                      value={attr.value}
                      onChange={(val) =>
                        updateAttribute(attr.key, typeof val === 'number' ? val : 10)
                      }
                      hideControls
                      className="gts-rpg-attr-input"
                    />

                    {isD20System && (
                      <Badge size="xs" variant="light" color="cyan" ff="monospace">
                        {formatSigned(getD20Mod(attr.value))}
                      </Badge>
                    )}
                  </Stack>
                </Paper>
              ))}
            </SimpleGrid>
          </Paper>

          {/* Main Sheet Tabs: Skills | Attacks | Abilities | Inventory & Notes */}
          <Paper p="sm" radius="md" className="gts-panel-card">
            <Tabs defaultValue="skills" variant="outline" radius="sm" className="gts-scroll-tabs">
              <Tabs.List mb="sm">
                <Tabs.Tab value="skills" leftSection={<IconListCheck size={14} />}>
                  {labels.tabSkills} ({sheet.skills.length})
                </Tabs.Tab>
                <Tabs.Tab value="attacks" leftSection={<IconSword size={14} />}>
                  {labels.tabAttacks} ({sheet.attacks.length})
                </Tabs.Tab>
                <Tabs.Tab value="abilities" leftSection={<IconSparkles size={14} />}>
                  {labels.tabAbilities} ({sheet.abilities.length})
                </Tabs.Tab>
                <Tabs.Tab value="inventory" leftSection={<IconBackpack size={14} />}>
                  {labels.tabInventory}
                </Tabs.Tab>
                <Tabs.Tab value="progression" leftSection={<IconAward size={14} />}>
                  {labels.tabProgression || 'Campaign'}
                </Tabs.Tab>
              </Tabs.List>

              {/* SKILLS / TALENTS */}
              <Tabs.Panel value="skills">
                <Stack gap="xs">
                  {sheet.skills.map((sk) => (
                    <Group
                      key={sk.id}
                      justify="space-between"
                      align="center"
                      wrap="nowrap"
                      className="gts-rpg-list-row"
                    >
                      <Group gap="xs" wrap="nowrap" className="gts-flex-1">
                        <Button
                          size="compact-xs"
                          variant="light"
                          color="brandBlue"
                          leftSection={<IconDice5 size={13} />}
                          onClick={() =>
                            pushRoll(
                              rollSystemSkillOrAttr({
                                system,
                                label: sk.name,
                                skill: sk,
                                allAttributes: sheet.attributes,
                                mode: rollMode,
                                targetDc,
                              })
                            )
                          }
                        >
                          {sk.name}
                        </Button>
                        <Badge size="xs" variant="outline" color="gray" ff="monospace">
                          {sk.attrKey}
                        </Badge>
                      </Group>

                      <Group gap="xs" wrap="nowrap">
                        <NumberInput
                          size="xs"
                          min={-10}
                          max={99}
                          value={sk.value}
                          onChange={(val) =>
                            setSheet((prev) => ({
                              ...prev,
                              skills: prev.skills.map((item) =>
                                item.id === sk.id
                                  ? { ...item, value: typeof val === 'number' ? val : 0 }
                                  : item
                              ),
                            }))
                          }
                          className="gts-rpg-num-sm"
                        />
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          color="red"
                          onClick={() =>
                            setSheet((prev) => ({
                              ...prev,
                              skills: prev.skills.filter((item) => item.id !== sk.id),
                            }))
                          }
                        >
                          <IconTrash size={13} />
                        </ActionIcon>
                      </Group>
                    </Group>
                  ))}

                  <Divider my={4} />

                  <Group gap="xs" align="flex-end" wrap="wrap">
                    <TextInput
                      size="xs"
                      placeholder={labels.skillNamePlaceholder}
                      value={newSkillName}
                      onChange={(e) => setNewSkillName(e.currentTarget.value)}
                      className="gts-flex-1"
                    />
                    <TextInput
                      size="xs"
                      placeholder={system === 'DSA 5' ? 'MU,IN,GE' : 'DEX'}
                      value={newSkillAttr}
                      onChange={(e) => setNewSkillAttr(e.currentTarget.value)}
                      className="gts-rpg-num-md"
                    />
                    <NumberInput
                      size="xs"
                      value={newSkillVal}
                      onChange={(v) => setNewSkillVal(typeof v === 'number' ? v : 0)}
                      className="gts-rpg-num-sm"
                    />
                    <Button
                      size="xs"
                      variant="light"
                      leftSection={<IconPlus size={13} />}
                      onClick={addSkill}
                    >
                      {labels.addSkillBtn}
                    </Button>
                  </Group>
                </Stack>
              </Tabs.Panel>

              {/* ATTACKS & WEAPONS */}
              <Tabs.Panel value="attacks">
                <Stack gap="xs">
                  {sheet.attacks.map((atk) => (
                    <Group
                      key={atk.id}
                      justify="space-between"
                      align="center"
                      wrap="wrap"
                      className="gts-rpg-list-row"
                    >
                      <Stack gap={2} className="gts-flex-1">
                        <Text size="sm" fw={700}>
                          {atk.name}
                        </Text>
                        {atk.notes && (
                          <Text size="xs" c="dimmed">
                            {atk.notes}
                          </Text>
                        )}
                      </Stack>

                      <Group gap="xs" wrap="nowrap">
                        <Button
                          size="compact-xs"
                          variant="light"
                          color="brandBlue"
                          leftSection={<IconSword size={12} />}
                          onClick={() => handleRollAttack(atk)}
                        >
                          {labels.rollAttackBtn} ({atk.attackValue})
                        </Button>
                        <Button
                          size="compact-xs"
                          variant="light"
                          color="orange"
                          leftSection={<IconDice5 size={12} />}
                          onClick={() =>
                            pushRoll(rollDamageFormula(atk.damageFormula, `${atk.name} DMG`))
                          }
                        >
                          {labels.rollDamageBtn} ({atk.damageFormula})
                        </Button>
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          color="red"
                          onClick={() =>
                            setSheet((prev) => ({
                              ...prev,
                              attacks: prev.attacks.filter((item) => item.id !== atk.id),
                            }))
                          }
                        >
                          <IconTrash size={13} />
                        </ActionIcon>
                      </Group>
                    </Group>
                  ))}

                  <Divider my={4} />

                  <Group gap="xs" wrap="wrap">
                    <TextInput
                      size="xs"
                      placeholder={labels.attackNamePlaceholder}
                      value={newAtkName}
                      onChange={(e) => setNewAtkName(e.currentTarget.value)}
                      className="gts-flex-1"
                    />
                    <NumberInput
                      size="xs"
                      value={newAtkMod}
                      onChange={(v) => setNewAtkMod(typeof v === 'number' ? v : 0)}
                      className="gts-rpg-num-sm"
                    />
                    <TextInput
                      size="xs"
                      placeholder={labels.damagePlaceholder}
                      value={newAtkDmg}
                      onChange={(e) => setNewAtkDmg(e.currentTarget.value)}
                      className="gts-rpg-num-md"
                    />
                    <Button
                      size="xs"
                      variant="light"
                      leftSection={<IconPlus size={13} />}
                      onClick={addAttack}
                    >
                      {labels.addAttackBtn}
                    </Button>
                  </Group>
                </Stack>
              </Tabs.Panel>

              {/* SPELLS & ABILITIES */}
              <Tabs.Panel value="abilities">
                <Stack gap="xs">
                  {sheet.abilities.map((ab) => (
                    <Paper key={ab.id} p="xs" radius="sm" className="gts-rpg-vital-card">
                      <Group justify="space-between" align="flex-start" wrap="nowrap">
                        <Stack gap={2} className="gts-flex-1">
                          <Group gap="xs">
                            <Text size="sm" fw={700}>
                              {ab.name}
                            </Text>
                            {ab.cost && (
                              <Badge size="xs" variant="light" color="cyan">
                                {ab.cost}
                              </Badge>
                            )}
                          </Group>
                          <Text size="xs" c="dimmed">
                            {ab.description}
                          </Text>
                        </Stack>
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          color="red"
                          onClick={() =>
                            setSheet((prev) => ({
                              ...prev,
                              abilities: prev.abilities.filter((item) => item.id !== ab.id),
                            }))
                          }
                        >
                          <IconTrash size={13} />
                        </ActionIcon>
                      </Group>
                    </Paper>
                  ))}

                  <Divider my={4} />

                  <Stack gap="xs">
                    <Group gap="xs" wrap="wrap">
                      <TextInput
                        size="xs"
                        placeholder={labels.abilityNamePlaceholder}
                        value={newAbilName}
                        onChange={(e) => setNewAbilName(e.currentTarget.value)}
                        className="gts-flex-1"
                      />
                      <TextInput
                        size="xs"
                        placeholder={labels.abilityCostPlaceholder}
                        value={newAbilCost}
                        onChange={(e) => setNewAbilCost(e.currentTarget.value)}
                        className="gts-rpg-num-md"
                      />
                    </Group>
                    <Group gap="xs" wrap="nowrap">
                      <TextInput
                        size="xs"
                        placeholder={labels.abilityDescPlaceholder}
                        value={newAbilDesc}
                        onChange={(e) => setNewAbilDesc(e.currentTarget.value)}
                        className="gts-flex-1"
                      />
                      <Button
                        size="xs"
                        variant="light"
                        leftSection={<IconPlus size={13} />}
                        onClick={addAbility}
                      >
                        {labels.addAbilityBtn}
                      </Button>
                    </Group>
                  </Stack>
                </Stack>
              </Tabs.Panel>

              {/* INVENTORY & NOTES */}
              <Tabs.Panel value="inventory">
                <Stack gap="sm">
                  <Textarea
                    label={labels.equipmentLabel}
                    placeholder={labels.equipmentPlaceholder}
                    minRows={4}
                    autosize
                    value={sheet.equipment}
                    onChange={(e) => {
                      const val = e.currentTarget.value;
                      setSheet((prev) => ({ ...prev, equipment: val }));
                    }}
                  />
                  <Textarea
                    label={labels.notesLabel}
                    placeholder={labels.notesPlaceholder}
                    minRows={5}
                    autosize
                    value={sheet.notes}
                    onChange={(e) => {
                      const val = e.currentTarget.value;
                      setSheet((prev) => ({ ...prev, notes: val }));
                    }}
                  />
                </Stack>
              </Tabs.Panel>

              {/* CAMPAIGN PROGRESSION (ARCHETYPE D & E) */}
              <Tabs.Panel value="progression">
                <RpgCampaignProgressionPane
                  system={system}
                  sheet={sheet}
                  onChangeSheet={setSheet}
                  onFeedback={(msg) => setFeedback({ kind: 'success', text: msg })}
                  labels={labels}
                />
              </Tabs.Panel>
            </Tabs>
          </Paper>
        </Stack>

        {/* Right Pane: Live System-Aware Dice Tray */}
        <RpgDiceTrayPane
          system={system}
          rollMode={rollMode}
          onRollModeChange={setRollMode}
          targetDc={targetDc}
          onTargetDcChange={setTargetDc}
          rollLog={rollLog}
          onQuickRoll={(sides) => pushRoll(rollFreeDice(sides))}
          onClearLog={() => setRollLog([])}
          labels={labels}
        />
      </Box>

      {/* Slide-out Character Menu Drawer */}
      <Drawer
        opened={menuOpen}
        onClose={() => setMenuOpen(false)}
        position="right"
        size="sm"
        title={labels.characterMenuTitle}
      >
        <Stack gap="md">
          {!lockSystem && (
            <Select
              size="xs"
              label={labels.systemLabel}
              value={system}
              onChange={handleSystemChange}
              data={SUPPORTED_RPG_SYSTEMS.map((s) => ({ value: s, label: s }))}
            />
          )}

          <Select
            size="xs"
            label={labels.savedCharactersLabel}
            placeholder={labels.savedCharactersPlaceholder}
            value={activeCharId}
            onChange={handleLoadCharacter}
            data={savedCharOptions}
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
                setActiveCharId(null);
                setCharName('');
                setSheet(createDefaultSheet(system));
                setMenuOpen(false);
                setFeedback(null);
              }}
            >
              {labels.newCharacterBtn}
            </Button>

            {activeCharId && onDeleteCharacter && (
              <Button
                size="xs"
                variant="light"
                color="red"
                fullWidth
                leftSection={<IconTrash size={14} />}
                onClick={handleDelete}
              >
                {labels.deleteCharacterBtn}
              </Button>
            )}
          </Stack>
        </Stack>
      </Drawer>

      {onImportCharacter && (
        <RpgImportModal
          opened={importOpen}
          onClose={() => setImportOpen(false)}
          system={system}
          onImportCharacter={onImportCharacter}
          onApplyImported={(res) => {
            setCharName(res.name);
            setSheet({ ...createDefaultSheet(system), ...(res.sheet || {}) });
            setFeedback({
              kind: 'success',
              text: labels.importedToast || labels.savedToast,
            });
          }}
          labels={labels}
        />
      )}
      {onSearchCompendium && (
        <RpgCompendiumDrawer
          opened={compendiumOpen}
          onClose={() => setCompendiumOpen(false)}
          system={system}
          onSearchCompendium={onSearchCompendium}
          onAddEntryToSheet={handleAddCompendiumEntry}
          labels={labels}
        />
      )}
    </Box>
  );
}
