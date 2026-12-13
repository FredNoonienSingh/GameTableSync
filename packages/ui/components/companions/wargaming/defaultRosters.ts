import type { BattleCompanionArmyInput } from '../../game/battle-hud';

/* ============================================================================
   DEFAULT ROSTERS FOR AOS 4E & HORUS HERESY 30K (Compatible with ArmyListView)
   ============================================================================ */
export const DEFAULT_AOS_PLAYER_ARMY: BattleCompanionArmyInput = {
  playerName: 'Lord-Commander Bastian',
  metadata: {
    name: 'Hammers of Sigmar • Thunderstrike Host',
    system: 'AGE OF SIGMAR (4E)',
    faction: 'Stormcast Eternals',
    detachment: 'Sentinels of the Bleak Citadels',
    points: 1980,
    points_limit: 2000,
  },
  units: [
    {
      id: 'aos-sce-1',
      name: 'Lord-Vigilant on Gryph-stalker',
      points: 180,
      role: 'Hero',
      forceName: 'Generals Regiment',
      isWarlord: true,
      badges: [{ name: 'General', pts: 0, color: 'yellow' }],
      modelsText: '1x Lord-Vigilant on Gryph-stalker',
      wargearText: 'Hallowed Greataxe, Gryph-stalker Beak & Claws',
      totalModels: 1,
      totalWounds: 8,
      leadsNames: ['Liberators'],
      ledByNames: [],
      keywords: ['ORDER', 'STORMCAST ETERNALS', 'HERO', 'CAVALRY', 'RUINATION CHAMBER'],
      statProfiles: [
        {
          name: 'Lord-Vigilant on Gryph-stalker',
          typeName: 'Unit',
          characteristics: [
            { name: 'Move', $text: '10"' },
            { name: 'Health', $text: '8' },
            { name: 'Save', $text: '3+' },
            { name: 'Control', $text: '2' },
          ],
        },
      ],
      rangedWeapons: [],
      meleeWeapons: [
        {
          name: 'Hallowed Greataxe',
          typeName: 'Melee Weapons',
          characteristics: [
            { name: 'Atk', $text: '5' },
            { name: 'Hit', $text: '3+' },
            { name: 'Wnd', $text: '3+' },
            { name: 'Rnd', $text: '2' },
            { name: 'Dmg', $text: '2' },
            { name: 'Ability', $text: 'Crit (Mortal)' },
          ],
        },
        {
          name: 'Gryph-stalker Beak and Claws',
          typeName: 'Melee Weapons',
          characteristics: [
            { name: 'Atk', $text: '3' },
            { name: 'Hit', $text: '4+' },
            { name: 'Wnd', $text: '3+' },
            { name: 'Rnd', $text: '1' },
            { name: 'Dmg', $text: '2' },
            { name: 'Ability', $text: 'Companion' },
          ],
        },
      ],
      abilities: [
        {
          name: 'Deliver Judgment (Once Per Battle)',
          typeName: 'Abilities',
          characteristics: [
            {
              name: 'Effect',
              $text: 'Pick a friendly Ruination Chamber unit wholly within 12". That unit can use Fight abilities twice this phase.',
            },
          ],
        },
      ],
      rules: [{ name: 'Ward (5+)', description: 'Ruination Chamber Ward save against mortal damage.' }],
    },
    {
      id: 'aos-sce-2',
      name: 'Liberators (Reinforced)',
      points: 220,
      role: 'Infantry',
      forceName: 'Generals Regiment',
      isWarlord: false,
      badges: [{ name: 'Grandhammer ×2', pts: 0, color: 'blue' }],
      modelsText: '10x Liberators',
      wargearText: 'Warhammer & Sigmarite Shield, 2x Grandhammer',
      totalModels: 10,
      totalWounds: 20,
      leadsNames: [],
      ledByNames: ['Lord-Vigilant on Gryph-stalker'],
      keywords: ['ORDER', 'STORMCAST ETERNALS', 'INFANTRY', 'CHAMPIONS'],
      statProfiles: [
        {
          name: 'Liberator',
          typeName: 'Unit',
          characteristics: [
            { name: 'Move', $text: '5"' },
            { name: 'Health', $text: '2' },
            { name: 'Save', $text: '3+' },
            { name: 'Control', $text: '1' },
          ],
        },
      ],
      rangedWeapons: [],
      meleeWeapons: [
        {
          name: 'Warhammer',
          typeName: 'Melee Weapons',
          characteristics: [
            { name: 'Atk', $text: '2' },
            { name: 'Hit', $text: '3+' },
            { name: 'Wnd', $text: '3+' },
            { name: 'Rnd', $text: '1' },
            { name: 'Dmg', $text: '1' },
            { name: 'Ability', $text: 'Crit (Mortal)' },
          ],
        },
        {
          name: 'Grandhammer',
          typeName: 'Melee Weapons',
          characteristics: [
            { name: 'Atk', $text: '2' },
            { name: 'Hit', $text: '4+' },
            { name: 'Wnd', $text: '3+' },
            { name: 'Rnd', $text: '1' },
            { name: 'Dmg', $text: '2' },
            { name: 'Ability', $text: 'Crit (Mortal)' },
          ],
        },
      ],
      abilities: [
        {
          name: 'Stalwart Defenders',
          typeName: 'Abilities',
          characteristics: [
            {
              name: 'Effect',
              $text: 'Add 3 to this unit’s control score while it is contesting an objective wholly within friendly territory.',
            },
          ],
        },
      ],
      rules: [],
    },
    {
      id: 'aos-sce-3',
      name: 'Prosecutors',
      points: 140,
      role: 'Infantry',
      forceName: 'Generals Regiment',
      isWarlord: false,
      badges: [{ name: '3D6 Charge', pts: 0, color: 'cyan' }],
      modelsText: '3x Prosecutors',
      wargearText: 'Stormcall Javelins',
      totalModels: 3,
      totalWounds: 6,
      leadsNames: [],
      ledByNames: [],
      keywords: ['ORDER', 'STORMCAST ETERNALS', 'INFANTRY', 'FLY', 'RUINATION CHAMBER'],
      statProfiles: [
        {
          name: 'Prosecutor',
          typeName: 'Unit',
          characteristics: [
            { name: 'Move', $text: '12"' },
            { name: 'Health', $text: '2' },
            { name: 'Save', $text: '3+' },
            { name: 'Control', $text: '1' },
          ],
        },
      ],
      rangedWeapons: [
        {
          name: 'Stormcall Javelin (Thrown)',
          typeName: 'Ranged Weapons',
          characteristics: [
            { name: 'Rng', $text: '12"' },
            { name: 'Atk', $text: '1' },
            { name: 'Hit', $text: '3+' },
            { name: 'Wnd', $text: '3+' },
            { name: 'Rnd', $text: '1' },
            { name: 'Dmg', $text: 'D3' },
          ],
        },
      ],
      meleeWeapons: [
        {
          name: 'Stormcall Javelin (Melee)',
          typeName: 'Melee Weapons',
          characteristics: [
            { name: 'Atk', $text: '3' },
            { name: 'Hit', $text: '3+' },
            { name: 'Wnd', $text: '3+' },
            { name: 'Rnd', $text: '1' },
            { name: 'Dmg', $text: '1' },
            { name: 'Ability', $text: 'Charge (+1 Damage)' },
          ],
        },
      ],
      abilities: [
        {
          name: 'Heralds of Righteousness',
          typeName: 'Abilities',
          characteristics: [
            { name: 'Effect', $text: 'Roll 3D6 instead of 2D6 when making charge rolls for this unit.' },
          ],
        },
      ],
      rules: [],
    },
  ],
};

