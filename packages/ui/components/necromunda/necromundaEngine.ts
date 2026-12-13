import type {
  NecromundaFighter,
  NecromundaFighterStats,
  NecromundaGangData,
  NecromundaHouse,
  NecromundaInjuryRollResult,
} from './types';

export const NECROMUNDA_HOUSES: NecromundaHouse[] = [
  'House Escher',
  'House Goliath',
  'House Van Saar',
  'House Orlock',
  'House Cawdor',
  'House Delaque',
  'Palanite Enforcers',
  'Corpse Grinder Cult',
  'Ash Waste Nomads',
  'Ironhead Squat Prospectors',
  'Venators',
  'Outcasts',
];

export const NECROMUNDA_STAT_KEYS: Array<keyof NecromundaFighterStats> = [
  'M',
  'WS',
  'BS',
  'S',
  'T',
  'W',
  'I',
  'A',
  'Ld',
  'Cl',
  'Wil',
  'Int',
];

export function computeGangRating(gang: NecromundaGangData): number {
  return (gang.fighters || [])
    .filter((f) => f.status !== 'Dead')
    .reduce((sum, f) => sum + (f.cost || 0), 0);
}

export function computeVaultValue(gang: NecromundaGangData): number {
  return (gang.vault || []).reduce(
    (sum, item) => sum + (item.cost || 0) * Math.max(1, item.quantity || 1),
    0
  );
}

export function computeGangWealth(gang: NecromundaGangData): number {
  return computeGangRating(gang) + (gang.credits || 0) + computeVaultValue(gang);
}

export { compressImageToDataUrl } from '../../utils/image';

function matchNecromundaHouse(raw: string): NecromundaHouse {
  const low = (raw || '').toLowerCase();
  for (const h of NECROMUNDA_HOUSES) {
    const key = h.replace(/^House\s+/i, '').toLowerCase();
    if (low.includes(key)) return h;
  }
  return 'House Escher';
}

function matchFighterRole(raw: string): NecromundaFighter['role'] {
  const low = (raw || '').toLowerCase();
  if (low.includes('leader') || low.includes('queen') || low.includes('forge tyrant') || low.includes('prime') || low.includes('captain') || low.includes('boss')) {
    return 'Leader';
  }
  if (low.includes('champion') || low.includes('matriarch') || low.includes('death-maiden') || low.includes('stimmer') || low.includes('augmek') || low.includes('arms master')) {
    return 'Champion';
  }
  if (low.includes('specialist')) return 'Specialist';
  if (low.includes('prospect') || low.includes('wyld') || low.includes('wrecker')) return 'Prospect';
  if (low.includes('juve') || low.includes('little sister') || low.includes('bully')) return 'Juve';
  if (low.includes('brute') || low.includes('ambot') || low.includes('ogryn') || low.includes('zerker')) return 'Brute';
  if (low.includes('hanger') || low.includes('doc') || low.includes('ammo-jack')) return 'Hanger-on';
  return 'Ganger';
}

function sumSelectionCosts(sel: any): number {
  let total = 0;
  if (Array.isArray(sel?.costs)) {
    for (const c of sel.costs) {
      const val = Number(c?.value || 0);
      if (!Number.isNaN(val)) total += val;
    }
  }
  if (Array.isArray(sel?.selections)) {
    for (const child of sel.selections) {
      total += sumSelectionCosts(child);
    }
  }
  return Math.round(total);
}

/**
 * Converts a NewRecruit / BSData JSON roster (or YakTribe gang JSON) into a Necromunda Gang starting point.
 */
