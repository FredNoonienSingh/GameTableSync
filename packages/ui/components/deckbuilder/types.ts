import type { TcgCardItem, TcgDataSourceItem } from '../companions/TcgCardDatabasePanel';

export type TcgSystemId =
  | 'Magic: The Gathering'
  | 'Yu-Gi-Oh!'
  | 'Pokémon TCG'
  | 'One Piece Card Game'
  | 'Lorcana'
  | 'Flesh and Blood'
  | 'Star Wars: Unlimited';

export type TcgDeckZone =
  | 'main'
  | 'extra'
  | 'side'
  | 'commander'
  | 'leader'
  | 'base'
  | 'hero';

export type TcgBanStatus =
  | 'legal'
  | 'banned'
  | 'limited'
  | 'semi_limited'
  | 'not_legal';

export interface TcgDeckCardEntry {
  card: TcgCardItem;
  zone: TcgDeckZone;
  quantity: number;
}

export interface SavedTcgDeckSummary {
  id: string;
  name: string;
  system: string;
  format: string;
  is_legal: boolean;
  cards_count: number;
  entries: TcgDeckCardEntry[];
  created_at?: string | null;
}

export interface TcgZoneRule {
  zone: TcgDeckZone;
  min: number;
  max: number | null;
}

export interface TcgFormatSpec {
  id: string;
  system: TcgSystemId;
  labelKey: string;
  banlistKey: string;
  defaultMaxCopies: number;
  zones: TcgZoneRule[];
  enforceColorIdentityFrom?: 'commander' | 'leader';
  maxDeckColors?: number;
  maxAceSpec?: number;
}

export type TcgViolationCode =
  | 'card_banned'
  | 'card_not_legal'
  | 'copy_limit_exceeded'
  | 'limited_exceeded'
  | 'semi_limited_exceeded'
  | 'zone_min_not_met'
  | 'zone_max_exceeded'
  | 'color_identity_mismatch'
  | 'too_many_ink_colors'
  | 'ace_spec_limit'
  | 'wrong_zone_for_card';

export interface TcgRuleViolation {
  code: TcgViolationCode;
  severity: 'error' | 'warning';
  cardName?: string;
  zone?: TcgDeckZone;
  current?: number;
  limit?: number;
  detail?: string;
}

export interface TcgCardLimitInfo {
  max: number;
  banStatus: TcgBanStatus;
  defaultZone: TcgDeckZone;
}

export interface TcgDeckValidationResult {
  isValid: boolean;
  errors: TcgRuleViolation[];
  warnings: TcgRuleViolation[];
  zoneCounts: Record<TcgDeckZone, number>;
  totalCards: number;
  activeColors: string[];
  inkableCount: number;
  uninkableCount: number;
}

export interface TcgSearchFilters {
  cardType?: string;
  attribute?: string;
  race?: string;
  level?: string;
  atkMin?: string;
  atkMax?: string;
  defMin?: string;
  defMax?: string;
  color?: string;
  costMin?: string;
  costMax?: string;
  hpMin?: string;
  hpMax?: string;
  inkable?: string;
  loreMin?: string;
  pitch?: string;
  arena?: string;
  stage?: string;
  rarity?: string;
  archetype?: string;
  banlistStatus?: string;
  format?: string;
  sort?: string;
}

export interface TcgDeckbuilderLabels {
  eyebrow: string;
  title: string;
  subtitle: string;
  systemLabel: string;
  formatLabel: string;
  deckNameLabel: string;
  deckNamePlaceholder: string;
  savedDecksLabel: string;
  savedDecksPlaceholder: string;
  newDeckBtn: string;
  saveDeckBtn: string;
  savingDeckBtn: string;
  deleteDeckBtn: string;
  clearDeckBtn: string;
  exportTextBtn: string;
  copiedToast: string;
  savedToast: string;
  deletedToast: string;
  saveErrorToast: string;
  searchPlaceholder: string;
  searchBtn: string;
  filterTypeLabel: string;
  filterColorLabel: string;
  filterLegalityLabel: string;
  filterAllOption: string;
  filterLegalOnlyOption: string;
  filterRestrictedOption: string;
  filterBannedOption: string;
  filterButtonLabel?: string;
  filterClearBtn?: string;
  filterApplyBtn?: string;
  filterAttributeLabel?: string;
  filterRaceLabel?: string;
  filterLevelLabel?: string;
  filterAtkRangeLabel?: string;
  filterDefRangeLabel?: string;
  filterArchetypeLabel?: string;
  filterArchetypePlaceholder?: string;
  filterSortLabel?: string;
  sortNameOption?: string;
  sortAtkOption?: string;
  sortDefOption?: string;
  sortLevelOption?: string;
  sortNewOption?: string;
  relatedCardsBtn?: string;
  noRelatedArchetype?: string;
  selectCardPrompt?: string;
  cardListTabLabel?: string;
  deckMenuTitle?: string;
  copiesInDeckLabel?: string;
  importBtn?: string;
  importModalTitle?: string;
  importFileBtn?: string;
  importSubmitBtn?: string;
  importCloseBtn?: string;
  importUnmatchedTitle?: string;
  importEmptyMsg?: string;
  importErrorMsg?: string;
  importedToast?: string;
  exportMenuLabel?: string;
  exportCopyNativeBtn?: string;
  exportDownloadNativeBtn?: string;
  exportCopyYdkeBtn?: string;
  viewGridLabel: string;
  viewListLabel: string;
  collapseSidebarLabel: string;
  expandSidebarLabel: string;
  emptySearchResult: string;
  emptyDeckHint: string;
  legalBadge: string;
  illegalBadge: string;
  rulesSummaryHeading: string;
  allRulesPassed: string;
  inkableStatsLabel: string;
  activeColorsLabel: string;
  addToMainBtn: string;
  addToExtraBtn: string;
  addToSideBtn: string;
  setAsCommanderBtn: string;
  setAsLeaderBtn: string;
  setAsBaseBtn: string;
  setAsHeroBtn: string;
  banStatus: Record<TcgBanStatus, string>;
  zones: Record<TcgDeckZone, string>;
  formats: Record<string, string>;
  violations: Record<TcgViolationCode, string>;
}

export interface TcgDeckbuilderStudioProps {
  sources?: TcgDataSourceItem[];
  savedDecks: SavedTcgDeckSummary[];
  onSearchCards: (
    system: string,
    query: string,
    filters?: TcgSearchFilters
  ) => Promise<{ cards: TcgCardItem[]; source_mode: 'live' | 'curated' }>;
  onSaveDeck?: (payload: {
    id?: string | null;
    name: string;
    system: TcgSystemId;
    format: string;
    is_legal: boolean;
    entries: TcgDeckCardEntry[];
  }) => Promise<{ id: string; name: string } | null>;
  onDeleteDeck?: (deckId: string) => Promise<boolean>;
  onImportDeck?: (
    system: TcgSystemId,
    rawText: string
  ) => Promise<{
    entries: TcgDeckCardEntry[];
    unmatched: string[];
    detected_format?: string;
  }>;
  initialSystem?: TcgSystemId;
  initialDeckId?: string | null;
  lockSystem?: boolean;
  backHref?: string;
  backLabel?: string;
  docsHref?: string;
  docsLabel?: string;
  labels: TcgDeckbuilderLabels;
}