export const DEFAULT_AOS_OPPONENT_ARMY: BattleCompanionArmyInput = {
  playerName: 'Warlock Gnawtooth',
  metadata: {
    name: 'Great Clans of Blight City',
    system: 'AGE OF SIGMAR (4E)',
    faction: 'Skaven',
    detachment: 'Warpcog Convocation',
    points: 1990,
    points_limit: 2000,
  },
  units: [
    {
      id: 'aos-skv-1',
      name: 'Clawlord on Gnaw-beast',
      points: 160,
      role: 'Hero',
      forceName: 'Generals Regiment',
      isWarlord: true,
      badges: [{ name: 'General', pts: 0, color: 'yellow' }],
      modelsText: '1x Clawlord on Gnaw-beast',
      wargearText: 'Warpforged Halberd, Ratling Pistol, ChiselFangs',
      totalModels: 1,
      totalWounds: 7,
      leadsNames: ['Clanrats'],
      ledByNames: [],
      keywords: ['CHAOS', 'SKAVEN', 'VERMINUS', 'HERO', 'CAVALRY'],
      statProfiles: [
        {
          name: 'Clawlord on Gnaw-beast',
          typeName: 'Unit',
          characteristics: [
            { name: 'Move', $text: '9"' },
            { name: 'Health', $text: '7' },
            { name: 'Save', $text: '4+' },
            { name: 'Control', $text: '2' },
          ],
        },
      ],
      rangedWeapons: [
        {
          name: 'Ratling Pistol',
          typeName: 'Ranged Weapons',
          characteristics: [
            { name: 'Rng', $text: '10"' },
            { name: 'Atk', $text: 'D6' },
            { name: 'Hit', $text: '4+' },
            { name: 'Wnd', $text: '4+' },
            { name: 'Rnd', $text: '1' },
            { name: 'Dmg', $text: '1' },
          ],
        },
      ],
      meleeWeapons: [
        {
          name: 'Warpforged Halberd',
          typeName: 'Melee Weapons',
          characteristics: [
            { name: 'Atk', $text: '5' },
            { name: 'Hit', $text: '3+' },
            { name: 'Wnd', $text: '4+' },
            { name: 'Rnd', $text: '1' },
            { name: 'Dmg', $text: '2' },
          ],
        },
      ],
      abilities: [
        {
          name: 'Cornered Rat',
          typeName: 'Abilities',
          characteristics: [
            { name: 'Effect', $text: 'While this unit is damaged, add 3 to the Attacks characteristic of its Warpforged Halberd.' },
          ],
        },
      ],
      rules: [],
    },
    {
      id: 'aos-skv-2',
      name: 'Clanrats',
      points: 150,
      role: 'Infantry',
      forceName: 'Generals Regiment',
      isWarlord: false,
      badges: [{ name: 'Seething Swarm', pts: 0, color: 'teal' }],
      modelsText: '20x Clanrats',
      wargearText: 'Rusty Blades & Shields',
      totalModels: 20,
      totalWounds: 20,
      leadsNames: [],
      ledByNames: ['Clawlord on Gnaw-beast'],
      keywords: ['CHAOS', 'SKAVEN', 'VERMINUS', 'INFANTRY'],
      statProfiles: [
        {
          name: 'Clanrat',
          typeName: 'Unit',
          characteristics: [
            { name: 'Move', $text: '6"' },
            { name: 'Health', $text: '1' },
            { name: 'Save', $text: '5+' },
            { name: 'Control', $text: '1' },
          ],
        },
      ],
      rangedWeapons: [],
      meleeWeapons: [
        {
          name: 'Rusty Blade',
          typeName: 'Melee Weapons',
          characteristics: [
            { name: 'Atk', $text: '2' },
            { name: 'Hit', $text: '4+' },
            { name: 'Wnd', $text: '5+' },
            { name: 'Rnd', $text: '-' },
            { name: 'Dmg', $text: '1' },
            { name: 'Ability', $text: 'Crit (Auto-wound)' },
          ],
        },
      ],
      abilities: [
        {
          name: 'Seething Swarm (End of Any Turn)',
          typeName: 'Abilities',
          characteristics: [
            { name: 'Effect', $text: 'Return D3 slain models to this unit.' },
          ],
        },
      ],
      rules: [],
    },
    {
      id: 'aos-skv-3',
      name: 'Warplock Jezzails',
      points: 150,
      role: 'Infantry',
      forceName: 'Regiment 1',
      isWarlord: false,
      badges: [{ name: 'Skryre Snipers', pts: 0, color: 'grape' }],
      modelsText: '3x Warplock Jezzail Teams',
      wargearText: 'Warplock Jezzails & Pavises',
      totalModels: 3,
      totalWounds: 6,
      leadsNames: [],
      ledByNames: [],
      keywords: ['CHAOS', 'SKAVEN', 'SKRYRE', 'INFANTRY'],
      statProfiles: [
        {
          name: 'Warplock Jezzail Team',
          typeName: 'Unit',
          characteristics: [
            { name: 'Move', $text: '6"' },
            { name: 'Health', $text: '2' },
            { name: 'Save', $text: '4+' },
            { name: 'Control', $text: '1' },
          ],
        },
      ],
      rangedWeapons: [
        {
          name: 'Warplock Jezzail',
          typeName: 'Ranged Weapons',
          characteristics: [
            { name: 'Rng', $text: '18"' },
            { name: 'Atk', $text: '2' },
            { name: 'Hit', $text: '4+' },
            { name: 'Wnd', $text: '3+' },
            { name: 'Rnd', $text: '2' },
            { name: 'Dmg', $text: '2' },
            { name: 'Ability', $text: 'Crit (Mortal)' },
          ],
        },
      ],
      meleeWeapons: [],
      abilities: [
        {
          name: 'Warpstone Snipers',
          typeName: 'Abilities',
          characteristics: [
            { name: 'Effect', $text: 'If this unit did not use a Move ability this turn, its Ranged Range is 24".' },
          ],
        },
      ],
      rules: [],
    },
  ],
};

