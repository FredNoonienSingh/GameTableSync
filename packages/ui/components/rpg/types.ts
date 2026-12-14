export type RpgSystemId =
  | 'D&D 5e'
  | 'Pathfinder 2e'
  | 'Call of Cthulhu 7e'
  | 'DSA 5'
  | 'Shadowrun'
  | 'Cyberpunk RED';

export interface RpgAttribute {
  key: string;
  label: string;
  value: number;
}

export interface RpgVitalResource {
  key: string;
  label: string;
  current: number;
  max: number;
}

export interface RpgSkillEntry {
  id: string;
  name: string;
  /** Primary linked attribute key (or 3 comma-separated keys for DSA 5, e.g. "KL,IN,IN") */
  attrKey: string;
  /** Modifier (+5 for 5e/PF2e), % value (65 for CoC), FW (10 for DSA 5), or Skill rank (6 for Cyberpunk/Shadowrun) */
  value: number;
  proficient?: boolean;
  /** Call of Cthulhu used-skill tick for Investigator Development Phase */
  usedCheck?: boolean;
}

export interface RpgContactEntry {
  id: string;
  name: string;
  role: string;
  connection: number;
  loyalty: number;
}

export interface RpgCampaignProgressionData {
  xpCurrent: number;
  xpTarget: number;
  goldOrCash: number;
  karmaOrIp: number;
  apTotal: number;
  apSpent: number;
  essenceOrHumanity: number;
  lifestyle: string;
  deathSavesSuccess: number;
  deathSavesFail: number;
  dyingValue: number;
  woundedValue: number;
  attunementsOrRunes: string[];
  phobiasAndScars: string[];
  dsaConditions: Record<string, number>;
  contacts: RpgContactEntry[];
}

export interface RpgAttackEntry {
  id: string;
  name: string;
  /** Attack modifier (e.g. +7), CoC % (e.g. 55), DSA AT value (e.g. 14), or Cyberpunk base */
  attackValue: number;
  damageFormula: string;
  notes?: string;
}

export interface RpgAbilityEntry {
  id: string;
  name: string;
  cost?: string;
  description: string;
}

export interface RpgCharacterSheetData {
  roleOrClass: string;
  ancestryOrOrigin: string;
  level: number;
  hpCurrent: number;
  hpMax: number;
  defenseLabel: string;
  defenseValue: number;
  speedOrInitiative: string;
  resources: RpgVitalResource[];
  attributes: RpgAttribute[];
  skills: RpgSkillEntry[];
  attacks: RpgAttackEntry[];
  abilities: RpgAbilityEntry[];
  equipment: string;
  notes: string;
  campaignProgression?: RpgCampaignProgressionData;
}

export interface SavedRpgCharacterSummary {
  id: string;
  name: string;
  system: RpgSystemId | string;
  subtitle: string;
  level: number;
  sheet: RpgCharacterSheetData;
  created_at?: string | null;
}

export type RpgRollOutcome =
  | 'crit_success'
  | 'extreme_success'
  | 'hard_success'
  | 'success'
  | 'failure'
  | 'crit_failure'
  | 'neutral';

export interface RpgCompendiumEntry {
  id: string;
  system: string;
  category: string;
  name: string;
  subtitle?: string;
  cost?: string;
  damage_formula?: string;
  attr_key?: string;
  default_value?: number;
  description: string;
  add_target: 'ability' | 'attack' | 'skill' | 'equipment' | 'reference';
}

export interface RpgDiceRollResult {
  id: string;
  timestamp: string;
  label: string;
  formula: string;
  rolls: number[];
  total: number;
  detail: string;
  outcome: RpgRollOutcome;
}

export interface RpgAccountHubLabels {
  eyebrow: string;
  title: string;
  subtitle: string;
  charactersCountSuffix: string;
  newCharacterTileTitle: string;
  newCharacterTileSubtitle: string;
  openCharacterBtn: string;
  deleteCharacterBtn: string;
  levelPrefix: string;
  hpLabel: string;
  emptyHint: string;
  backToRpgHub: string;
}

export interface RpgAccountHubViewProps {
  characters: SavedRpgCharacterSummary[];
  initialSystem?: RpgSystemId;
  builderBasePath: string;
  onDeleteCharacter?: (charId: string) => Promise<boolean>;
  docsHref?: string;
  docsLabel?: string;
  labels: RpgAccountHubLabels;
}

