import { CampaignArchetype } from '../types';
import type {
  CampaignForceData,
  CampaignForceUnit,
  CampaignScarRollResult,
  WargamingForceSystemId,
  WargamingSystemMeta,
} from './types';

export const WARGAMING_FORCE_SYSTEMS: WargamingForceSystemId[] = [
  'Warhammer 40k',
  'Age of Sigmar',
  'Horus Heresy (30k)',
  'The Old World',
  'Blood Bowl',
  'Kill Team',
  'Bolt Action',
  'Star Wars: Legion',
  'Marvel Crisis Protocol',
];

export const WARGAMING_SYSTEM_METAS: Record<WargamingForceSystemId, WargamingSystemMeta> = {
  'Blood Bowl': {
    system: 'Blood Bowl',
    archetype: CampaignArchetype.SKIRMISH_LEAGUE,
    statKeys: ['MA', 'ST', 'AG', 'PA', 'AV'],
    factions: [
      'Imperial Nobility',
      'Black Orcs',
      'Skaven',
      'Dark Elves',
      'Dwarfs',
      'Shambling Undead',
      'Lizardmen',
      'Chaos Chosen',
    ],
    roles: ['Blitzer', 'Thrower', 'Catcher', 'Blocker', 'Lineman', 'Big Guy'],
    defaultSupplyLimit: 1000,
    xpShort: 'SPP',
    spendXpCost: 6,
    costIncrementOnAdvance: 20,
  },
  'Kill Team': {
    system: 'Kill Team',
    archetype: CampaignArchetype.SKIRMISH_LEAGUE,
    statKeys: ['APL', 'M', 'GA', 'DF', 'SV', 'W'],
    factions: [
      'Kasrkin',
      'Kommandos',
      'Angels of Death',
      'Legionaries',
      'Pathfinders',
      'Corsair Voidscarred',
      'Death Korps',
      'Phobos Strike Team',
    ],
    roles: ['Leader', 'Gunner', 'Sniper', 'Medic', 'Comms', 'Warrior'],
    defaultSupplyLimit: 20,
    xpShort: 'XP',
    spendXpCost: 6,
    costIncrementOnAdvance: 1,
  },
  'Warhammer 40k': {
    system: 'Warhammer 40k',
    archetype: CampaignArchetype.ARMY_NARRATIVE,
    statKeys: ['M', 'T', 'SV', 'W', 'LD', 'OC'],
    factions: [
      'Space Marines',
      'Chaos Space Marines',
      'Astra Militarum',
      'Aeldari',
      'Necrons',
      'Orks',
      'Tyranids',
      'T’au Empire',
    ],
    roles: ['Character', 'Battleline', 'Infantry', 'Vehicle', 'Monster', 'Dedicated Transport'],
    defaultSupplyLimit: 1000,
    xpShort: 'XP',
    spendXpCost: 6,
    costIncrementOnAdvance: 0,
  },
  'Age of Sigmar': {
    system: 'Age of Sigmar',
    archetype: CampaignArchetype.ARMY_NARRATIVE,
    statKeys: ['M', 'H', 'SV', 'C'],
    factions: [
      'Stormcast Eternals',
      'Skaven',
      'Slaves to Darkness',
      'Cities of Sigmar',
      'Soulblight Gravelords',
      'Sylvaneth',
      'Orruk Warclans',
      'Seraphon',
    ],
    roles: ['Hero', 'Infantry', 'Cavalry', 'War Machine', 'Monster'],
    defaultSupplyLimit: 1000,
    xpShort: 'Renown',
    spendXpCost: 5,
    costIncrementOnAdvance: 0,
  },
  'Horus Heresy (30k)': {
    system: 'Horus Heresy (30k)',
    archetype: CampaignArchetype.ARMY_NARRATIVE,
    statKeys: ['M', 'WS', 'BS', 'S', 'T', 'W'],
    factions: [
      'Sons of Horus',
      'Imperial Fists',
      'Blood Angels',
      'Ultramarines',
      'Iron Warriors',
      'World Eaters',
      'Mechanicum',
      'Solar Auxilia',
    ],
    roles: ['HQ', 'Troops', 'Elites', 'Fast Attack', 'Heavy Support', 'Primarch'],
    defaultSupplyLimit: 2000,
    xpShort: 'XP',
    spendXpCost: 5,
    costIncrementOnAdvance: 0,
  },
  'The Old World': {
    system: 'The Old World',
    archetype: CampaignArchetype.ARMY_NARRATIVE,
    statKeys: ['M', 'WS', 'BS', 'S', 'T', 'W', 'I', 'A', 'Ld'],
    factions: [
      'Kingdom of Bretonnia',
      'Tomb Kings of Khemri',
      'Empire of Man',
      'Dwarfen Mountain Holds',
      'Orc & Goblin Tribes',
      'Warriors of Chaos',
      'High Elf Realms',
    ],
    roles: ['Character', 'Core Regiment', 'Special Regiment', 'Rare Unit', 'Mercenary'],
    defaultSupplyLimit: 1250,
    xpShort: 'XP',
    spendXpCost: 5,
    costIncrementOnAdvance: 0,
  },
  'Bolt Action': {
    system: 'Bolt Action',
    archetype: CampaignArchetype.MISSION_TREE,
    statKeys: ['DV', 'Morale', 'Weapons'],
    factions: [
      'US Army',
      'German Heer',
      'British & Commonwealth',
      'Soviet Red Army',
      'Imperial Japanese',
    ],
    roles: ['Officer', 'Infantry Squad', 'Support Team', 'Artillery', 'Armoured Vehicle'],
    defaultSupplyLimit: 1000,
    xpShort: 'XP',
    spendXpCost: 4,
    costIncrementOnAdvance: 15,
  },
  'Star Wars: Legion': {
    system: 'Star Wars: Legion',
    archetype: CampaignArchetype.MISSION_TREE,
    statKeys: ['Speed', 'Courage', 'Wounds', 'Save'],
    factions: [
      'Galactic Empire',
      'Rebel Alliance',
      'Galactic Republic',
      'Separatist Alliance',
      'Shadow Collective',
    ],
    roles: ['Commander', 'Operative', 'Corps', 'Special Forces', 'Support', 'Heavy'],
    defaultSupplyLimit: 800,
    xpShort: 'XP',
    spendXpCost: 4,
    costIncrementOnAdvance: 0,
  },
  'Marvel Crisis Protocol': {
    system: 'Marvel Crisis Protocol',
    archetype: CampaignArchetype.MISSION_TREE,
    statKeys: ['Stamina', 'Size', 'Speed', 'Threat'],
    factions: [
      'Avengers',
      'X-Men',
      'Cabal',
      'Brotherhood of Mutants',
      'Spider-Foes',
      'Web Warriors',
      'Guardians of the Galaxy',
    ],
    roles: ['Leader', 'Character', 'Support'],
    defaultSupplyLimit: 20,
    xpShort: 'XP',
    spendXpCost: 3,
    costIncrementOnAdvance: 0,
  },
};

