import type {
  RpgAttribute,
  RpgCharacterSheetData,
  RpgDiceRollResult,
  RpgRollOutcome,
  RpgSkillEntry,
  RpgSystemId,
} from './types';

export const SUPPORTED_RPG_SYSTEMS: RpgSystemId[] = [
  'D&D 5e',
  'Pathfinder 2e',
  'Call of Cthulhu 7e',
  'DSA 5',
  'Cyberpunk RED',
];

export function rollDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

export function getD20Mod(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function formatSigned(val: number): string {
  return val >= 0 ? `+${val}` : `${val}`;
}

function makeRollId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function nowTimeStr(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

export function rollFreeDice(sides: number, count = 1, modifier = 0, label?: string): RpgDiceRollResult {
  const rolls: number[] = [];
  for (let i = 0; i < count; i += 1) {
    rolls.push(rollDie(sides));
  }
  const sum = rolls.reduce((a, b) => a + b, 0) + modifier;
  let outcome: RpgRollOutcome = 'neutral';
  if (count === 1 && sides === 20) {
    if (rolls[0] === 20) outcome = 'crit_success';
    else if (rolls[0] === 1) outcome = 'crit_failure';
  }
  const modStr = modifier !== 0 ? ` ${formatSigned(modifier)}` : '';
  return {
    id: makeRollId(),
    timestamp: nowTimeStr(),
    label: label || `${count}d${sides}${modStr}`,
    formula: `${count}d${sides}${modStr}`,
    rolls,
    total: sum,
    detail: `[${rolls.join(', ')}]${modStr}`,
    outcome,
  };
}

export function rollDamageFormula(formula: string, label: string): RpgDiceRollResult {
  const clean = formula.trim().toLowerCase().replace(/\s+/g, '');
  const m = clean.match(/^(\d+)d(\d+)([+-]\d+)?$/);
  if (!m) {
    const fallback = rollDie(6);
    return {
      id: makeRollId(),
      timestamp: nowTimeStr(),
      label,
      formula: formula || '1d6',
      rolls: [fallback],
      total: fallback,
      detail: `[${fallback}]`,
      outcome: 'neutral',
    };
  }
  const count = Math.min(20, Math.max(1, Number.parseInt(m[1], 10)));
  const sides = Math.min(100, Math.max(2, Number.parseInt(m[2], 10)));
  const mod = m[3] ? Number.parseInt(m[3], 10) : 0;
  return rollFreeDice(sides, count, mod, label);
}

export function rollSystemSkillOrAttr(params: {
  system: RpgSystemId;
  label: string;
  skill?: RpgSkillEntry;
  attribute?: RpgAttribute;
  allAttributes: RpgAttribute[];
  mode?: 'normal' | 'adv' | 'dis';
  targetDc?: number;
}): RpgDiceRollResult {
  const { system, label, skill, attribute, allAttributes, mode = 'normal', targetDc } = params;

  // 1. D&D 5e
  if (system === 'D&D 5e') {
    const mod = skill ? skill.value : getD20Mod(attribute?.value ?? 10);
    const r1 = rollDie(20);
    const r2 = mode !== 'normal' ? rollDie(20) : null;
    const chosen =
      r2 === null ? r1 : mode === 'adv' ? Math.max(r1, r2) : Math.min(r1, r2);
    const total = chosen + mod;
    let outcome: RpgRollOutcome = 'neutral';
    if (chosen === 20) outcome = 'crit_success';
    else if (chosen === 1) outcome = 'crit_failure';
    else if (targetDc && targetDc > 0) outcome = total >= targetDc ? 'success' : 'failure';

    return {
      id: makeRollId(),
      timestamp: nowTimeStr(),
      label,
      formula: `1d20 ${formatSigned(mod)}${mode !== 'normal' ? ` (${mode.toUpperCase()})` : ''}`,
      rolls: r2 !== null ? [r1, r2] : [r1],
      total,
      detail:
        r2 !== null
          ? `[${r1}, ${r2}] → ${chosen} ${formatSigned(mod)}`
          : `[${r1}] ${formatSigned(mod)}`,
      outcome,
    };
  }

  // 2. Pathfinder 2e (4 Degrees of Success)
  if (system === 'Pathfinder 2e') {
    const mod = skill ? skill.value : getD20Mod(attribute?.value ?? 10);
    const r1 = rollDie(20);
    const total = r1 + mod;
    let outcome: RpgRollOutcome = 'neutral';
    const dc = targetDc && targetDc > 0 ? targetDc : 15;
    if (total >= dc + 10) outcome = 'crit_success';
    else if (total >= dc) outcome = 'success';
    else if (total <= dc - 10) outcome = 'crit_failure';
    else outcome = 'failure';

    // Nat 20 upgrades 1 step, Nat 1 downgrades 1 step
    const ladder: RpgRollOutcome[] = ['crit_failure', 'failure', 'success', 'crit_success'];
    const idx = ladder.indexOf(outcome);
    if (r1 === 20 && idx >= 0 && idx < 3) outcome = ladder[idx + 1];
    if (r1 === 1 && idx > 0) outcome = ladder[idx - 1];

    return {
      id: makeRollId(),
      timestamp: nowTimeStr(),
      label,
      formula: `1d20 ${formatSigned(mod)} vs DC ${dc}`,
      rolls: [r1],
      total,
      detail: `[${r1}] ${formatSigned(mod)} = ${total} (DC ${dc})`,
      outcome,
    };
  }

  // 3. Call of Cthulhu 7e (d100 Percentile)
  if (system === 'Call of Cthulhu 7e') {
    const target = skill ? skill.value : (attribute?.value ?? 50);
    const roll = rollDie(100);
    const hard = Math.floor(target / 2);
    const extreme = Math.floor(target / 5);
    const fumbleThreshold = target < 50 ? 96 : 100;

    let outcome: RpgRollOutcome = 'failure';
    if (roll === 1) outcome = 'crit_success';
    else if (roll >= fumbleThreshold) outcome = 'crit_failure';
    else if (roll <= extreme) outcome = 'extreme_success';
    else if (roll <= hard) outcome = 'hard_success';
    else if (roll <= target) outcome = 'success';

    return {
      id: makeRollId(),
      timestamp: nowTimeStr(),
      label,
      formula: `1d100 ≤ ${target}%`,
      rolls: [roll],
      total: roll,
      detail: `${roll} / ${target}% (Hard ≤${hard}, Ext ≤${extreme})`,
      outcome,
    };
  }

  // 4. DSA 5 (3d20 Talent Probe with FP & QS 1-6, or 1d20 Attribute Probe)
  if (system === 'DSA 5') {
    if (skill) {
      const keys = skill.attrKey.split(',').map((k) => k.trim().toUpperCase());
      const attrVals = [0, 1, 2].map((i) => {
        const k = keys[i] || keys[0] || 'MU';
        const found = allAttributes.find((a) => a.key.toUpperCase() === k);
        return { key: k, val: found?.value ?? 12 };
      });
      const rolls = [rollDie(20), rollDie(20), rollDie(20)];
      const ones = rolls.filter((r) => r === 1).length;
      const twenties = rolls.filter((r) => r === 20).length;

      let deficit = 0;
      for (let i = 0; i < 3; i += 1) {
        if (rolls[i] > attrVals[i].val) {
          deficit += rolls[i] - attrVals[i].val;
        }
      }
      const fp = skill.value - deficit;
      const qs = fp < 0 ? 0 : Math.min(6, Math.max(1, Math.ceil(fp / 3)));

      let outcome: RpgRollOutcome = fp >= 0 ? 'success' : 'failure';
      if (ones >= 2) outcome = 'crit_success';
      else if (twenties >= 2) outcome = 'crit_failure';

      return {
        id: makeRollId(),
        timestamp: nowTimeStr(),
        label,
        formula: `3d20 (${attrVals.map((a) => `${a.key} ${a.val}`).join('/')}) FW ${skill.value}`,
        rolls,
        total: Math.max(0, fp),
        detail: `[${rolls.join(' / ')}] → FP ${fp}${fp >= 0 ? ` • QS ${qs}` : ''}`,
        outcome,
      };
    }

    const target = attribute?.value ?? 12;
    const r = rollDie(20);
    let outcome: RpgRollOutcome = r <= target ? 'success' : 'failure';
    if (r === 1) outcome = 'crit_success';
    else if (r === 20) outcome = 'crit_failure';

    return {
      id: makeRollId(),
      timestamp: nowTimeStr(),
      label,
      formula: `1d20 ≤ ${target}`,
      rolls: [r],
      total: r,
      detail: `[${r}] vs ${target}`,
      outcome,
    };
  }

  // 5. Cyberpunk RED (1d10 + STAT + Skill with Exploding 10 / Imploding 1)
  const linkedAttr = skill
    ? allAttributes.find((a) => a.key.toUpperCase() === skill.attrKey.toUpperCase())
    : attribute;
  const statVal = linkedAttr?.value ?? 6;
  const skillVal = skill ? skill.value : 0;
  const baseRoll = rollDie(10);
  const rolls = [baseRoll];
  let total = baseRoll + statVal + skillVal;
  let outcome: RpgRollOutcome = 'neutral';
  let detail = `[${baseRoll}] + ${statVal}${skill ? ` + ${skillVal}` : ''}`;

  if (baseRoll === 10) {
    const bonus = rollDie(10);
    rolls.push(bonus);
    total += bonus;
    outcome = 'crit_success';
    detail = `[10! + ${bonus}] + ${statVal}${skill ? ` + ${skillVal}` : ''}`;
  } else if (baseRoll === 1) {
    const penalty = rollDie(10);
    rolls.push(penalty);
    total -= penalty;
    outcome = 'crit_failure';
    detail = `[1! - ${penalty}] + ${statVal}${skill ? ` + ${skillVal}` : ''}`;
  } else if (targetDc && targetDc > 0) {
    outcome = total >= targetDc ? 'success' : 'failure';
  }

  return {
    id: makeRollId(),
    timestamp: nowTimeStr(),
    label,
    formula: `1d10 + ${statVal}${skill ? ` + ${skillVal}` : ''}`,
    rolls,
    total,
    detail,
    outcome,
  };
}

export function createDefaultSheet(system: RpgSystemId): RpgCharacterSheetData {
  if (system === 'D&D 5e') {
    return {
      roleOrClass: 'Fighter',
      ancestryOrOrigin: 'Human',
      level: 3,
      hpCurrent: 28,
      hpMax: 28,
      defenseLabel: 'AC',
      defenseValue: 17,
      speedOrInitiative: '30 ft • Init +2',
      resources: [
        { key: 'hit_dice', label: 'Hit Dice (d10)', current: 3, max: 3 },
        { key: 'second_wind', label: 'Second Wind', current: 1, max: 1 },
      ],
      attributes: [
        { key: 'STR', label: 'STR', value: 16 },
        { key: 'DEX', label: 'DEX', value: 14 },
        { key: 'CON', label: 'CON', value: 14 },
        { key: 'INT', label: 'INT', value: 10 },
        { key: 'WIS', label: 'WIS', value: 12 },
        { key: 'CHA', label: 'CHA', value: 10 },
      ],
      skills: [
        { id: 'athletics', name: 'Athletics', attrKey: 'STR', value: 5, proficient: true },
        { id: 'perception', name: 'Perception', attrKey: 'WIS', value: 3, proficient: true },
        { id: 'stealth', name: 'Stealth', attrKey: 'DEX', value: 2, proficient: false },
        { id: 'intimidation', name: 'Intimidation', attrKey: 'CHA', value: 2, proficient: true },
      ],
      attacks: [
        { id: 'longsword', name: 'Longsword', attackValue: 5, damageFormula: '1d8+3', notes: 'Slashing (Versatile 1d10)' },
        { id: 'longbow', name: 'Longbow', attackValue: 4, damageFormula: '1d8+2', notes: 'Piercing (150/600 ft)' },
      ],
      abilities: [
        { id: 'action_surge', name: 'Action Surge', cost: '1 / Short Rest', description: 'Take one additional action on your turn.' },
      ],
      equipment: 'Chain Mail, Shield, Explorer’s Pack, 25 GP',
      notes: '',
    };
  }

  if (system === 'Pathfinder 2e') {
    return {
      roleOrClass: 'Ranger',
      ancestryOrOrigin: 'Elf',
      level: 3,
      hpCurrent: 38,
      hpMax: 38,
      defenseLabel: 'AC',
      defenseValue: 20,
      speedOrInitiative: '30 ft • Perc +9',
      resources: [
        { key: 'hero_points', label: 'Hero Points', current: 1, max: 3 },
        { key: 'focus', label: 'Focus Points', current: 1, max: 1 },
      ],
      attributes: [
        { key: 'STR', label: 'STR', value: 14 },
        { key: 'DEX', label: 'DEX', value: 18 },
        { key: 'CON', label: 'CON', value: 12 },
        { key: 'INT', label: 'INT', value: 12 },
        { key: 'WIS', label: 'WIS', value: 14 },
        { key: 'CHA', label: 'CHA', value: 10 },
      ],
      skills: [
        { id: 'stealth', name: 'Stealth', attrKey: 'DEX', value: 9, proficient: true },
        { id: 'survival', name: 'Survival', attrKey: 'WIS', value: 9, proficient: true },
        { id: 'nature', name: 'Nature', attrKey: 'WIS', value: 7, proficient: true },
        { id: 'acrobatics', name: 'Acrobatics', attrKey: 'DEX', value: 9, proficient: true },
      ],
      attacks: [
        { id: 'shortbow', name: 'Composite Shortbow', attackValue: 9, damageFormula: '1d6+1', notes: 'Deadly d10, Range 60 ft' },
        { id: 'shortsword', name: 'Shortsword', attackValue: 9, damageFormula: '1d6+2', notes: 'Agile, Finesse, Versatile S' },
      ],
      abilities: [
        { id: 'hunt_prey', name: 'Hunt Prey', cost: '1 Action', description: 'Designate a single creature as your prey to gain +2 Seek/Track and ignore second range increment.' },
      ],
      equipment: 'Leather Armor, 20 Arrows, Adventurer’s Pack, 15 GP',
      notes: '',
    };
  }

  if (system === 'Call of Cthulhu 7e') {
    return {
      roleOrClass: 'Private Investigator',
      ancestryOrOrigin: 'Arkham, 1925',
      level: 1,
      hpCurrent: 12,
      hpMax: 12,
      defenseLabel: 'Dodge',
      defenseValue: 35,
      speedOrInitiative: 'MOV 8 • Build 0',
      resources: [
        { key: 'sanity', label: 'Sanity (SAN)', current: 60, max: 99 },
        { key: 'luck', label: 'Luck', current: 55, max: 99 },
        { key: 'mp', label: 'Magic Points', current: 12, max: 12 },
      ],
      attributes: [
        { key: 'STR', label: 'STR', value: 55 },
        { key: 'CON', label: 'CON', value: 60 },
        { key: 'SIZ', label: 'SIZ', value: 60 },
        { key: 'DEX', label: 'DEX', value: 70 },
        { key: 'APP', label: 'APP', value: 50 },
        { key: 'INT', label: 'INT', value: 75 },
        { key: 'POW', label: 'POW', value: 60 },
        { key: 'EDU', label: 'EDU', value: 70 },
      ],
      skills: [
        { id: 'spot_hidden', name: 'Spot Hidden', attrKey: 'INT', value: 65, proficient: true },
        { id: 'library_use', name: 'Library Use', attrKey: 'EDU', value: 60, proficient: true },
        { id: 'psychology', name: 'Psychology', attrKey: 'INT', value: 50, proficient: true },
        { id: 'firearms', name: 'Firearms (Handgun)', attrKey: 'DEX', value: 55, proficient: true },
        { id: 'stealth', name: 'Stealth', attrKey: 'DEX', value: 45, proficient: false },
      ],
      attacks: [
        { id: 'revolver', name: '.38 Revolver', attackValue: 55, damageFormula: '1d10', notes: 'Range 15 yd • 6 Shots' },
        { id: 'brawl', name: 'Fighting (Brawl)', attackValue: 40, damageFormula: '1d3', notes: 'Melee' },
      ],
      abilities: [
        { id: 'push_roll', name: 'Push the Roll', cost: 'Risk', description: 'Re-roll a failed skill check by justifying a second attempt — failure carries dire consequences.' },
      ],
      equipment: '.38 Revolver, Flashlight, Magnifying Glass, Notebook, $45',
      notes: '',
    };
  }

  if (system === 'DSA 5') {
    return {
      roleOrClass: 'Söldner / Magier',
      ancestryOrOrigin: 'Mittelreicher',
      level: 1100,
      hpCurrent: 32,
      hpMax: 32,
      defenseLabel: 'RS',
      defenseValue: 3,
      speedOrInitiative: 'GS 8 • INI 13',
      resources: [
        { key: 'asp', label: 'Astralenergie (AsP)', current: 24, max: 24 },
        { key: 'kap', label: 'Karmaenergie (KaP)', current: 0, max: 0 },
        { key: 'schips', label: 'Schicksalspunkte', current: 3, max: 3 },
      ],
      attributes: [
        { key: 'MU', label: 'MU', value: 13 },
        { key: 'KL', label: 'KL', value: 13 },
        { key: 'IN', label: 'IN', value: 14 },
        { key: 'CH', label: 'CH', value: 12 },
        { key: 'FF', label: 'FF', value: 12 },
        { key: 'GE', label: 'GE', value: 13 },
        { key: 'KO', label: 'KO', value: 13 },
        { key: 'KK', label: 'KK', value: 12 },
      ],
      skills: [
        { id: 'sinnenschaerfe', name: 'Sinnenschärfe', attrKey: 'KL,IN,IN', value: 8, proficient: true },
        { id: 'koerperbeherrschung', name: 'Körperbeherrschung', attrKey: 'GE,GE,KO', value: 7, proficient: true },
        { id: 'verbergen', name: 'Verbergen', attrKey: 'MU,IN,GE', value: 6, proficient: true },
        { id: 'ueberreden', name: 'Überreden', attrKey: 'MU,IN,CH', value: 6, proficient: true },
        { id: 'heilkunde_wunden', name: 'Heilkunde Wunden', attrKey: 'KL,FF,FF', value: 5, proficient: true },
      ],
      attacks: [
        { id: 'langschwert', name: 'Langschwert (AT 14 / PA 9)', attackValue: 14, damageFormula: '1d6+4', notes: 'Mittel' },
        { id: 'dolch', name: 'Dolch (AT 12 / PA 7)', attackValue: 12, damageFormula: '1d6+1', notes: 'Kurz' },
      ],
      abilities: [
        { id: 'wuchtschlag', name: 'Wuchtschlag I', cost: 'AT -2', description: 'Erhöht die TP eines erfolgreichen Nahkampfangriffs um +2.' },
      ],
      equipment: 'Lederrüstung (RS 3), Langschwert, Proviantpaket, 18 Dukaten',
      notes: '',
    };
  }

  // Cyberpunk RED
  return {
    roleOrClass: 'Solo',
    ancestryOrOrigin: 'Night City Streetkid',
    level: 4,
    hpCurrent: 40,
    hpMax: 40,
    defenseLabel: 'SP',
    defenseValue: 11,
    speedOrInitiative: 'MOVE 6 • Combat Awareness 4',
    resources: [
      { key: 'humanity', label: 'Humanity', current: 52, max: 60 },
      { key: 'luck', label: 'Luck Pool', current: 6, max: 6 },
    ],
    attributes: [
      { key: 'INT', label: 'INT', value: 6 },
      { key: 'REF', label: 'REF', value: 8 },
      { key: 'DEX', label: 'DEX', value: 7 },
      { key: 'TECH', label: 'TECH', value: 5 },
      { key: 'COOL', label: 'COOL', value: 6 },
      { key: 'WILL', label: 'WILL', value: 6 },
      { key: 'LUCK', label: 'LUCK', value: 6 },
      { key: 'MOVE', label: 'MOVE', value: 6 },
      { key: 'BODY', label: 'BODY', value: 7 },
      { key: 'EMP', label: 'EMP', value: 6 },
    ],
    skills: [
      { id: 'handgun', name: 'Handgun', attrKey: 'REF', value: 6, proficient: true },
      { id: 'evasion', name: 'Evasion', attrKey: 'DEX', value: 6, proficient: true },
      { id: 'perception', name: 'Perception', attrKey: 'INT', value: 5, proficient: true },
      { id: 'stealth', name: 'Stealth', attrKey: 'DEX', value: 4, proficient: true },
      { id: 'streetwise', name: 'Streetwise', attrKey: 'COOL', value: 5, proficient: true },
    ],
    attacks: [
      { id: 'heavy_pistol', name: 'Heavy Pistol', attackValue: 14, damageFormula: '3d6', notes: 'ROF 2 • 8 Shots' },
      { id: 'heavy_melee', name: 'Kendachi Mono-Three', attackValue: 13, damageFormula: '3d6', notes: 'ROF 2 • Ignores half SP' },
    ],
    abilities: [
      { id: 'combat_awareness', name: 'Combat Awareness (Rank 4)', cost: 'Passive', description: 'Allocate 4 points across Spot Weakness, Precision Attack, Initiative Reaction, or Damage Deflection.' },
    ],
    equipment: 'Light Armorjack (SP 11), Agent, Cyberoptics (Low Light), 500 eb',
    notes: '',
  };
}