export const DEFAULT_30K_PLAYER_ARMY: BattleCompanionArmyInput = {
  playerName: 'Praetor Sigismund',
  metadata: {
    name: 'VII Legion • Imperial Fists',
    system: 'HORUS HERESY (30K)',
    faction: 'Imperial Fists (Loyalist)',
    detachment: 'Rite of War: The Stone Gauntlet',
    points: 2995,
    points_limit: 3000,
  },
  units: [
    {
      id: 'hh-if-1',
      name: 'Legion Praetor in Cataphractii Armour',
      points: 185,
      role: 'HQ',
      forceName: 'Crusade Force Organisation',
      isWarlord: true,
      badges: [{ name: 'Master of the Legion', pts: 0, color: 'yellow' }],
      modelsText: '1x Legion Cataphractii Praetor',
      wargearText: 'Solarite Power Gauntlet, Vigil Storm Shield, Iron Halo',
      totalModels: 1,
      totalWounds: 4,
      leadsNames: ['Phalanx Warder Squad'],
      ledByNames: [],
      keywords: ['INFANTRY', 'CHARACTER', 'HEAVY', 'IMPERIAL FISTS'],
      statProfiles: [
        {
          name: 'Legion Cataphractii Praetor',
          typeName: 'Unit',
          characteristics: [
            { name: 'M', $text: '6"' },
            { name: 'WS', $text: '6' },
            { name: 'BS', $text: '5' },
            { name: 'S', $text: '4' },
            { name: 'T', $text: '4' },
            { name: 'W', $text: '4' },
            { name: 'I', $text: '5' },
            { name: 'A', $text: '4' },
            { name: 'Ld', $text: '10' },
            { name: 'Sv', $text: '2+/3++' },
          ],
        },
      ],
      rangedWeapons: [],
      meleeWeapons: [
        {
          name: 'Solarite Power Gauntlet',
          typeName: 'Melee Weapons',
          characteristics: [
            { name: 'Range', $text: '-' },
            { name: 'S', $text: 'x2' },
            { name: 'AP', $text: '1' },
            { name: 'Type', $text: 'Melee, Unwieldy, Brutal (2)' },
          ],
        },
      ],
      abilities: [
        {
          name: 'Castellan of the Stronghold',
          typeName: 'Abilities',
          characteristics: [
            { name: 'Effect', $text: 'Friendly Imperial Fists units with Boarding Shields gain +1 Invulnerable Save while in base contact.' },
          ],
        },
      ],
      rules: [],
    },
    {
      id: 'hh-if-2',
      name: 'Phalanx Warder Squad',
      points: 275,
      role: 'Troops',
      forceName: 'Crusade Force Organisation',
      isWarlord: false,
      badges: [{ name: 'Line • Shield Wall', pts: 0, color: 'blue' }],
      modelsText: '10x Phalanx Warders',
      wargearText: 'Bolters, Boarding Shields, 3x Power Axes',
      totalModels: 10,
      totalWounds: 10,
      leadsNames: [],
      ledByNames: ['Legion Praetor in Cataphractii Armour'],
      keywords: ['INFANTRY', 'LINE', 'HEAVY', 'IMPERIAL FISTS'],
      statProfiles: [
        {
          name: 'Phalanx Warder',
          typeName: 'Unit',
          characteristics: [
            { name: 'M', $text: '7"' },
            { name: 'WS', $text: '4' },
            { name: 'BS', $text: '4' },
            { name: 'S', $text: '4' },
            { name: 'T', $text: '4' },
            { name: 'W', $text: '1' },
            { name: 'I', $text: '4' },
            { name: 'A', $text: '2' },
            { name: 'Ld', $text: '8' },
            { name: 'Sv', $text: '3+/5++' },
          ],
        },
      ],
      rangedWeapons: [
        {
          name: 'Legion Bolter (+1 To Hit)',
          typeName: 'Ranged Weapons',
          characteristics: [
            { name: 'Range', $text: '24"' },
            { name: 'S', $text: '4' },
            { name: 'AP', $text: '5' },
            { name: 'Type', $text: 'Rapid Fire' },
          ],
        },
      ],
      meleeWeapons: [
        {
          name: 'Power Axe',
          typeName: 'Melee Weapons',
          characteristics: [
            { name: 'Range', $text: '-' },
            { name: 'S', $text: '+1' },
            { name: 'AP', $text: '2' },
            { name: 'Type', $text: 'Melee, Unwieldy' },
          ],
        },
      ],
      abilities: [
        {
          name: 'Lock Step',
          typeName: 'Abilities',
          characteristics: [
            { name: 'Effect', $text: '+1 WS on a turn in which this unit was charged by an enemy unit.' },
          ],
        },
      ],
      rules: [],
    },
    {
      id: 'hh-if-3',
      name: 'Contemptor Dreadnought Talon',
      points: 205,
      role: 'Elites',
      forceName: 'Crusade Force Organisation',
      isWarlord: false,
      badges: [{ name: 'Atomantic Deflector', pts: 0, color: 'cyan' }],
      modelsText: '1x Contemptor Dreadnought',
      wargearText: 'Gravis Melta Cannon, Gravis Power Fist with Combi-Bolter',
      totalModels: 1,
      totalWounds: 6,
      leadsNames: [],
      ledByNames: [],
      keywords: ['DREADNOUGHT', 'IMPERIAL FISTS'],
      statProfiles: [
        {
          name: 'Contemptor Dreadnought',
          typeName: 'Unit',
          characteristics: [
            { name: 'M', $text: '8"' },
            { name: 'WS', $text: '5' },
            { name: 'BS', $text: '5' },
            { name: 'S', $text: '7' },
            { name: 'T', $text: '7' },
            { name: 'W', $text: '6' },
            { name: 'I', $text: '4' },
            { name: 'A', $text: '4' },
            { name: 'Ld', $text: '9' },
            { name: 'Sv', $text: '2+/5++' },
          ],
        },
      ],
      rangedWeapons: [
        {
          name: 'Gravis Melta Cannon',
          typeName: 'Ranged Weapons',
          characteristics: [
            { name: 'Range', $text: '24"' },
            { name: 'S', $text: '8' },
            { name: 'AP', $text: '1' },
            { name: 'Type', $text: 'Heavy 2, Melta' },
          ],
        },
      ],
      meleeWeapons: [
        {
          name: 'Gravis Power Fist',
          typeName: 'Melee Weapons',
          characteristics: [
            { name: 'Range', $text: '-' },
            { name: 'S', $text: '9' },
            { name: 'AP', $text: '2' },
            { name: 'Type', $text: 'Melee, Brutal (3)' },
          ],
        },
      ],
      abilities: [],
      rules: [],
    },
  ],
};