export function parseRosterToNecromundaGang(rawData: unknown): {
  name: string;
  gang: NecromundaGangData;
} {
  const root = (rawData && typeof rawData === 'object' ? rawData : {}) as any;

  // 1. YakTribe Gang JSON support
  if (root.gang && Array.isArray(root.gang.gangers)) {
    const yg = root.gang;
    const house = matchNecromundaHouse(String(yg.gang_type || yg.gang_name || ''));
    const fighters: NecromundaFighter[] = yg.gangers.map((g: any, idx: number) => ({
      id: `yk-${Date.now()}-${idx}`,
      name: String(g.name || `Fighter ${idx + 1}`),
      role: matchFighterRole(String(g.type || '')),
      status: g.status === 'Dead' ? 'Dead' : g.status === 'In Recovery' ? 'In Recovery' : 'Active',
      cost: Number(g.cost || 0),
      xp: Number(g.xp || 0),
      advancements: Array.isArray(g.advancements) ? g.advancements.map(String) : [],
      injuries: Array.isArray(g.injuries) ? g.injuries.map(String) : [],
      weapons: Array.isArray(g.equipment)
        ? g.equipment.map((eq: any) => String(eq?.name || eq)).filter(Boolean)
        : [],
      wargear: [],
      skills: Array.isArray(g.skills) ? g.skills.map(String) : [],
      backstory: String(g.notes || ''),
      stats: {
        M: String(g.m || '5"'),
        WS: String(g.ws || '4+'),
        BS: String(g.bs || '4+'),
        S: String(g.s || '3'),
        T: String(g.t || '3'),
        W: String(g.w || '1'),
        I: String(g.i || '3+'),
        A: String(g.a || '1'),
        Ld: String(g.ld || '7+'),
        Cl: String(g.cl || '7+'),
        Wil: String(g.wil || '7+'),
        Int: String(g.int || '7+'),
      },
    }));
    return {
      name: String(yg.gang_name || 'Imported Gang'),
      gang: {
        ...createDefaultNecromundaGang(house),
        house,
        credits: Number(yg.credits || 0),
        reputation: Number(yg.reputation || 1),
        fighters: fighters.length > 0 ? fighters : createDefaultNecromundaGang(house).fighters,
      },
    };
  }

  // 2. NewRecruit / BattleScribe JSON support (root.roster or root)
  const roster = root.roster || root;
  const forces = Array.isArray(roster.forces) ? roster.forces : [];
  const firstForce = forces[0] || {};
  const house = matchNecromundaHouse(
    `${firstForce.catalogueName || ''} ${roster.name || ''}`
  );
  const fighters: NecromundaFighter[] = [];

  for (const force of forces) {
    const selections = Array.isArray(force?.selections) ? force.selections : [];
    for (const sel of selections) {
      if (!sel || typeof sel !== 'object') continue;
      const selType = String(sel.type || '').toLowerCase();
      const catNames = Array.isArray(sel.categories)
        ? sel.categories.map((c: any) => String(c?.name || '')).join(' ')
        : '';
      // Skip non-fighter config entries (like Gang Stash / Credits / House Rules)
      const isUnitOrModel =
        selType === 'model' ||
        selType === 'unit' ||
        (Array.isArray(sel.profiles) && sel.profiles.length > 0);
      if (!isUnitOrModel) continue;

      const role = matchFighterRole(`${catNames} ${sel.name || ''}`);
      const starter = createStarterFighter(
        house,
        role,
        String(sel.customName || sel.name || 'Fighter')
      );

      // Extract 12-stat profile from characteristics if present
      const allProfiles: any[] = [];
      const collectProfiles = (node: any) => {
        if (Array.isArray(node?.profiles)) allProfiles.push(...node.profiles);
        if (Array.isArray(node?.selections)) node.selections.forEach(collectProfiles);
      };
      collectProfiles(sel);

      const statMap: Record<string, string> = {};
      for (const prof of allProfiles) {
        if (!Array.isArray(prof?.characteristics)) continue;
        for (const ch of prof.characteristics) {
          const cname = String(ch?.name || '').trim();
          const cval = String(ch?.$text ?? ch?.value ?? '').trim();
          if (cname && cval && !statMap[cname.toLowerCase()]) {
            statMap[cname.toLowerCase()] = cval;
          }
        }
      }

      const nextStats: NecromundaFighterStats = {
        M: statMap['m'] || starter.stats.M,
        WS: statMap['ws'] || starter.stats.WS,
        BS: statMap['bs'] || starter.stats.BS,
        S: statMap['s'] || starter.stats.S,
        T: statMap['t'] || starter.stats.T,
        W: statMap['w'] || starter.stats.W,
        I: statMap['i'] || starter.stats.I,
        A: statMap['a'] || starter.stats.A,
        Ld: statMap['ld'] || starter.stats.Ld,
        Cl: statMap['cl'] || starter.stats.Cl,
        Wil: statMap['wil'] || starter.stats.Wil,
        Int: statMap['int'] || starter.stats.Int,
      };

      const weapons: string[] = [];
      const skills: string[] = [];
      const childSels = Array.isArray(sel.selections) ? sel.selections : [];
      for (const child of childSels) {
        const nm = String(child?.name || '').trim();
        if (!nm) continue;
        const cGroup = String(child?.group || '').toLowerCase();
        if (cGroup.includes('skill')) {
          skills.push(nm);
        } else {
          weapons.push(nm);
        }
      }

      const computedCost = sumSelectionCosts(sel);
      fighters.push({
        ...starter,
        id: `nr-${Date.now()}-${fighters.length}`,
        cost: computedCost > 0 ? computedCost : starter.cost,
        stats: nextStats,
        weapons: weapons.length > 0 ? weapons : starter.weapons,
        skills,
        backstory: String(sel.customNotes || ''),
      });
    }
  }

  return {
    name: String(roster.name || `${house} Gang`),
    gang: {
      ...createDefaultNecromundaGang(house),
      house,
      fighters: fighters.length > 0 ? fighters : createDefaultNecromundaGang(house).fighters,
    },
  };
}

