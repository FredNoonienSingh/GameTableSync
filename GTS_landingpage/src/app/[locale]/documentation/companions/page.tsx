'use client';

import React, { useMemo } from 'react';
import { useLocale } from 'next-intl';
import {
  createDefaultCampaignForce,
  createDefaultNecromundaGang,
  createDefaultSheet,
  DocsCallout,
  DocsInteractiveDemoBox,
  DocsPrevNextNav,
  DocsRpgDiceDemo,
  DocsSectionHeader,
  DocsShell,
  DocsStepList,
  RpgAccountHubView,
  WargamingAccountHubView,
  type RpgStudioLabels,
  type SavedNecromundaGangSummary,
  type SavedRpgCharacterSummary,
  type SavedWargamingForceSummary,
  type SavedWargamingRosterSummary,
} from '@gts/ui';
import { useDocsShellProps } from '../docsNav';

const SAMPLE_ROSTERS: SavedWargamingRosterSummary[] = [
  {
    id: 'demo-40k-ih',
    name: 'Iron Hand Vanguard (Pariah Nexus)',
    system: 'Warhammer 40k',
    faction: 'Adeptus Astartes — Iron Hands',
    detachment: 'Ironstorm Spearhead',
    points: 1995,
    points_limit: 2000,
  },
  {
    id: 'demo-40k-bt',
    name: 'Black Templars Righteous Crusade',
    system: 'Warhammer 40k',
    faction: 'Adeptus Astartes — Black Templars',
    detachment: 'Righteous Crusaders',
    points: 1990,
    points_limit: 2000,
  },
  {
    id: 'demo-aos-sce',
    name: 'Stormcast Eternals Thunderhead Host',
    system: 'Age of Sigmar',
    faction: 'Stormcast Eternals',
    detachment: 'Thunderhead Host',
    points: 1980,
    points_limit: 2000,
  },
];

const SAMPLE_FORCES: SavedWargamingForceSummary[] = [
  {
    id: 'demo-crusade-1',
    name: '3rd Company — Pariah Crusade',
    system: 'Warhammer 40k',
    kind: 'crusade_force',
    faction: 'Iron Hands',
    rating: 1000,
    treasury: 5,
    reputation: 4,
    units_count: 8,
    force: createDefaultCampaignForce('Warhammer 40k'),
  },
  {
    id: 'demo-ptg-1',
    name: 'Hammers of Sigmar Warhost',
    system: 'Age of Sigmar',
    kind: 'crusade_force',
    faction: 'Stormcast Eternals',
    rating: 1200,
    treasury: 320,
    reputation: 6,
    units_count: 7,
    force: createDefaultCampaignForce('Age of Sigmar'),
  },
];

const SAMPLE_GANGS: SavedNecromundaGangSummary[] = [
  {
    id: 'demo-gang-escher',
    name: 'Chem-Queens of Sector 7',
    house: 'House Escher',
    rating: 1285,
    credits: 245,
    reputation: 6,
    fighters_count: 9,
    gang: createDefaultNecromundaGang('House Escher'),
  },
  {
    id: 'demo-gang-goliath',
    name: 'Furnace Breakers',
    house: 'House Goliath',
    rating: 1140,
    credits: 130,
    reputation: 4,
    fighters_count: 7,
    gang: createDefaultNecromundaGang('House Goliath'),
  },
];