export function getWargamingSystemMeta(system: string): WargamingSystemMeta {
  const s = (system || '').toLowerCase();
  if (s.includes('blood bowl')) return WARGAMING_SYSTEM_METAS['Blood Bowl'];
  if (s.includes('kill team')) return WARGAMING_SYSTEM_METAS['Kill Team'];
  if (s.includes('sigmar') || s.includes('aos')) return WARGAMING_SYSTEM_METAS['Age of Sigmar'];
  if (s.includes('heresy') || s.includes('30k')) return WARGAMING_SYSTEM_METAS['Horus Heresy (30k)'];
  if (s.includes('old world')) return WARGAMING_SYSTEM_METAS['The Old World'];
  if (s.includes('bolt action')) return WARGAMING_SYSTEM_METAS['Bolt Action'];
  if (s.includes('legion')) return WARGAMING_SYSTEM_METAS['Star Wars: Legion'];
  if (s.includes('crisis') || s.includes('marvel')) return WARGAMING_SYSTEM_METAS['Marvel Crisis Protocol'];
  return WARGAMING_SYSTEM_METAS['Warhammer 40k'];
}

export function computeForceRating(system: WargamingForceSystemId, force: CampaignForceData): number {
  const unitTotal = force.units
    .filter((u) => u.status === 'Active')
    .reduce((acc, u) => acc + (u.cost || 0), 0);
  if (system === 'Blood Bowl') {
    const staffValue =
      (force.staff.rerolls || 0) * 60 +
      (force.staff.apothecary ? 50 : 0) +
      (force.staff.assistantCoaches || 0) * 10 +
      (force.staff.cheerleaders || 0) * 10;
    return unitTotal + staffValue;
  }
  return unitTotal;
}