/**
 * Rolls an authentic Necromunda D66 Lasting Injury (tens die 1-6, ones die 1-6).
 */
export function rollD66LastingInjury(): NecromundaInjuryRollResult {
  const tens = Math.floor(Math.random() * 6) + 1;
  const ones = Math.floor(Math.random() * 6) + 1;
  const roll = tens * 10 + ones;

  if (roll <= 26) {
    const xpGain = Math.floor(Math.random() * 3) + 1;
    return {
      roll,
      name: 'Lesson Learned',
      effect: `Fighter recovers immediately and gains +${xpGain} XP (D3).`,
      xpBonus: xpGain,
    };
  }
  if (roll <= 45) {
    return {
      roll,
      name: 'Out Cold',
      effect: 'Fighter misses the rest of the battle but suffers no lasting effects.',
    };
  }
  if (roll === 46) {
    return {
      roll,
      name: 'Convalescence',
      effect: 'Fighter goes Into Recovery and misses the next battle.',
      setsRecovery: true,
    };
  }
  if (roll === 51) {
    return {
      roll,
      name: 'Humiliated',
      effect: 'In Recovery; -1 Leadership & -1 Cool until next battle.',
      setsRecovery: true,
      addsScar: true,
    };
  }
  if (roll === 52) {
    return {
      roll,
      name: 'Head Injury',
      effect: 'In Recovery; permanently -1 Intelligence & -1 Willpower.',
      setsRecovery: true,
      addsScar: true,
    };
  }
  if (roll === 53) {
    return {
      roll,
      name: 'Eye Injury',
      effect: 'In Recovery; permanently -1 BS.',
      setsRecovery: true,
      addsScar: true,
    };
  }
  if (roll === 54) {
    return {
      roll,
      name: 'Hand Injury',
      effect: 'In Recovery; permanently -1 WS.',
      setsRecovery: true,
      addsScar: true,
    };
  }
  if (roll === 55) {
    return {
      roll,
      name: 'Hobbled',
      effect: 'In Recovery; permanently -1" Movement.',
      setsRecovery: true,
      addsScar: true,
    };
  }
  if (roll === 56) {
    return {
      roll,
      name: 'Spinal Injury',
      effect: 'In Recovery; permanently -1 Strength.',
      setsRecovery: true,
      addsScar: true,
    };
  }
  if (roll === 61) {
    return {
      roll,
      name: 'Enfeebled',
      effect: 'In Recovery; permanently -1 Toughness.',
      setsRecovery: true,
      addsScar: true,
    };
  }
  if (roll === 62) {
    return {
      roll,
      name: 'Severed Arm / Critical Injury',
      effect: 'Requires Rogue Doc visit or permanent combat penalty.',
      setsRecovery: true,
      addsScar: true,
    };
  }
  if (roll === 63) {
    return {
      roll,
      name: 'Partially Deafened',
      effect: 'In Recovery; permanently -1 Initiative.',
      setsRecovery: true,
      addsScar: true,
    };
  }
  if (roll === 64) {
    return {
      roll,
      name: 'Impressive Scars',
      effect: 'Fighter gains +1 Cool (permanently).',
      addsScar: true,
    };
  }
  if (roll === 65) {
    return {
      roll,
      name: 'Horrid Scars',
      effect: 'Fighter gains the Fearsome skill.',
      addsScar: true,
    };
  }
  return {
    roll,
    name: 'Memorable Death',
    effect: 'Fighter is slain! Equipment may be recovered into the Gang Vault.',
    setsDead: true,
    addsScar: true,
  };
}

