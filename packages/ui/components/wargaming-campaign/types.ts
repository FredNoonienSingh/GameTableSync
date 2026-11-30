import { CampaignArchetype } from '../types';

export type WargamingForceSystemId =
  | 'Blood Bowl'
  | 'Kill Team'
  | 'Warhammer 40k'
  | 'Age of Sigmar'
  | 'Horus Heresy (30k)'
  | 'The Old World'
  | 'Bolt Action'
  | 'Star Wars: Legion'
  | 'Marvel Crisis Protocol';

export type CampaignUnitStatus = 'Active' | 'Miss Next Game' | 'Destroyed';
export type CampaignUnitVeterancy = 'Inexperienced' | 'Regular' | 'Veteran';
export type CampaignMissionOutcome = 'Pending' | 'Win' | 'Loss';
export type CampaignBattleOutcome = 'Win' | 'Loss' | 'Draw';

export interface CampaignForceUnit {
  id: string;
  name: string;
  role: string;
  status: CampaignUnitStatus;
  veterancy: CampaignUnitVeterancy;
  cost: number;
  xp: number;
  kills: number;
  stats: Record<string, string>;
  advancements: string[];
  injuries: string[];
  weapons: string[];
  imageUrl?: string | null;
  backstory?: string;
}

export interface CampaignForceVaultItem {
  id: string;
  name: string;
  category: string;
  cost: number;
  notes?: string;
}

export interface CampaignForceTerritory {
  id: string;
  name: string;
  sectorType: string;
  boon: string;
  controlled: boolean;
}

export interface CampaignForceMissionNode {
  id: string;
  code: string;
  title: string;
  outcome: CampaignMissionOutcome;
  winNextCode: string;
  lossNextCode: string;
  bonus: string;
}

export interface CampaignForceStaff {
  rerolls: number;
  dedicatedFans: number;
  apothecary: boolean;
  assistantCoaches: number;
  cheerleaders: number;
  activeSpecOp: string;
  specOpProgress: number;
  specOpMax: number;
}

export interface CampaignForceBattleLogEntry {
  id: string;
  date: string;
  opponent: string;
  scenario: string;
  outcome: CampaignBattleOutcome;
  treasuryDelta: number;
  reputationDelta: number;
}

export interface CampaignForceData {
  faction: string;
  supplyLimit: number;
  treasury: number;
  reputation: number;
  units: CampaignForceUnit[];
  vault: CampaignForceVaultItem[];
  territories: CampaignForceTerritory[];
  missionNodes: CampaignForceMissionNode[];
  tacticCards: string[];
  staff: CampaignForceStaff;
  battleLog: CampaignForceBattleLogEntry[];
  notes: string;
}

export interface WargamingSystemMeta {
  system: WargamingForceSystemId;
  archetype: CampaignArchetype;
  statKeys: string[];
  factions: string[];
  roles: string[];
  defaultSupplyLimit: number;
  xpShort: string;
  spendXpCost: number;
  costIncrementOnAdvance: number;
}

export interface CampaignScarRollResult {
  roll: number;
  dieLabel: string;
  name: string;
  effect: string;
  addsScar?: boolean;
  setsMissNext?: boolean;
  setsDestroyed?: boolean;
}

export interface SavedWargamingForceSummary {
  id: string;
  kind?: string;
  system: string;
  name: string;
  faction: string;
  rating: number;
  treasury: number;
  reputation: number;
  units_count: number;
  force: CampaignForceData;
  created_at?: string | null;
}