export function computeUnitRankTitle(system: WargamingForceSystemId, xp: number): string {
  if (system === 'Blood Bowl') {
    if (xp >= 76) return 'Super Star';
    if (xp >= 51) return 'Star';
    if (xp >= 31) return 'Emerging Star';
    if (xp >= 16) return 'Veteran';
    if (xp >= 6) return 'Experienced';
    return 'Rookie';
  }
  if (system === 'Kill Team') {
    if (xp >= 31) return 'Grizzled';
    if (xp >= 16) return 'Ace';
    if (xp >= 6) return 'Veteran';
    return 'Adept';
  }
  if (xp >= 51) return 'Legendary';
  if (xp >= 31) return 'Heroic';
  if (xp >= 16) return 'Battle-hardened';
  if (xp >= 6) return 'Blooded';
  return 'Battle-ready';
}

export function rollCampaignCasualtyOrScar(system: WargamingForceSystemId): CampaignScarRollResult {
  const meta = getWargamingSystemMeta(system);

  if (system === 'Blood Bowl') {
    const r = Math.floor(Math.random() * 16) + 1;
    if (r <= 6) {
      return {
        roll: r,
        dieLabel: 'D16',
        name: 'Badly Hurt',
        effect: 'Misses rest of this match, no long-term effect.',
      };
    }
    if (r <= 9) {
      return {
        roll: r,
        dieLabel: 'D16',
        name: 'Seriously Hurt',
        effect: 'Miss Next Game (MNG).',
        setsMissNext: true,
      };
    }
    if (r <= 12) {
      return {
        roll: r,
        dieLabel: 'D16',
        name: 'Serious Injury (Niggling)',
        effect: 'Niggling Injury (+1 to future Casualty rolls) & Miss Next Game.',
        addsScar: true,
        setsMissNext: true,
      };
    }
    if (r <= 14) {
      return {
        roll: r,
        dieLabel: 'D16',
        name: 'Lasting Characteristic Injury',
        effect: '-1 Characteristic (MA/AV/PA/AG/ST) & Miss Next Game.',
        addsScar: true,
        setsMissNext: true,
      };
    }
    return {
      roll: r,
      dieLabel: 'D16',
      name: 'DEAD!',
      effect: 'Player is killed unless saved by an Apothecary!',
      addsScar: true,
      setsDestroyed: true,
    };
  }

  if (system === 'Kill Team') {
    const r = Math.floor(Math.random() * 6) + 1;
    if (r === 1) {
      return {
        roll: r,
        dieLabel: 'D6',
        name: 'Critical Impairment',
        effect: '-1 APL or Slain if already critically impaired.',
        addsScar: true,
      };
    }
    if (r <= 3) {
      const scars = ['Severe Concussion', 'Sapped', 'Sluggish', 'Cranial Injury'];
      const picked = scars[Math.floor(Math.random() * scars.length)];
      return {
        roll: r,
        dieLabel: 'D6',
        name: picked,
        effect: 'Operative suffers a permanent Spec Ops Battle Scar.',
        addsScar: true,
      };
    }
    return {
      roll: r,
      dieLabel: 'D6',
      name: 'Full Recovery',
      effect: 'Operative passes Casualty Test with no Battle Scar.',
    };
  }

  // Army Narrative & Mission Tree: D6 Out-of-Action / Attrition Roll
  const r = Math.floor(Math.random() * 6) + 1;
  if (r === 1) {
    const scars =
      meta.archetype === CampaignArchetype.MISSION_TREE
        ? ['Depleted Strength', 'Shell-Shocked', 'Damaged Chassis']
        : ['Battle-Weary', 'Fatigued', 'Disgraced', 'Deep Wounds', 'Crippling Damage'];
    const picked = scars[Math.floor(Math.random() * scars.length)];
    return {
      roll: r,
      dieLabel: 'D6',
      name: picked,
      effect: 'Rolled 1 on Out-of-Action test — unit gains a Battle Scar!',
      addsScar: true,
    };
  }
  return {
    roll: r,
    dieLabel: 'D6',
    name: 'Passed Out-of-Action Test',
    effect: 'Unit regroups after battle with no permanent Battle Scar.',
  };
}