export interface RpgStudioLabels {
  eyebrow: string;
  title: string;
  subtitle: string;
  characterNamePlaceholder: string;
  classPlaceholder: string;
  originPlaceholder: string;
  levelLabel: string;
  saveBtn: string;
  savingBtn: string;
  savedToast: string;
  saveErrorToast: string;
  deletedToast: string;
  newCharacterBtn: string;
  deleteCharacterBtn: string;
  characterMenuTitle: string;
  savedCharactersLabel: string;
  savedCharactersPlaceholder: string;
  systemLabel: string;
  hpLabel: string;
  defenseLabel: string;
  attributesHeading: string;
  clickToRollHint: string;
  tabSkills: string;
  tabAttacks: string;
  tabAbilities: string;
  tabInventory: string;
  addSkillBtn: string;
  addAttackBtn: string;
  addAbilityBtn: string;
  skillNamePlaceholder: string;
  attackNamePlaceholder: string;
  damagePlaceholder: string;
  abilityNamePlaceholder: string;
  abilityCostPlaceholder: string;
  abilityDescPlaceholder: string;
  equipmentLabel: string;
  equipmentPlaceholder: string;
  notesLabel: string;
  notesPlaceholder: string;
  rollAttackBtn: string;
  rollDamageBtn: string;
  diceTrayTitle: string;
  diceModeNormal: string;
  diceModeAdv: string;
  diceModeDis: string;
  targetDcLabel: string;
  clearLogBtn: string;
  emptyRollLog: string;
  importBtn?: string;
  importModalTitle?: string;
  importFileBtn?: string;
  importSubmitBtn?: string;
  importCloseBtn?: string;
  importErrorMsg?: string;
  importedToast?: string;
  pathbuilderIdLabel?: string;
  exportMenuLabel?: string;
  exportGtsJsonBtn?: string;
  exportFoundryJsonBtn?: string;
  exportMarkdownBtn?: string;
  copiedToast?: string;
  compendiumBtn?: string;
  compendiumTitle?: string;
  compendiumSearchPlaceholder?: string;
  compendiumSearchBtn?: string;
  compendiumAddBtn?: string;
  compendiumAddedToast?: string;
  compendiumEmpty?: string;
  tabProgression?: string;
  progXpHeading?: string;
  progMilestoneBtn?: string;
  progTreasuryLabel?: string;
  progSurvivalHeading?: string;
  progDeathSuccessLabel?: string;
  progDeathFailLabel?: string;
  progDyingLabel?: string;
  progWoundedLabel?: string;
  progAttunementHeading?: string;
  progAttunementPlaceholder?: string;
  progAddItemBtn?: string;
  progCocDevHeading?: string;
  progCocRunDevBtn?: string;
  progPhobiasHeading?: string;
  progPhobiaPlaceholder?: string;
  progDsaApTotalLabel?: string;
  progDsaApSpentLabel?: string;
  progDsaConditionsHeading?: string;
  progGigKarmaLabel?: string;
  progGigCashLabel?: string;
  progGigEssenceLabel?: string;
  progGigLifestyleLabel?: string;
  progContactsHeading?: string;
  progContactNamePlaceholder?: string;
  progContactRolePlaceholder?: string;
  progRollCritInjuryBtn?: string;
  outcomeLabels: Record<RpgRollOutcome, string>;
}

export interface RpgCharacterStudioProps {
  savedCharacters: SavedRpgCharacterSummary[];
  onSaveCharacter?: (payload: {
    id?: string | null;
    name: string;
    system: RpgSystemId;
    subtitle: string;
    level: number;
    sheet: RpgCharacterSheetData;
  }) => Promise<{ id: string; name: string } | null>;
  onDeleteCharacter?: (charId: string) => Promise<boolean>;
  onImportCharacter?: (payload: {
    system: RpgSystemId;
    rawJson?: string;
    pathbuilderId?: string;
  }) => Promise<{
    name: string;
    system: RpgSystemId;
    subtitle: string;
    level: number;
    sheet: RpgCharacterSheetData;
    detected_format?: string;
  }>;
  onSearchCompendium?: (
    system: RpgSystemId,
    category: string,
    query: string
  ) => Promise<RpgCompendiumEntry[]>;
  initialSystem?: RpgSystemId;
  initialCharacterId?: string | null;
  lockSystem?: boolean;
  backHref?: string;
  backLabel?: string;
  labels: RpgStudioLabels;
}