export interface WargamingCampaignStudioLabels {
  eyebrow: string;
  forceNamePlaceholder: string;
  systemLabel: string;
  factionPlaceholder: string;
  archetypeLabels: Record<CampaignArchetype, string>;
  supplyUsedLabel: string;
  supplyLimitLabel: string;
  treasuryLabel: string;
  reputationLabel: string;
  saveBtn: string;
  savingBtn: string;
  savedToast: string;
  saveErrorToast: string;
  deletedToast: string;
  menuTitle: string;
  savedForcesLabel: string;
  savedForcesPlaceholder: string;
  newForceBtn: string;
  deleteForceBtn: string;
  importRosterBtn: string;
  importModalTitle: string;
  importSelectLabel: string;
  importSelectPlaceholder: string;
  importApplyBtn: string;
  importFileBtn: string;
  importSuccessToast: string;
  importErrorToast: string;
  tabRoster: string;
  tabArchetype: string;
  tabLive: string;
  tabBattles: string;
  addUnitBtn: string;
  unitNamePlaceholder: string;
  xpLabel: string;
  killsLabel: string;
  spendXpBtn: string;
  advancementPlaceholder: string;
  defaultAdvancementText: string;
  scarsHeading: string;
  rollScarBtn: string;
  noScarsLabel: string;
  weaponsLabel: string;
  addGearPlaceholder: string;
  backstoryPlaceholder: string;
  postBattleXpAllBtn: string;
  recoverAllBtn: string;
  statusLabels: Record<CampaignUnitStatus, string>;
  veterancyLabels: Record<CampaignUnitVeterancy, string>;
  outcomeLabels: Record<CampaignBattleOutcome, string>;
  missionOutcomeLabels: Record<CampaignMissionOutcome, string>;
  // Archetype A (Skirmish & Sports Leagues)
  bbStaffHeading: string;
  bbRerollsLabel: string;
  bbFansLabel: string;
  bbApothecaryLabel: string;
  bbCoachesLabel: string;
  bbCheerleadersLabel: string;
  bbSppQuickHeading: string;
  bbTdBtn: string;
  bbCasBtn: string;
  bbCompBtn: string;
  bbIntBtn: string;
  bbMvpBtn: string;
  ktSpecOpHeading: string;
  ktSpecOpPlaceholder: string;
  ktBaseHeading: string;
  // Archetype B (Army Narrative & Map)
  vaultHeading: string;
  vaultNamePlaceholder: string;
  vaultCategoryPlaceholder: string;
  addVaultBtn: string;
  territoriesHeading: string;
  territoryNamePlaceholder: string;
  territorySectorPlaceholder: string;
  territoryBoonPlaceholder: string;
  addTerritoryBtn: string;
  controlledLabel: string;
  contestedLabel: string;
  // Archetype C (Mission Tree & Tactical Cards)
  missionTreeHeading: string;
  missionCodePlaceholder: string;
  missionTitlePlaceholder: string;
  missionWinNextPlaceholder: string;
  missionLossNextPlaceholder: string;
  missionBonusPlaceholder: string;
  addMissionNodeBtn: string;
  tacticCardsHeading: string;
  tacticCardPlaceholder: string;
  addTacticCardBtn: string;
  // Live Companion
  liveRoundLabel: string;
  liveNextRoundBtn: string;
  liveResetBtn: string;
  liveCpLabel: string;
  liveVpLabel: string;
  liveHomeScoreLabel: string;
  liveAwayScoreLabel: string;
  liveReadyLabel: string;
  liveActivatedLabel: string;
  liveMarkedBtn: string;
  // Battle Log
  battleLogHeading: string;
  opponentPlaceholder: string;
  scenarioPlaceholder: string;
  logBattleBtn: string;
  vsLabel: string;
  defaultOpponent: string;
  defaultScenario: string;
  notesLabel: string;
  notesPlaceholder: string;
}

export interface WargamingCampaignStudioProps {
  savedForces: SavedWargamingForceSummary[];
  uploadedRosters?: Array<{ id: string; name: string; system: string; points: number }>;
  onLoadUploadedRoster?: (rosterId: string) => Promise<{ roster_data: unknown } | null>;
  onSaveForce?: (payload: {
    id?: string | null;
    name: string;
    system: WargamingForceSystemId;
    faction: string;
    rating: number;
    force: CampaignForceData;
  }) => Promise<{ id: string; name: string } | null>;
  onDeleteForce?: (forceId: string) => Promise<boolean>;
  initialSystem?: WargamingForceSystemId;
  initialForceId?: string | null;
  backHref?: string;
  backLabel?: string;
  labels: WargamingCampaignStudioLabels;
}