function buildSampleRosterDetail(rosterId: string) {
  const meta = SAMPLE_ROSTERS.find((r) => r.id === rosterId) || SAMPLE_ROSTERS[0];
  return {
    metadata: {
      name: meta.name,
      system: meta.system,
      faction: meta.faction || 'Adeptus Astartes',
      detachment: meta.detachment || undefined,
      points: meta.points,
      points_limit: meta.points_limit || 2000,
    },
    roster_data: {
      roster: {
        name: meta.name,
        forces: [
          {
            name: meta.detachment || 'Strike Force',
            selections: [
              {
                id: 'u-1',
                name:
                  meta.system === 'Age of Sigmar'
                    ? 'Lord-Vigilant on Gryph-stalker'
                    : 'Iron Father Feirros',
                type: 'model',
                number: 1,
                costs: [{ name: 'pts', value: meta.system === 'Age of Sigmar' ? 210 : 95 }],
                categories: [
                  { name: 'Character', primary: true },
                  { name: 'Warlord', primary: false },
                  { name: 'Infantry', primary: false },
                ],
                profiles: [
                  {
                    id: 'p-1',
                    name:
                      meta.system === 'Age of Sigmar'
                        ? 'Lord-Vigilant on Gryph-stalker'
                        : 'Iron Father Feirros',
                    typeName: 'Unit',
                    characteristics: [
                      { name: 'M', $text: '5"' },
                      { name: 'T', $text: '6' },
                      { name: 'SV', $text: '2+' },
                      { name: 'W', $text: '6' },
                      { name: 'LD', $text: '6+' },
                      { name: 'OC', $text: '1' },
                    ],
                  },
                  {
                    id: 'w-1',
                    name: 'Gorgon’s Wrath',
                    typeName: 'Ranged Weapons',
                    characteristics: [
                      { name: 'Range', $text: '36"' },
                      { name: 'A', $text: '3' },
                      { name: 'BS', $text: '2+' },
                      { name: 'S', $text: '5' },
                      { name: 'AP', $text: '-1' },
                      { name: 'D', $text: '2' },
                    ],
                  },
                  {
                    id: 'w-2',
                    name: 'Harrowhand',
                    typeName: 'Melee Weapons',
                    characteristics: [
                      { name: 'Range', $text: 'Melee' },
                      { name: 'A', $text: '5' },
                      { name: 'WS', $text: '3+' },
                      { name: 'S', $text: '7' },
                      { name: 'AP', $text: '-2' },
                      { name: 'D', $text: '2' },
                    ],
                  },
                ],
                rules: [
                  {
                    id: 'r-1',
                    name: 'Master of the Forge',
                    description:
                      'In your Command phase, select one friendly Vehicle within 3": regain up to 3 lost wounds and +1 to Hit rolls.',
                  },
                ],
              },
              {
                id: 'u-2',
                name:
                  meta.system === 'Age of Sigmar'
                    ? 'Liberators (10)'
                    : 'Redemptor Dreadnought',
                type: 'model',
                number: meta.system === 'Age of Sigmar' ? 10 : 1,
                costs: [{ name: 'pts', value: 210 }],
                categories: [
                  { name: meta.system === 'Age of Sigmar' ? 'Infantry' : 'Vehicle', primary: true },
                ],
                profiles: [
                  {
                    id: 'p-2',
                    name:
                      meta.system === 'Age of Sigmar'
                        ? 'Liberators'
                        : 'Redemptor Dreadnought',
                    typeName: 'Unit',
                    characteristics: [
                      { name: 'M', $text: '8"' },
                      { name: 'T', $text: '10' },
                      { name: 'SV', $text: '2+' },
                      { name: 'W', $text: '12' },
                      { name: 'LD', $text: '6+' },
                      { name: 'OC', $text: '4' },
                    ],
                  },
                  {
                    id: 'w-3',
                    name: 'Macro Plasma Incinerator (Supercharge)',
                    typeName: 'Ranged Weapons',
                    characteristics: [
                      { name: 'Range', $text: '36"' },
                      { name: 'A', $text: 'D6+1' },
                      { name: 'BS', $text: '3+' },
                      { name: 'S', $text: '9' },
                      { name: 'AP', $text: '-4' },
                      { name: 'D', $text: '3' },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  };
}

export default function CompanionsDocsPage() {
  const locale = useLocale();
  const { t, base, shellProps } = useDocsShellProps(locale);

  const sampleRpgCharacters: SavedRpgCharacterSummary[] = useMemo(
    () => [
      {
        id: 'rpg-dnd-1',
        name: 'Ser Alaric Vance',
        system: 'D&D 5e',
        subtitle: 'Paladin (Oath of Devotion)',
        level: 7,
        sheet: { ...createDefaultSheet('D&D 5e'), hpCurrent: 64, hpMax: 68, defenseValue: 19 },
      },
      {
        id: 'rpg-dnd-2',
        name: 'Lyra Nightbreeze',
        system: 'D&D 5e',
        subtitle: 'Wizard (Chronurgy)',
        level: 7,
        sheet: { ...createDefaultSheet('D&D 5e'), hpCurrent: 42, hpMax: 42, defenseValue: 15 },
      },
      {
        id: 'rpg-pf2e-1',
        name: 'Torin Ironbeard',
        system: 'Pathfinder 2e',
        subtitle: 'Dwarf Fighter',
        level: 5,
        sheet: { ...createDefaultSheet('Pathfinder 2e'), hpCurrent: 78, hpMax: 78, defenseValue: 24 },
      },
      {
        id: 'rpg-coc-1',
        name: 'Dr. Helena Weiss',
        system: 'Call of Cthulhu 7e',
        subtitle: 'Antiquarian • Arkham',
        level: 1,
        sheet: {
          ...createDefaultSheet('Call of Cthulhu 7e'),
          hpCurrent: 11,
          hpMax: 12,
          defenseLabel: 'SAN',
          defenseValue: 62,
        },
      },
      {
        id: 'rpg-dsa-1',
        name: 'Alrik von Gareth',
        system: 'DSA 5',
        subtitle: 'Ritter • Mittelreich',
        level: 1250,
        sheet: {
          ...createDefaultSheet('DSA 5'),
          hpCurrent: 34,
          hpMax: 34,
          defenseLabel: 'RS',
          defenseValue: 4,
        },
      },
      {
        id: 'rpg-sr-1',
        name: 'Zero-Cool // Decker',
        system: 'Shadowrun',
        subtitle: 'Elf Matrix Specialist',
        level: 12,
        sheet: {
          ...createDefaultSheet('Shadowrun'),
          hpCurrent: 10,
          hpMax: 10,
          defenseLabel: 'ARM',
          defenseValue: 14,
        },
      },
      {
        id: 'rpg-cp-1',
        name: 'Vex "Chrome" Kovacs',
        system: 'Cyberpunk RED',
        subtitle: 'Solo • Night City',
        level: 6,
        sheet: {
          ...createDefaultSheet('Cyberpunk RED'),
          hpCurrent: 40,
          hpMax: 45,
          defenseLabel: 'SP',
          defenseValue: 11,
        },
      },
    ],
    []
  );

  const steps = [
    {
      stepNumber: '01',
      title: t('companions.steps.s1Title'),
      body: t('companions.steps.s1Body'),
      tip: t('companions.steps.s1Tip'),
    },
    {
      stepNumber: '02',
      title: t('companions.steps.s2Title'),
      body: t('companions.steps.s2Body'),
    },
    {
      stepNumber: '03',
      title: t('companions.steps.s3Title'),
      body: t('companions.steps.s3Body'),
    },
    {
      stepNumber: '04',
      title: t('companions.steps.s4Title'),
      body: t('companions.steps.s4Body'),
      tip: t('companions.steps.s4Tip'),
    },
  ];

  const diceStudioLabels: RpgStudioLabels = {
    eyebrow: '',
    title: '',
    subtitle: '',
    characterNamePlaceholder: '',
    classPlaceholder: '',
    originPlaceholder: '',
    levelLabel: '',
    saveBtn: '',
    savingBtn: '',
    savedToast: '',
    saveErrorToast: '',
    deletedToast: '',
    newCharacterBtn: '',
    deleteCharacterBtn: '',
    characterMenuTitle: '',
    savedCharactersLabel: '',
    savedCharactersPlaceholder: '',
    systemLabel: '',
    hpLabel: '',
    defenseLabel: '',
    attributesHeading: '',
    clickToRollHint: '',
    tabSkills: '',
    tabAttacks: '',
    tabAbilities: '',
    tabInventory: '',
    addSkillBtn: '',
    addAttackBtn: '',
    addAbilityBtn: '',
    skillNamePlaceholder: '',
    attackNamePlaceholder: '',
    damagePlaceholder: '',
    abilityNamePlaceholder: '',
    abilityCostPlaceholder: '',
    abilityDescPlaceholder: '',
    equipmentLabel: '',
    equipmentPlaceholder: '',
    notesLabel: '',
    notesPlaceholder: '',
    rollAttackBtn: '',
    rollDamageBtn: '',
    diceTrayTitle: t('companions.diceDemo.diceTrayTitle'),
    diceModeNormal: t('companions.diceDemo.diceModeNormal'),
    diceModeAdv: t('companions.diceDemo.diceModeAdv'),
    diceModeDis: t('companions.diceDemo.diceModeDis'),
    targetDcLabel: t('companions.diceDemo.targetDcLabel'),
    clearLogBtn: t('companions.diceDemo.clearLogBtn'),
    emptyRollLog: t('companions.diceDemo.emptyRollLog'),
    outcomeLabels: {
      crit_success: t('companions.diceDemo.outcomes.crit_success'),
      extreme_success: t('companions.diceDemo.outcomes.extreme_success'),
      hard_success: t('companions.diceDemo.outcomes.hard_success'),
      success: t('companions.diceDemo.outcomes.success'),
      failure: t('companions.diceDemo.outcomes.failure'),
      crit_failure: t('companions.diceDemo.outcomes.crit_failure'),
      neutral: t('companions.diceDemo.outcomes.neutral'),
    },
  };

  return (
    <DocsShell {...shellProps} activeKey="companions">
      <DocsSectionHeader
        badge={t('companions.badge')}
        title={t('companions.title')}
        subtitle={t('companions.subtitle')}
      />

      <DocsCallout
        tone="tip"
        title={t('companions.quickStartTitle')}
        body={t('companions.quickStartBody')}
      />

      <DocsStepList steps={steps} />

      <DocsInteractiveDemoBox
        badge={t('companions.wargamingDemo.badge')}
        title={t('companions.wargamingDemo.title')}
        caption={t('companions.wargamingDemo.caption')}
      >
        <WargamingAccountHubView
          rosters={SAMPLE_ROSTERS}
          necromundaGangs={SAMPLE_GANGS}
          necromundaBasePath="#necromunda-preview"
          campaignForces={SAMPLE_FORCES}
          campaignStudioBasePath="#campaign-studio-preview"
          onUploadRoster={async () => ({
            ok: true,
            msg: t('companions.wargamingDemo.uploadBlockedNotice'),
          })}
          onLoadRosterDetail={async (rosterId) => buildSampleRosterDetail(rosterId)}
          labels={{
            eyebrow: t('companions.wargamingDemo.hubLabels.eyebrow'),
            title: t('companions.wargamingDemo.hubLabels.title'),
            subtitle: t('companions.wargamingDemo.hubLabels.subtitle'),
            allSystemsTab: t('companions.wargamingDemo.hubLabels.allSystemsTab'),
            otherSystemsTab: t('companions.wargamingDemo.hubLabels.otherSystemsTab'),
            uploadTileTitle: t('companions.wargamingDemo.hubLabels.uploadTileTitle'),
            uploadTileSubtitle: t('companions.wargamingDemo.hubLabels.uploadTileSubtitle'),
            uploadingLabel: t('companions.wargamingDemo.hubLabels.uploadingLabel'),
            uploadSuccessToast: t('companions.wargamingDemo.hubLabels.uploadSuccessToast'),
            uploadErrorToast: t('companions.wargamingDemo.hubLabels.uploadErrorToast'),
            deleteRosterBtn: t('companions.wargamingDemo.hubLabels.deleteRosterBtn'),
            deletedToast: t('companions.wargamingDemo.hubLabels.deletedToast'),
            pointsUnit: t('companions.wargamingDemo.hubLabels.pointsUnit'),
            emptyHint: t('companions.wargamingDemo.hubLabels.emptyHint'),
            viewerModalTitle: t('companions.wargamingDemo.hubLabels.viewerModalTitle'),
            viewerLoadingLabel: t('companions.wargamingDemo.hubLabels.viewerLoadingLabel'),
            necromundaNewTileTitle: t('companions.wargamingDemo.hubLabels.necromundaNewTileTitle'),
            necromundaNewTileSubtitle: t(
              'companions.wargamingDemo.hubLabels.necromundaNewTileSubtitle'
            ),
            campaignForceNewTileTitle: t(
              'companions.wargamingDemo.hubLabels.campaignForceNewTileTitle'
            ),
            campaignForceNewTileSubtitle: t(
              'companions.wargamingDemo.hubLabels.campaignForceNewTileSubtitle'
            ),
            catalogBtnLabel: t('companions.wargamingDemo.hubLabels.catalogBtnLabel'),
          }}
        />
      </DocsInteractiveDemoBox>

      <DocsInteractiveDemoBox
        badge={t('companions.rpgHubDemo.badge')}
        title={t('companions.rpgHubDemo.title')}
        caption={t('companions.rpgHubDemo.caption')}
      >
        <RpgAccountHubView
          characters={sampleRpgCharacters}
          initialSystem="D&D 5e"
          builderBasePath="#rpg-studio-preview"
          labels={{
            eyebrow: t('companions.rpgHubDemo.hubLabels.eyebrow'),
            title: t('companions.rpgHubDemo.hubLabels.title'),
            subtitle: t('companions.rpgHubDemo.hubLabels.subtitle'),
            charactersCountSuffix: t('companions.rpgHubDemo.hubLabels.charactersCountSuffix'),
            newCharacterTileTitle: t('companions.rpgHubDemo.hubLabels.newCharacterTileTitle'),
            newCharacterTileSubtitle: t('companions.rpgHubDemo.hubLabels.newCharacterTileSubtitle'),
            openCharacterBtn: t('companions.rpgHubDemo.hubLabels.openCharacterBtn'),
            deleteCharacterBtn: t('companions.rpgHubDemo.hubLabels.deleteCharacterBtn'),
            levelPrefix: t('companions.rpgHubDemo.hubLabels.levelPrefix'),
            hpLabel: t('companions.rpgHubDemo.hubLabels.hpLabel'),
            emptyHint: t('companions.rpgHubDemo.hubLabels.emptyHint'),
            backToRpgHub: t('companions.rpgHubDemo.hubLabels.backToRpgHub'),
          }}
        />
      </DocsInteractiveDemoBox>

      <DocsInteractiveDemoBox
        badge={t('companions.diceDemo.badge')}
        title={t('companions.diceDemo.title')}
        caption={t('companions.diceDemo.caption')}
      >
        <DocsRpgDiceDemo
          labels={{
            systemSelectLabel: t('companions.diceDemo.systemSelectLabel'),
            sampleChecksHeading: t('companions.diceDemo.sampleChecksHeading'),
            sampleChecksHint: t('companions.diceDemo.sampleChecksHint'),
            checkAttackLabel: t('companions.diceDemo.checkAttackLabel'),
            checkPerceptionLabel: t('companions.diceDemo.checkPerceptionLabel'),
            checkDamageLabel: t('companions.diceDemo.checkDamageLabel'),
            studioLabels: diceStudioLabels,
          }}
        />
      </DocsInteractiveDemoBox>

      <DocsCallout
        tone="info"
        title={t('companions.calloutTitle')}
        body={t('companions.calloutBody')}
      />

      <DocsPrevNextNav
        prev={{
          href: `${base}/deckbuilders`,
          eyebrow: t('shell.prevLabel'),
          label: t('nav.deckbuilders.label'),
        }}
        next={{
          href: `${base}/club-setup`,
          eyebrow: t('shell.nextLabel'),
          label: t('nav.clubSetup.label'),
        }}
      />
    </DocsShell>
  );
}