export function createStarterFighter(
  house: NecromundaHouse,
  role: NecromundaFighter['role'],
  name: string
): NecromundaFighter {
  const isGoliath = house === 'House Goliath';
  const isVanSaar = house === 'House Van Saar';
  const isEscher = house === 'House Escher';

  const baseStats: NecromundaFighterStats = {
    M: isEscher ? '5"' : isGoliath || isVanSaar ? '4"' : '5"',
    WS: role === 'Leader' || role === 'Champion' ? '3+' : '4+',
    BS: isVanSaar ? '2+' : role === 'Leader' || role === 'Champion' ? '3+' : '4+',
    S: isGoliath ? '4' : '3',
    T: isGoliath ? '4' : '3',
    W: role === 'Leader' || role === 'Champion' ? '2' : '1',
    I: isEscher ? '2+' : isGoliath ? '4+' : '3+',
    A: role === 'Leader' ? '3' : role === 'Champion' ? '2' : '1',
    Ld: role === 'Leader' ? '5+' : '7+',
    Cl: role === 'Leader' ? '5+' : isGoliath ? '5+' : '7+',
    Wil: '7+',
    Int: isVanSaar ? '5+' : '7+',
  };

  return {
    id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    role,
    status: 'Active',
    cost: role === 'Leader' ? 165 : role === 'Champion' ? 125 : 75,
    xp: 0,
    advancements: [],
    injuries: [],
    weapons: role === 'Leader' ? ['Plasma Pistol', 'Power Sword'] : ['Lasgun'],
    wargear: ['Flak Armour'],
    skills: role === 'Leader' ? ['Overseer'] : [],
    stats: baseStats,
  };
}

export function createDefaultNecromundaGang(house: NecromundaHouse = 'House Escher'): NecromundaGangData {
  return {
    house,
    credits: 120,
    reputation: 1,
    fighters: [
      createStarterFighter(house, 'Leader', 'Gang Queen / Boss'),
      createStarterFighter(house, 'Champion', 'Death-Maiden / Bruiser'),
      createStarterFighter(house, 'Ganger', 'Underhive Trooper'),
    ],
    vault: [
      {
        id: 'v-1',
        name: 'Frag Grenades',
        category: 'Wargear',
        cost: 30,
        quantity: 1,
        notes: 'Blast (3"), Knockback',
      },
      {
        id: 'v-2',
        name: 'Medicae Kit',
        category: 'Wargear',
        cost: 30,
        quantity: 1,
        notes: '+1 Recovery roll',
      },
    ],
    territories: [
      {
        id: 't-1',
        name: 'Settlement',
        boon: 'Recruit free Juve on 6 (2D6 post-battle)',
        incomeDice: 1,
        incomeMultiplier: 10,
        controlled: true,
      },
      {
        id: 't-2',
        name: 'Mine Workings',
        boon: 'Captives can be put to work for extra income',
        incomeDice: 2,
        incomeMultiplier: 10,
        controlled: true,
      },
    ],
    battleLog: [],
    notes: '',
  };
}