export function createStarterCampaignUnit(
  system: WargamingForceSystemId,
  role: string,
  name: string,
  cost = 100
): CampaignForceUnit {
  const meta = getWargamingSystemMeta(system);
  const defaultStats: Record<string, string> = {};
  for (const k of meta.statKeys) {
    if (k === 'MA' || k === 'M') defaultStats[k] = '6"';
    else if (k === 'SV' || k === 'AG' || k === 'PA') defaultStats[k] = '3+';
    else if (k === 'AV') defaultStats[k] = '9+';
    else if (k === 'APL' || k === 'OC') defaultStats[k] = '2';
    else if (k === 'W' || k === 'H') defaultStats[k] = '2';
    else if (k === 'LD' || k === 'Ld') defaultStats[k] = '6+';
    else defaultStats[k] = '4';
  }
  return {
    id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    role,
    status: 'Active',
    veterancy: 'Regular',
    cost,
    xp: 0,
    kills: 0,
    stats: defaultStats,
    advancements: [],
    injuries: [],
    weapons: [],
    imageUrl: null,
    backstory: '',
  };
}

export function createDefaultCampaignForce(system: WargamingForceSystemId): CampaignForceData {
  const meta = getWargamingSystemMeta(system);
  const faction = meta.factions[0] || '';

  if (system === 'Blood Bowl') {
    return {
      faction,
      supplyLimit: 1000,
      treasury: 50,
      reputation: 1,
      units: [
        createStarterCampaignUnit(system, 'Blitzer', 'Sir Griffon #1', 105),
        createStarterCampaignUnit(system, 'Thrower', 'Quarterback #4', 75),
        createStarterCampaignUnit(system, 'Lineman', 'Retainer #7', 45),
      ],
      vault: [],
      territories: [],
      missionNodes: [],
      tacticCards: [],
      staff: {
        rerolls: 3,
        dedicatedFans: 1,
        apothecary: true,
        assistantCoaches: 0,
        cheerleaders: 0,
        activeSpecOp: '',
        specOpProgress: 0,
        specOpMax: 5,
      },
      battleLog: [],
      notes: '',
    };
  }

  if (system === 'Kill Team') {
    return {
      faction,
      supplyLimit: 20,
      treasury: 4,
      reputation: 1,
      units: [
        createStarterCampaignUnit(system, 'Leader', 'Sergeant Voss', 1),
        createStarterCampaignUnit(system, 'Gunner', 'Plasma Specialist', 1),
        createStarterCampaignUnit(system, 'Sniper', 'Sharpshooter', 1),
      ],
      vault: [
        { id: 'v-1', name: 'Hot-Shot Capacitor Pack', category: 'Rare Equipment', cost: 2 },
      ],
      territories: [
        {
          id: 't-1',
          name: 'Forward Medbay',
          sectorType: 'Strategic Asset',
          boon: 'Re-roll one Casualty Test per battle',
          controlled: true,
        },
      ],
      missionNodes: [],
      tacticCards: [],
      staff: {
        rerolls: 0,
        dedicatedFans: 0,
        apothecary: false,
        assistantCoaches: 0,
        cheerleaders: 0,
        activeSpecOp: 'Reconnaissance Sweep (Op 1: Complete 5 Recon Tac Ops)',
        specOpProgress: 1,
        specOpMax: 5,
      },
      battleLog: [],
      notes: '',
    };
  }

  if (meta.archetype === CampaignArchetype.MISSION_TREE) {
    return {
      faction,
      supplyLimit: meta.defaultSupplyLimit,
      treasury: 3,
      reputation: 1,
      units: [
        createStarterCampaignUnit(system, meta.roles[0], 'Strike Leader', system === 'Marvel Crisis Protocol' ? 5 : 110),
        createStarterCampaignUnit(system, meta.roles[1], 'Core Element', system === 'Marvel Crisis Protocol' ? 4 : 95),
      ],
      vault: [],
      territories: [],
      missionNodes: [
        {
          id: 'm-1',
          code: 'M1',
          title: 'Opening Perimeter Strike',
          outcome: 'Pending',
          winNextCode: 'M2A',
          lossNextCode: 'M2B',
          bonus: '+1 Supply / Priority Deployment',
        },
        {
          id: 'm-2a',
          code: 'M2A',
          title: 'Breakthrough Assault',
          outcome: 'Pending',
          winNextCode: 'M3',
          lossNextCode: 'M3',
          bonus: 'Forward Recon Advantage',
        },
      ],
      tacticCards:
        system === 'Marvel Crisis Protocol'
          ? ['Brace for Impact', 'Patch Up', 'Avengers Assemble']
          : ['Forward Supply Drop', 'Veteran Command'],
      staff: {
        rerolls: 0,
        dedicatedFans: 0,
        apothecary: false,
        assistantCoaches: 0,
        cheerleaders: 0,
        activeSpecOp: '',
        specOpProgress: 0,
        specOpMax: 5,
      },
      battleLog: [],
      notes: '',
    };
  }

  // Default: Archetype B (Army Narrative — 40K Crusade / AoS Path to Glory / 30k / The Old World)
  return {
    faction,
    supplyLimit: meta.defaultSupplyLimit,
    treasury: 5,
    reputation: 1,
    units: [
      createStarterCampaignUnit(system, meta.roles[0], 'Force Commander', 120),
      createStarterCampaignUnit(system, meta.roles[1], 'First Line Cohort', 160),
      createStarterCampaignUnit(system, meta.roles[2] || meta.roles[1], 'Armoured Spearhead', 180),
    ],
    vault: [
      { id: 'v-1', name: 'Artificer Bionics', category: 'Crusade Relic', cost: 1 },
    ],
    territories: [
      {
        id: 't-1',
        name: 'Bastion Outpost Alpha',
        sectorType: system === 'Age of Sigmar' ? 'Stronghold' : 'Sector Hex',
        boon: '+100 Supply Limit / Forward Muster',
        controlled: true,
      },
    ],
    missionNodes: [],
    tacticCards: [],
    staff: {
      rerolls: 0,
      dedicatedFans: 0,
      apothecary: false,
      assistantCoaches: 0,
      cheerleaders: 0,
      activeSpecOp: '',
      specOpProgress: 0,
      specOpMax: 5,
    },
    battleLog: [],
    notes: '',
  };
}

