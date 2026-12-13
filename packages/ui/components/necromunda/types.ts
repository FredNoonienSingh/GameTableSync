export type NecromundaHouse =
  | 'House Escher'
  | 'House Goliath'
  | 'House Van Saar'
  | 'House Orlock'
  | 'House Cawdor'
  | 'House Delaque'
  | 'Palanite Enforcers'
  | 'Corpse Grinder Cult'
  | 'Ash Waste Nomads'
  | 'Ironhead Squat Prospectors'
  | 'Venators'
  | 'Outcasts';

export type NecromundaFighterRole =
  | 'Leader'
  | 'Champion'
  | 'Specialist'
  | 'Ganger'
  | 'Juve'
  | 'Prospect'
  | 'Brute'
  | 'Hanger-on';

export type NecromundaFighterStatus = 'Active' | 'In Recovery' | 'Captured' | 'Dead';

export interface NecromundaFighterStats {
  M: string;
  WS: string;
  BS: string;
  S: string;
  T: string;
  W: string;
  I: string;
  A: string;
  Ld: string;
  Cl: string;
  Wil: string;
  Int: string;
}

export interface NecromundaFighter {
  id: string;
  name: string;
  role: NecromundaFighterRole;
  status: NecromundaFighterStatus;
  cost: number;
  xp: number;
  advancements: string[];
  injuries: string[];
  weapons: string[];
  wargear: string[];
  skills: string[];
  stats: NecromundaFighterStats;
  imageUrl?: string | null;
  backstory?: string;
}

export interface NecromundaVaultItem {
  id: string;
  name: string;
  category: 'Weapon' | 'Wargear' | 'Ammo' | 'Bionic' | 'Relic';
  cost: number;
  quantity: number;
  notes?: string;
}

export interface NecromundaTerritory {
  id: string;
  name: string;
  boon: string;
  incomeDice: number;
  incomeMultiplier: number;
  controlled: boolean;
}

export interface NecromundaBattleLogEntry {
  id: string;
  date: string;
  opponent: string;
  scenario: string;
  outcome: 'Win' | 'Loss' | 'Draw';
  creditsEarned: number;
  reputationDelta: number;
  notes: string;
}

export interface NecromundaGangData {
  house: NecromundaHouse;
  credits: number;
  reputation: number;
  fighters: NecromundaFighter[];
  vault: NecromundaVaultItem[];
  territories: NecromundaTerritory[];
  battleLog: NecromundaBattleLogEntry[];
  notes: string;
}

export interface SavedNecromundaGangSummary {
  id: string;
  name: string;
  house: NecromundaHouse | string;
  rating: number;
  credits: number;
  reputation: number;
  fighters_count: number;
  gang: NecromundaGangData;
  created_at?: string | null;
}

export interface NecromundaInjuryRollResult {
  roll: number;
  name: string;
  effect: string;
  setsRecovery?: boolean;
  setsDead?: boolean;
  xpBonus?: number;
  addsScar?: boolean;
}

export interface NecromundaStudioLabels {
  eyebrow: string;
  title: string;
  gangNamePlaceholder: string;
  houseLabel: string;
  ratingLabel: string;
  wealthLabel: string;
  creditsLabel: string;
  reputationLabel: string;
  saveBtn: string;
  savingBtn: string;
  savedToast: string;
  saveErrorToast: string;
  deletedToast: string;
  gangMenuTitle: string;
  savedGangsLabel: string;
  savedGangsPlaceholder: string;
  newGangBtn: string;
  deleteGangBtn: string;
  postBattleXpAllBtn: string;
  recoverAllBtn: string;
  tabFighters: string;
  tabLiveBattle?: string;
  tabVault: string;
  tabTerritories: string;
  tabBattleLog: string;
  uploadPortraitBtn?: string;
  backstoryPlaceholder?: string;
  liveRoundLabel?: string;
  liveNextRoundBtn?: string;
  liveBottleTestBtn?: string;
  liveReadyLabel?: string;
  liveActivatedLabel?: string;
  liveWoundsLabel?: string;
  liveFleshWoundsLabel?: string;
  liveResetBtn?: string;
  liveCrewLabel?: string;
  liveSiOoaLabel?: string;
  liveBottledOut?: string;
  liveHoldingFirm?: string;
  liveCondStanding?: string;
  liveCondPinned?: string;
  liveCondSi?: string;
  liveCondOoa?: string;
  currencyUnit?: string;
  reputationShort?: string;
  vsLabel?: string;
  defaultAdvancementText?: string;
  defaultOpponent?: string;
  defaultScenario?: string;
  importRosterBtn?: string;
  importModalTitle?: string;
  importUploadedSelectLabel?: string;
  importUploadedSelectPlaceholder?: string;
  importUploadedApplyBtn?: string;
  importFileBtn?: string;
  importSuccessToast?: string;
  importErrorToast?: string;
  addFighterBtn: string;
  fighterNamePlaceholder: string;
  fighterCostLabel: string;
  xpLabel: string;
  spendXpBtn: string;
  advancementPlaceholder: string;
  injuriesHeading: string;
  rollInjuryBtn: string;
  noInjuriesLabel: string;
  weaponsLabel: string;
  skillsLabel: string;
  addGearPlaceholder: string;
  vaultHeading: string;
  vaultValueLabel: string;
  vaultItemNamePlaceholder: string;
  addVaultItemBtn: string;
  territoriesHeading: string;
  collectIncomeBtn: string;
  territoryNamePlaceholder: string;
  territoryBoonPlaceholder: string;
  addTerritoryBtn: string;
  battleLogHeading: string;
  opponentPlaceholder: string;
  scenarioPlaceholder: string;
  logBattleBtn: string;
  notesLabel: string;
  notesPlaceholder: string;
  statusLabels: Record<NecromundaFighterStatus, string>;
  outcomeLabels: Record<'Win' | 'Loss' | 'Draw', string>;
}

export interface NecromundaCompanionStudioProps {
  savedGangs: SavedNecromundaGangSummary[];
  uploadedRosters?: Array<{ id: string; name: string; system: string; points: number }>;
  onLoadUploadedRoster?: (rosterId: string) => Promise<{ roster_data: unknown } | null>;
  onSaveGang?: (payload: {
    id?: string | null;
    name: string;
    house: NecromundaHouse;
    rating: number;
    gang: NecromundaGangData;
  }) => Promise<{ id: string; name: string } | null>;
  onDeleteGang?: (gangId: string) => Promise<boolean>;
  initialGangId?: string | null;
  backHref?: string;
  backLabel?: string;
  labels: NecromundaStudioLabels;
}
