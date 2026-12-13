'use client';

import React, { useState } from 'react';
import {
  ActionIcon,
  Badge,
  Button,
  Checkbox,
  Divider,
  Group,
  NumberInput,
  Paper,
  Progress,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import {
  IconAward,
  IconBandage,
  IconCoins,
  IconDice5,
  IconHeartBroken,
  IconMinus,
  IconPlus,
  IconSkull,
  IconTrash,
  IconUsers,
  IconX,
} from '@tabler/icons-react';
import { createDefaultRpgProgression, rollDie, rollGigCriticalInjury } from './diceEngine';
import type {
  RpgCampaignProgressionData,
  RpgCharacterSheetData,
  RpgContactEntry,
  RpgStudioLabels,
  RpgSystemId,
} from './types';

export interface RpgCampaignProgressionPaneProps {
  system: RpgSystemId;
  sheet: RpgCharacterSheetData;
  onChangeSheet: (updater: (prev: RpgCharacterSheetData) => RpgCharacterSheetData) => void;
  onFeedback?: (msg: string) => void;
  labels: RpgStudioLabels;
}

const DSA_CONDITION_KEYS = ['Schmerz', 'Betäubung', 'Furcht', 'Paralyse', 'Verwirrung'] as const;

export function RpgCampaignProgressionPane({
  system,
  sheet,
  onChangeSheet,
  onFeedback,
  labels,
}: RpgCampaignProgressionPaneProps) {
  const prog: RpgCampaignProgressionData = {
    ...createDefaultRpgProgression(system),
    ...(sheet.campaignProgression || {}),
    dsaConditions: {
      ...createDefaultRpgProgression(system).dsaConditions,
      ...(sheet.campaignProgression?.dsaConditions || {}),
    },
  };

  const [itemInput, setItemInput] = useState('');
  const [scarInput, setScarInput] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactRole, setContactRole] = useState('');
  const [contactConn, setContactConn] = useState<number>(3);
  const [contactLoy, setContactLoy] = useState<number>(2);

  const patchProg = (patch: Partial<RpgCampaignProgressionData>) => {
    onChangeSheet((prev) => ({
      ...prev,
      campaignProgression: {
        ...createDefaultRpgProgression(system),
        ...(prev.campaignProgression || {}),
        ...patch,
      },
    }));
  };

  const isHeroicLevel = system === 'D&D 5e' || system === 'Pathfinder 2e';
  const isCoc = system === 'Call of Cthulhu 7e';
  const isDsa = system === 'DSA 5';
  const isGigCyber = system === 'Shadowrun' || system === 'Cyberpunk RED';

  // =========================================================================
  // ARCHETYPE D: Heroic Level-Based RPGs (D&D 5e & Pathfinder 2e)
  // =========================================================================
  if (isHeroicLevel) {
    const xpPct =
      prog.xpTarget > 0 ? Math.min(100, Math.round((prog.xpCurrent / prog.xpTarget) * 100)) : 0;

    return (
      <Stack gap="md">
        <Paper p="sm" radius="md" className="gts-rpg-vital-card">
          <Stack gap="xs">
            <Group justify="space-between" align="center" wrap="wrap" gap="xs">
              <Group gap="xs">
                <IconAward size={16} className="gts-text-accent" />
                <Text size="sm" fw={800}>
                  {labels.progXpHeading || 'XP & Milestone Progression'}
                </Text>
                <Badge size="sm" variant="filled" color="brandBlue" ff="monospace">
                  {labels.levelLabel} {sheet.level}
                </Badge>
              </Group>

              <Button
                size="compact-xs"
                color="teal"
                leftSection={<IconPlus size={12} />}
                onClick={() => {
                  const nextLv = sheet.level + 1;
                  onChangeSheet((prev) => ({
                    ...prev,
                    level: nextLv,
                    campaignProgression: {
                      ...prog,
                      xpCurrent: system === 'Pathfinder 2e' ? Math.max(0, prog.xpCurrent - 1000) : prog.xpCurrent,
                    },
                  }));
                  onFeedback?.(`${labels.levelLabel} ${nextLv}!`);
                }}
              >
                {labels.progMilestoneBtn || 'Milestone Level Up'}
              </Button>
            </Group>

            <Progress value={xpPct} size="sm" radius="xl" color="teal" />

            <Group justify="space-between" align="center" wrap="wrap" gap="xs">
              <Group gap="xs" wrap="nowrap">
                <NumberInput
                  size="xs"
                  min={0}
                  max={999999}
                  value={prog.xpCurrent}
                  onChange={(v) => patchProg({ xpCurrent: typeof v === 'number' ? v : 0 })}
                  className="gts-rpg-level-input"
                />
                <Text size="xs" c="dimmed">
                  /
                </Text>
                <NumberInput
                  size="xs"
                  min={100}
                  max={999999}
                  value={prog.xpTarget}
                  onChange={(v) => patchProg({ xpTarget: typeof v === 'number' ? v : 1000 })}
                  className="gts-rpg-level-input"
                />
                <Button
                  size="compact-xs"
                  variant="light"
                  onClick={() => patchProg({ xpCurrent: prog.xpCurrent + 100 })}
                >
                  +100 XP
                </Button>
              </Group>

              <Group gap={6} wrap="nowrap">
                <IconCoins size={15} className="gts-ygo-star-icon" />
                <Text size="xs" fw={700}>
                  {labels.progTreasuryLabel || 'Gold (GP)'}:
                </Text>
                <NumberInput
                  size="xs"
                  min={0}
                  max={999999}
                  value={prog.goldOrCash}
                  onChange={(v) => patchProg({ goldOrCash: typeof v === 'number' ? v : 0 })}
                  className="gts-rpg-level-input"
                />
              </Group>
            </Group>
          </Stack>
        </Paper>

        {/* Death Saves (5e) or Dying / Wounded (PF2e) */}
        <Paper p="sm" radius="md" className="gts-rpg-vital-card">
          <Stack gap="xs">
            <Group gap="xs">
              <IconHeartBroken size={16} className="gts-text-danger" />
              <Text size="sm" fw={800}>
                {labels.progSurvivalHeading || 'Survival & Death Saves'}
              </Text>
            </Group>

            {system === 'D&D 5e' ? (
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                <Group gap="xs">
                  <Text size="xs" fw={700}>
                    {labels.progDeathSuccessLabel || 'Successes'}:
                  </Text>
                  {[1, 2, 3].map((pip) => (
                    <Button
                      key={`ds-s-${pip}`}
                      size="compact-xs"
                      variant={prog.deathSavesSuccess >= pip ? 'filled' : 'default'}
                      color="teal"
                      onClick={() =>
                        patchProg({
                          deathSavesSuccess: prog.deathSavesSuccess === pip ? pip - 1 : pip,
                        })
                      }
                    >
                      {pip}
                    </Button>
                  ))}
                </Group>
                <Group gap="xs">
                  <Text size="xs" fw={700}>
                    {labels.progDeathFailLabel || 'Failures'}:
                  </Text>
                  {[1, 2, 3].map((pip) => (
                    <Button
                      key={`ds-f-${pip}`}
                      size="compact-xs"
                      variant={prog.deathSavesFail >= pip ? 'filled' : 'default'}
                      color="red"
                      onClick={() =>
                        patchProg({
                          deathSavesFail: prog.deathSavesFail === pip ? pip - 1 : pip,
                        })
                      }
                    >
                      {pip}
                    </Button>
                  ))}
                </Group>
              </SimpleGrid>
            ) : (
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                <NumberInput
                  size="xs"
                  label={labels.progDyingLabel || 'Dying (0–4)'}
                  min={0}
                  max={4}
                  value={prog.dyingValue}
                  onChange={(v) => patchProg({ dyingValue: typeof v === 'number' ? v : 0 })}
                />
                <NumberInput
                  size="xs"
                  label={labels.progWoundedLabel || 'Wounded (0–3)'}
                  min={0}
                  max={3}
                  value={prog.woundedValue}
                  onChange={(v) => patchProg({ woundedValue: typeof v === 'number' ? v : 0 })}
                />
              </SimpleGrid>
            )}
          </Stack>
        </Paper>

        {/* Magic Item Attunements (5e) / Fundamental Runes (PF2e) */}
        <Paper p="sm" radius="md" className="gts-rpg-vital-card">
          <Stack gap="xs">
            <Text size="sm" fw={800}>
              {labels.progAttunementHeading || 'Attuned Items & Runes'} ({prog.attunementsOrRunes.length})
            </Text>

            <Group gap={6} wrap="wrap">
              {prog.attunementsOrRunes.map((it, idx) => (
                <Badge
                  key={`${it}-${idx}`}
                  size="sm"
                  variant="light"
                  color="cyan"
                  rightSection={
                    <IconX
                      size={11}
                      className="gts-clickable-pill"
                      onClick={() =>
                        patchProg({
                          attunementsOrRunes: prog.attunementsOrRunes.filter((_, i) => i !== idx),
                        })
                      }
                    />
                  }
                >
                  {it}
                </Badge>
              ))}
            </Group>

            <Group gap="xs" wrap="nowrap">
              <TextInput
                size="xs"
                placeholder={labels.progAttunementPlaceholder || 'Add attuned item or rune...'}
                value={itemInput}
                onChange={(e) => setItemInput(e.currentTarget.value)}
                className="gts-flex-1"
              />
              <Button
                size="xs"
                variant="light"
                leftSection={<IconPlus size={13} />}
                onClick={() => {
                  if (!itemInput.trim()) return;
                  patchProg({
                    attunementsOrRunes: [...prog.attunementsOrRunes, itemInput.trim()],
                  });
                  setItemInput('');
                }}
              >
                {labels.progAddItemBtn || '+'}
              </Button>
            </Group>
          </Stack>
        </Paper>
      </Stack>
    );
  }

  // =========================================================================
  // ARCHETYPE E1: Call of Cthulhu 7e (Investigator Development Phase & Sanity Scars)
  // =========================================================================
  if (isCoc) {
    const handleRunDevelopmentPhase = () => {
      const logs: string[] = [];
      onChangeSheet((prev) => ({
        ...prev,
        skills: prev.skills.map((sk) => {
          if (!sk.usedCheck) return sk;
          const r = rollDie(100);
          if (r > sk.value || r >= 96) {
            const gain = rollDie(10);
            logs.push(`${sk.name}: ${r} > ${sk.value}% → +${gain}%!`);
            return { ...sk, value: Math.min(99, sk.value + gain), usedCheck: false };
          }
          logs.push(`${sk.name}: ${r} ≤ ${sk.value}% (0)`);
          return { ...sk, usedCheck: false };
        }),
      }));
      if (logs.length > 0) {
        onFeedback?.(logs.join(' • '));
      }
    };

    const checkedCount = sheet.skills.filter((s) => s.usedCheck).length;

    return (
      <Stack gap="md">
        <Paper p="sm" radius="md" className="gts-rpg-vital-card">
          <Stack gap="xs">
            <Group justify="space-between" align="center" wrap="wrap" gap="xs">
              <Text size="sm" fw={800}>
                {labels.progCocDevHeading || 'Investigator Development Phase'}
              </Text>
              <Button
                size="xs"
                color="teal"
                leftSection={<IconDice5 size={14} />}
                disabled={checkedCount === 0}
                onClick={handleRunDevelopmentPhase}
              >
                {labels.progCocRunDevBtn || 'Roll Skill Improvements'} ({checkedCount})
              </Button>
            </Group>

            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
              {sheet.skills.map((sk) => (
                <Group
                  key={sk.id}
                  justify="space-between"
                  align="center"
                  className="gts-rpg-list-row"
                >
                  <Checkbox
                    size="xs"
                    checked={Boolean(sk.usedCheck)}
                    label={sk.name}
                    onChange={(e) => {
                      const checked = e.currentTarget.checked;
                      onChangeSheet((prev) => ({
                        ...prev,
                        skills: prev.skills.map((item) =>
                          item.id === sk.id ? { ...item, usedCheck: checked } : item
                        ),
                      }));
                    }}
                  />
                  <Badge size="xs" variant="light" color="brandBlue" ff="monospace">
                    {sk.value}%
                  </Badge>
                </Group>
              ))}
            </SimpleGrid>
          </Stack>
        </Paper>

        <Paper p="sm" radius="md" className="gts-rpg-vital-card">
          <Stack gap="xs">
            <Group gap="xs">
              <IconSkull size={16} className="gts-text-danger" />
              <Text size="sm" fw={800}>
                {labels.progPhobiasHeading || 'Phobias, Manias & Major Wounds'}
              </Text>
            </Group>

            <Group gap={6} wrap="wrap">
              {prog.phobiasAndScars.map((ph, idx) => (
                <Badge
                  key={`${ph}-${idx}`}
                  size="sm"
                  variant="filled"
                  color="red"
                  rightSection={
                    <IconX
                      size={11}
                      className="gts-clickable-pill"
                      onClick={() =>
                        patchProg({
                          phobiasAndScars: prog.phobiasAndScars.filter((_, i) => i !== idx),
                        })
                      }
                    />
                  }
                >
                  {ph}
                </Badge>
              ))}
            </Group>

            <Group gap="xs" wrap="nowrap">
              <TextInput
                size="xs"
                placeholder={labels.progPhobiaPlaceholder || 'Add phobia, mania, or major wound...'}
                value={scarInput}
                onChange={(e) => setScarInput(e.currentTarget.value)}
                className="gts-flex-1"
              />
              <Button
                size="xs"
                variant="light"
                color="red"
                leftSection={<IconPlus size={13} />}
                onClick={() => {
                  if (!scarInput.trim()) return;
                  patchProg({ phobiasAndScars: [...prog.phobiasAndScars, scarInput.trim()] });
                  setScarInput('');
                }}
              >
                {labels.progAddItemBtn || '+'}
              </Button>
            </Group>
          </Stack>
        </Paper>
      </Stack>
    );
  }

  // =========================================================================
  // ARCHETYPE E2: Das Schwarze Auge (DSA 5 — AP Point-Buy Ledger & 5-Stage Zustände)
  // =========================================================================
  if (isDsa) {
    const apAvailable = Math.max(0, prog.apTotal - prog.apSpent);
    const totalConditionPenalty = Object.values(prog.dsaConditions).reduce((a, b) => a + b, 0);

    return (
      <Stack gap="md">
        <Paper p="sm" radius="md" className="gts-rpg-vital-card">
          <Stack gap="xs">
            <Group justify="space-between" align="center" wrap="wrap" gap="xs">
              <Group gap="xs">
                <IconAward size={16} className="gts-text-accent" />
                <Text size="sm" fw={800}>
                  Abenteuerpunkte (AP)
                </Text>
              </Group>
              <Badge size="sm" variant="filled" color="teal" ff="monospace">
                {apAvailable} AP
              </Badge>
            </Group>

            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
              <NumberInput
                size="xs"
                label={labels.progDsaApTotalLabel || 'AP Total'}
                min={0}
                max={99999}
                value={prog.apTotal}
                onChange={(v) => {
                  const num = typeof v === 'number' ? v : 1100;
                  onChangeSheet((prev) => ({
                    ...prev,
                    level: num,
                    campaignProgression: { ...prog, apTotal: num },
                  }));
                }}
              />
              <NumberInput
                size="xs"
                label={labels.progDsaApSpentLabel || 'AP Spent'}
                min={0}
                max={99999}
                value={prog.apSpent}
                onChange={(v) => patchProg({ apSpent: typeof v === 'number' ? v : 0 })}
              />
              <NumberInput
                size="xs"
                label={labels.progTreasuryLabel || 'Dukaten'}
                min={0}
                max={99999}
                value={prog.goldOrCash}
                onChange={(v) => patchProg({ goldOrCash: typeof v === 'number' ? v : 0 })}
              />
            </SimpleGrid>
          </Stack>
        </Paper>

        {/* 5-Stage Zustände (Conditions) */}
        <Paper p="sm" radius="md" className="gts-rpg-vital-card">
          <Stack gap="xs">
            <Group justify="space-between" align="center">
              <Text size="sm" fw={800}>
                {labels.progDsaConditionsHeading || 'Zustände (0–IV)'}
              </Text>
              {totalConditionPenalty > 0 && (
                <Badge size="xs" variant="filled" color="red" ff="monospace">
                  -{totalConditionPenalty}
                </Badge>
              )}
            </Group>

            <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="xs">
              {DSA_CONDITION_KEYS.map((condKey) => {
                const lvl = prog.dsaConditions[condKey] || 0;
                return (
                  <Group
                    key={condKey}
                    justify="space-between"
                    align="center"
                    className="gts-rpg-list-row"
                  >
                    <Text size="xs" fw={700}>
                      {condKey}
                    </Text>
                    <Group gap={4} wrap="nowrap">
                      <ActionIcon
                        size="xs"
                        variant="default"
                        onClick={() =>
                          patchProg({
                            dsaConditions: {
                              ...prog.dsaConditions,
                              [condKey]: Math.max(0, lvl - 1),
                            },
                          })
                        }
                      >
                        <IconMinus size={11} />
                      </ActionIcon>
                      <Badge
                        size="xs"
                        variant="filled"
                        color={lvl >= 4 ? 'red' : lvl > 0 ? 'orange' : 'gray'}
                        ff="monospace"
                      >
                        {lvl} / 4
                      </Badge>
                      <ActionIcon
                        size="xs"
                        variant="light"
                        color="orange"
                        onClick={() =>
                          patchProg({
                            dsaConditions: {
                              ...prog.dsaConditions,
                              [condKey]: Math.min(4, lvl + 1),
                            },
                          })
                        }
                      >
                        <IconPlus size={11} />
                      </ActionIcon>
                    </Group>
                  </Group>
                );
              })}
            </SimpleGrid>
          </Stack>
        </Paper>
      </Stack>
    );
  }

  // =========================================================================
  // ARCHETYPE E3: Shadowrun & Cyberpunk RED (Dual Economy, Cyberware Strain, Contacts & Critical Injuries)
  // =========================================================================
  return (
    <Stack gap="md">
      <Paper p="sm" radius="md" className="gts-rpg-vital-card">
        <Stack gap="xs">
          <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="sm">
            <NumberInput
              size="xs"
              label={
                labels.progGigKarmaLabel ||
                (system === 'Shadowrun' ? 'Karma' : 'Improvement Points (IP)')
              }
              min={0}
              max={9999}
              value={prog.karmaOrIp}
              onChange={(v) => patchProg({ karmaOrIp: typeof v === 'number' ? v : 0 })}
            />
            <NumberInput
              size="xs"
              label={
                labels.progGigCashLabel ||
                (system === 'Shadowrun' ? 'Nuyen (¥)' : 'Eurodollars (eb)')
              }
              min={0}
              max={9999999}
              value={prog.goldOrCash}
              onChange={(v) => patchProg({ goldOrCash: typeof v === 'number' ? v : 0 })}
            />
            <NumberInput
              size="xs"
              label={
                labels.progGigEssenceLabel ||
                (system === 'Shadowrun' ? 'Essence' : 'Humanity')
              }
              min={0}
              max={100}
              decimalScale={system === 'Shadowrun' ? 2 : 0}
              value={prog.essenceOrHumanity}
              onChange={(v) => patchProg({ essenceOrHumanity: typeof v === 'number' ? v : 0 })}
            />
            <TextInput
              size="xs"
              label={labels.progGigLifestyleLabel || 'Lifestyle / Upkeep'}
              value={prog.lifestyle}
              onChange={(e) => patchProg({ lifestyle: e.currentTarget.value })}
            />
          </SimpleGrid>
        </Stack>
      </Paper>

      {/* Critical Injuries & Cyberware Scars */}
      <Paper p="sm" radius="md" className="gts-rpg-vital-card">
        <Stack gap="xs">
          <Group justify="space-between" align="center" wrap="wrap" gap="xs">
            <Group gap="xs">
              <IconBandage size={16} className="gts-text-danger" />
              <Text size="sm" fw={800}>
                {labels.progPhobiasHeading || 'Critical Injuries & Scars'}
              </Text>
            </Group>

            {isGigCyber && (
              <Button
                size="compact-xs"
                variant="light"
                color="red"
                leftSection={<IconSkull size={12} />}
                onClick={() => {
                  const res = rollGigCriticalInjury();
                  const tag = `${res.name} (2D6:${res.roll})`;
                  patchProg({ phobiasAndScars: [...prog.phobiasAndScars, tag] });
                  onFeedback?.(`${tag} — ${res.effect}`);
                }}
              >
                {labels.progRollCritInjuryBtn || 'Roll 2D6 Critical Injury'}
              </Button>
            )}
          </Group>

          <Group gap={6} wrap="wrap">
            {prog.phobiasAndScars.map((sc, idx) => (
              <Badge
                key={`${sc}-${idx}`}
                size="sm"
                variant="filled"
                color="red"
                rightSection={
                  <IconX
                    size={11}
                    className="gts-clickable-pill"
                    onClick={() =>
                      patchProg({
                        phobiasAndScars: prog.phobiasAndScars.filter((_, i) => i !== idx),
                      })
                    }
                  />
                }
              >
                {sc}
              </Badge>
            ))}
          </Group>
        </Stack>
      </Paper>

      {/* Street Contacts (Fixers, Mr. Johnson, Ripperdocs) */}
      <Paper p="sm" radius="md" className="gts-rpg-vital-card">
        <Stack gap="xs">
          <Group gap="xs">
            <IconUsers size={16} className="gts-text-accent" />
            <Text size="sm" fw={800}>
              {labels.progContactsHeading || 'Contacts & Fixers'} ({prog.contacts.length})
            </Text>
          </Group>

          {prog.contacts.map((c) => (
            <Group
              key={c.id}
              justify="space-between"
              align="center"
              wrap="wrap"
              className="gts-rpg-list-row"
            >
              <Group gap="xs">
                <Text size="xs" fw={800}>
                  {c.name}
                </Text>
                {c.role && (
                  <Badge size="xs" variant="outline" color="cyan">
                    {c.role}
                  </Badge>
                )}
                <Badge size="xs" variant="light" color="brandBlue" ff="monospace">
                  C{c.connection} / L{c.loyalty}
                </Badge>
              </Group>
              <ActionIcon
                size="xs"
                variant="subtle"
                color="red"
                onClick={() =>
                  patchProg({ contacts: prog.contacts.filter((x) => x.id !== c.id) })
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
              placeholder={labels.progContactNamePlaceholder || 'Contact name...'}
              value={contactName}
              onChange={(e) => setContactName(e.currentTarget.value)}
              className="gts-rpg-role-input"
            />
            <TextInput
              size="xs"
              placeholder={labels.progContactRolePlaceholder || 'Fixer / Ripperdoc...'}
              value={contactRole}
              onChange={(e) => setContactRole(e.currentTarget.value)}
              className="gts-flex-1"
            />
            <NumberInput
              size="xs"
              prefix="C "
              min={1}
              max={12}
              value={contactConn}
              onChange={(v) => setContactConn(typeof v === 'number' ? v : 3)}
              className="gts-rpg-num-sm"
            />
            <NumberInput
              size="xs"
              prefix="L "
              min={1}
              max={6}
              value={contactLoy}
              onChange={(v) => setContactLoy(typeof v === 'number' ? v : 2)}
              className="gts-rpg-num-sm"
            />
            <Button
              size="xs"
              variant="light"
              leftSection={<IconPlus size={13} />}
              onClick={() => {
                if (!contactName.trim()) return;
                const entry: RpgContactEntry = {
                  id: `ct-${Date.now()}`,
                  name: contactName.trim(),
                  role: contactRole.trim(),
                  connection: contactConn,
                  loyalty: contactLoy,
                };
                patchProg({ contacts: [...prog.contacts, entry] });
                setContactName('');
                setContactRole('');
              }}
            >
              {labels.progAddItemBtn || '+'}
            </Button>
          </Group>
        </Stack>
      </Paper>
    </Stack>
  );
}