export function parseRosterToCampaignForce(
  rawData: unknown,
  targetSystem: WargamingForceSystemId
): { name: string; force: CampaignForceData } {
  const base = createDefaultCampaignForce(targetSystem);
  const meta = getWargamingSystemMeta(targetSystem);
  const obj = (rawData && typeof rawData === 'object' ? rawData : {}) as Record<string, any>;
  const roster = (obj.roster && typeof obj.roster === 'object' ? obj.roster : obj) as Record<string, any>;

  const forceName = String(roster.name || obj.name || `${targetSystem} Force`);
  const forcesArr = Array.isArray(roster.forces) ? roster.forces : [];
  let detectedFaction = base.faction;
  const parsedUnits: CampaignForceUnit[] = [];

  for (const fNode of forcesArr) {
    if (!fNode || typeof fNode !== 'object') continue;
    if (fNode.catalogueName) {
      detectedFaction = String(fNode.catalogueName).replace(/^Imperium\s*-\s*/i, '');
    }
    const selections = Array.isArray(fNode.selections) ? fNode.selections : [];
    for (const sel of selections) {
      if (!sel || typeof sel !== 'object') continue;
      const selType = String(sel.type || '').toLowerCase();
      if (selType !== 'unit' && selType !== 'model') continue;

      let cost = 0;
      if (Array.isArray(sel.costs)) {
        for (const c of sel.costs) {
          const val = Number.parseFloat(String(c?.value ?? 0));
          if (!Number.isNaN(val)) cost += Math.round(val);
        }
      }

      const unit = createStarterCampaignUnit(
        targetSystem,
        meta.roles[0] || 'Unit',
        String(sel.customName || sel.name || 'Unit'),
        targetSystem === 'Kill Team' ? 1 : cost
      );

      // Extract weapon names from child selections
      const weapons: string[] = [];
      if (Array.isArray(sel.selections)) {
        for (const ch of sel.selections) {
          if (ch?.name) weapons.push(String(ch.name));
        }
      }
      unit.weapons = weapons.slice(0, 8);
      parsedUnits.push(unit);
    }
  }

  return {
    name: forceName,
    force: {
      ...base,
      faction: detectedFaction,
      units: parsedUnits.length > 0 ? parsedUnits : base.units,
    },
  };
}