export const DEFAULT_30K_OPPONENT_ARMY: BattleCompanionArmyInput = {
  playerName: 'First Captain Abaddon',
  metadata: {
    name: 'XVI Legion • Sons of Horus',
    system: 'HORUS HERESY (30K)',
    faction: 'Sons of Horus (Traitor)',
    detachment: 'Rite of War: The Black Reaving',
    points: 2990,
    points_limit: 3000,
  },
  units: [
    {
      id: 'hh-soh-1',
      name: 'Justaerin Terminator Squad',
      points: 305,
      role: 'Elites',
      forceName: 'Crusade Force Organisation',
      isWarlord: true,
      badges: [{ name: 'Chosen Warriors', pts: 0, color: 'red' }],
      modelsText: '5x Justaerin Terminators',
      wargearText: 'Banestrike Combi-Bolters, Carsoran Power Axes, Multi-Melta',
      totalModels: 5,
      totalWounds: 10,
      leadsNames: [],
      ledByNames: [],
      keywords: ['INFANTRY', 'HEAVY', 'SONS OF HORUS'],
      statProfiles: [
        {
          name: 'Justaerin Terminator',
          typeName: 'Unit',
          characteristics: [
            { name: 'M', $text: '6"' },
            { name: 'WS', $text: '5' },
            { name: 'BS', $text: '4' },
            { name: 'S', $text: '4' },
            { name: 'T', $text: '4' },
            { name: 'W', $text: '2' },
            { name: 'I', $text: '4' },
            { name: 'A', $text: '3' },
            { name: 'Ld', $text: '9' },
            { name: 'Sv', $text: '2+/4++' },
          ],
        },
      ],
      rangedWeapons: [
        {
          name: 'Banestrike Combi-Bolter',
          typeName: 'Ranged Weapons',
          characteristics: [
            { name: 'Range', $text: '18"' },
            { name: 'S', $text: '4' },
            { name: 'AP', $text: '5' },
            { name: 'Type', $text: 'Assault 2, Breaching (6+)' },
          ],
        },
      ],
      meleeWeapons: [
        {
          name: 'Carsoran Power Axe',
          typeName: 'Melee Weapons',
          characteristics: [
            { name: 'Range', $text: '-' },
            { name: 'S', $text: '+1' },
            { name: 'AP', $text: '3' },
            { name: 'Type', $text: 'Melee, Breaching (5+)' },
          ],
        },
      ],
      abilities: [
        {
          name: 'Merciless Fighters',
          typeName: 'Abilities',
          characteristics: [
            { name: 'Effect', $text: 'In a turn in which this unit outnumbers the enemy or charges, models make +1 extra attack at Initiative 1.' },
          ],
        },
      ],
      rules: [],
    },
    {
      id: 'hh-soh-2',
      name: 'Reaver Attack Squad',
      points: 245,
      role: 'Troops',
      forceName: 'Crusade Force Organisation',
      isWarlord: false,
      badges: [{ name: 'Jump Packs • Precision', pts: 0, color: 'orange' }],
      modelsText: '10x Reavers',
      wargearText: 'Jump Packs, Chainaxes, Bolt Pistols',
      totalModels: 10,
      totalWounds: 10,
      leadsNames: [],
      ledByNames: [],
      keywords: ['INFANTRY', 'LINE', 'SONS OF HORUS'],
      statProfiles: [
        {
          name: 'Reaver',
          typeName: 'Unit',
          characteristics: [
            { name: 'M', $text: '12"' },
            { name: 'WS', $text: '5' },
            { name: 'BS', $text: '4' },
            { name: 'S', $text: '4' },
            { name: 'T', $text: '4' },
            { name: 'W', $text: '1' },
            { name: 'I', $text: '4' },
            { name: 'A', $text: '2' },
            { name: 'Ld', $text: '8' },
            { name: 'Sv', $text: '3+' },
          ],
        },
      ],
      rangedWeapons: [],
      meleeWeapons: [
        {
          name: 'Chainaxe',
          typeName: 'Melee Weapons',
          characteristics: [
            { name: 'Range', $text: '-' },
            { name: 'S', $text: '+1' },
            { name: 'AP', $text: '4' },
            { name: 'Type', $text: 'Melee, Shred' },
          ],
        },
      ],
      abilities: [],
      rules: [],
    },
  ],
};
