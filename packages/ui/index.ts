// packages/ui/index.ts
/// <reference path="./image-assets.d.ts" />
import './styles.css';

// ==========================================
// 1. CORE CONFIG, THEMES & ASSETS
// ==========================================
export { theme } from './theme';
export * as Assets from './assets';
export { BlogAssets } from './assets/blog';
export { MantineProvider, mantineHtmlProps, ColorSchemeScript } from '@mantine/core';
export {
  isNativeApp,
  getNativePlatform,
  useIsNativeApp,
  getPlatformBaseUrl,
  usePlatformBaseUrl,
  getDemoPlatformBaseUrl,
  useDemoPlatformBaseUrl,
  getActivePlatformBaseUrl,
  useActivePlatformBaseUrl,
  isDemoHost,
  useIsDemoInstance,
  isPreLaunch,
  LAUNCH_DATE_UTC_MS,
  type NativePlatform,
} from './utils/platform';

// Logos & Images
export { default as gtsPureLogo } from './assets/gametablesync_pure.png';
export { default as gtsLogo2048 } from './assets/gametablesync-2048.png';
export { default as gtsLogoSvg } from './assets/gametablesync.svg';
export { default as BCMockup } from './assets/mockups/BattleCompanionMockup.svg';


// ==========================================
// 2. SHARED TYPES & INTERFACES
// ==========================================
export type { UUID, DateRange, AvatarResource } from './components/types';
export {
  Status,
  GameStatus,
  GameFormat,
  GameCategory,
  TournamentStatus,
  MatchStatus,
  CampaignStatus,
  CampaignArchetype,
  LeagueStatus,
  ClubRole,
  CommentSource,
  BugReportCategory,
  BugReportSeverity,
  BugReportSource,
  BugReportType,
} from './components/types';
export type { Badge, Player } from './components/player/interfaces';
export type { Tournament, Trophy, Round, Team, MatchingAlgo } from './components/tournament/interfaces';
export type { Club } from './components/club/interfaces';
export type { Game } from './components/game/interfaces';


// ==========================================
// 3. CORE SHARED LAYOUT & UI COMPONENTS
// ==========================================
export { Section } from './components/shared/Section';
export { SubSection } from './components/shared/SubSection';
export { SimpleHeader } from './components/shared/SimpleHeader';
export { Footer } from './components/shared/Footer';
export { ProfileSmall } from './components/player/ProfileSmall';
export { GalleryShowcase, type GalleryImageItem, type GalleryShowcaseProps } from './components/shared/GalleryShowcase';
export { TabbedShowcase, type TabbedShowcaseItem, type TabbedShowcaseProps } from './components/shared/TabbedShowcase';
export {
  ComingSoonOverlay,
  type ComingSoonOverlayProps,
} from './components/shared/ComingSoonOverlay';
export {
  NotFoundView,
  type NotFoundViewLabels,
  type NotFoundViewProps,
} from './components/shared/NotFoundView';

// ==========================================
// 4. NAVIGATION & FUNCTIONAL CONTROLS
// ==========================================
export { LandingNavbar } from './components/marketing/LandingNavbar';
export {
  AppHeader,
  type AppHeaderProps,
  type AppHeaderLabels,
  type AppHeaderClubRole,
} from './components/app/AppHeader';
export {
  DemoWatermark,
  type DemoWatermarkProps,
} from './components/app/DemoWatermark';
export {
  OnboardingTour,
  ONBOARDING_TOUR_PENDING_KEY,
  ONBOARDING_TOUR_PREVIEW_EVENT,
  markOnboardingTourPending,
  triggerOnboardingTourPreview,
  type OnboardingTourProps,
  type OnboardingTourStep,
  type OnboardingTourLabels,
} from './components/app/OnboardingTour';
export {
  DocsShell,
  type DocsShellProps,
} from './components/docs/DocsShell';
export {
  DocsSectionHeader,
  DocsHubGrid,
  DocsStepList,
  DocsCallout,
  DocsCommandTable,
  DocsFeatureGrid,
  DocsInteractiveDemoBox,
  DocsPrevNextNav,
  type DocsInteractiveDemoBoxProps,
  type DocsSectionHeaderProps,
  type DocsHubGridProps,
  type DocsStepListProps,
  type DocsCalloutProps,
  type DocsCommandTableProps,
  type DocsFeatureGridProps,
  type DocsPrevNextNavProps,
} from './components/docs/DocsComponents';
export type {
  DocsNavItem,
  DocsStepItem,
  DocsCommandItem,
  DocsFeatureCardItem,
  DocsCalloutTone,
  DocsPrevNextLink,
} from './components/docs/types';
export {
  DocsStoreBasicsSandbox,
  DocsTableAndBlockerSandbox,
  DocsStorefrontThemeSandbox,
  DocsModerationSandbox,
  type DocsStoreBasicsLabels,
  type DocsStoreBasicsSandboxProps,
  type DocsTableAndBlockerLabels,
  type DocsTableAndBlockerSandboxProps,
  type DocsStorefrontThemeLabels,
  type DocsStorefrontThemeSandboxProps,
  type DocsModerationLabels,
  type DocsModerationSandboxProps,
} from './components/docs/ClubDocsWidgets';
export {
  DocsPlayerOnboardingSandbox,
  DocsRpgDiceDemo,
  type DocsFeedKind,
  type DocsPlayerOnboardingLabels,
  type DocsPlayerOnboardingSandboxProps,
  type DocsRpgDiceDemoLabels,
  type DocsRpgDiceDemoProps,
} from './components/docs/PlayerDocsWidgets';
export {
  DashboardFeed,
  type DashboardFeedProps,
  type DashboardFeedItem,
  type DashboardFeedLabels,
  type DashboardFeedCounts,
  type FeedClubSummary,
  type FeedItemKind,
} from './components/app/DashboardFeed';
export {
  DashboardHub,
  type DashboardHubProps,
  type DashboardHubData,
  type DashboardHubLabels,
  type LeaderboardData,
  type LeaderboardEntry,
} from './components/dashboard/DashboardHub';
export {
  FeedTypeGraphic,
  type FeedTypeGraphicProps,
  type FeedGraphicKind,
} from './components/app/FeedTypeGraphic';
export {
  AnnouncementManager,
  type AnnouncementManagerProps,
  type AnnouncementManagerLabels,
  type AnnouncementItem,
} from './components/app/AnnouncementManager';
export { ThemeToggle } from './components/shared/ThemeToggle';
export { LanguageSwitcher } from './components/shared/LanguageSwitcher';
export {
  LoginModal,
  type LoginModalProps,
  type LoginModalLabels,
  type AuthModalMode,
} from './components/shared/LoginModal';
export {
  TwoFactorSetupCard,
  type TwoFactorSetupCardProps,
  type TwoFactorSetupCardLabels,
  type TwoFactorSetupPayload,
} from './components/auth/TwoFactorSetupCard';
export {
  QRCodeModal,
  type QRCodeModalProps,
  type QRCodeModalLabels,
  type QRCodeEntityKind,
  type QRCodeModalMode,
  type PosterTheme,
} from './components/shared/QRCodeModal';
export { ShareButton, type ShareButtonProps } from './components/shared/ShareButton';
export { MobileZoomGuard } from './components/shared/MobileZoomGuard';
export {
  BugReportCard,
  type BugReportCardProps,
  type BugReportCardLabels,
  type BugReportItem,
  type SubmitBugReportPayload,
  type SubmitBugReportResult,
} from './components/shared/BugReportCard';
export { CookieBanner } from './components/shared/CookieBanner';
export {
  MirroredCommentsPanel,
  type MirroredCommentsPanelProps,
  type MirroredCommentItem,
  type CommentEntityType,
} from './components/shared/MirroredCommentsPanel';

// ==========================================
// 4.1. MARKETING & LANDING PAGE COMPONENTS
// ==========================================
export * from './components/account/AccountShell';
export * from './components/account/AccountSectionOutline';
export * from './components/account/AccountSettingsPanel';
export {
  AccountOverviewView,
  type AccountEloHistoryPoint,
  type AccountSystemEloSeries,
  type AccountPendingScoreItem,
  type AccountDutyJudgeTournament,
  type AccountDutyJudgeMatch,
  type AccountDutyDmCampaign,
  type AccountEarnedBadge,
  type AccountTableReservationItem,
  type AccountOverviewData,
  type AccountOverviewLabels,
  type AccountOverviewViewProps,
} from './components/account/overview/AccountOverviewView';
export * from './components/club/ClubShell';
export * from './components/club/ClubOfferingFields';
export * from './components/club/CampaignManager';
export {
  inferGameCategory,
  GAME_CATEGORIES,
  type GameCategorySlug,
} from './utils/gameCategory';
export * from './components/club/LeagueManager';
export * from './components/leagues/LeagueStandingsCard';
export * from './components/club/ShiftPlannerControls';
export * from './components/admin/AdminStatsView';
export * from './components/admin/AdminTrialLicenseManager';
export * from './components/admin/AdminBlogScheduleManager';
export * from './components/shared/SidebarShell';

// ==========================================
// 5. MARKETING & LANDING PAGE COMPONENTS
// ==========================================
export { BrandHeader } from './components/marketing/BrandHeader';
export { LaunchCountdown, type CountdownLabels } from './components/marketing/LaunchCountdown';
export { LaunchFireworks, type LaunchFireworksProps } from './components/animations/LaunchFireworks';
export { PriceDetail, type PriceDetailProps } from './components/marketing/PriceDetail';
export {
  ContactForm,
  type ContactFormLabels,
  type ContactFormLanguage,
  type ContactFormProps,
} from './components/marketing/ContactForm';
export {
  FeatureShowcaseCard,
  type FeatureShowcaseCardProps,
  type ShowcaseImageSource,
} from './components/marketing/FeatureShowcaseCard';
export {
  HeroDualCtas,
  AudienceSplitSection,
  type AudienceSplitSectionLabels,
  type AudienceSplitSectionProps,
} from './components/marketing/AudienceSplitSection';
export {
  OrganizersShowcaseView,
  type OrganizersSectionCopy,
  type OrganizersShowcaseLabels,
  type OrganizersShowcaseViewProps,
} from './components/marketing/OrganizersShowcaseView';
export {
  PlayerHighlightsGrid,
  PlayerFreePromiseBanner,
  type PlayerHighlightCardCopy,
  type PlayerCompanionCardCopy,
  type PlayerHighlightsGridLabels,
  type PlayerHighlightsGridProps,
  type PlayerFreePromiseBannerLabels,
  type PlayerFreePromiseBannerProps,
} from './components/marketing/PlayerHighlightsGrid';
export {
  MobileAppsTeaserBanner,
  type MobileAppsTeaserLabels,
  type MobileAppsTeaserBannerProps,
} from './components/marketing/MobileAppsTeaserBanner';


// ==========================================
// 6. GAME FINDER, LFG & BATTLE COMPANION
// ==========================================
export { GameCard, type UIGame } from './components/gamefinder/GameCard';
export {
  GameFilterBar,
  type GameFilterValues,
  type GameSortOption,
  type GameFilterBarProps,
  type GameFilterSystemConfig,
  type GameFilterRestrictionDef,
  type GameFilterRestrictionOption,
} from './components/game/GameFilterBar';
export {
  Game40kSetupPanel,
  Game40kSetupModal,
  DEFAULT_40K_SETTINGS,
  type Game40kSettings,
  type Game40kSetupPanelProps,
} from './components/game/Game40kSetupModal';
export {
  BattleCompanion40k,
  type BattlePhase40k,
  type SecondaryMissionCard,
  type BattleCompanionArmyInput,
  type BattleCompanion40kProps,
} from './components/game/BattleCompanion40k';
export * from './components/game/battle-hud';
export {
  GameMtgSetupPanel,
  GameMtgSetupModal,
  DEFAULT_MTG_SETTINGS,
  type MtgFormatType,
  type GameMtgSettings,
  type GameMtgSetupPanelProps,
} from './components/game/GameMtgSetupModal';
export {
  BattleCompanionMtg,
  type MtgManaColor,
  type MtgPhaseId,
  type MtgDeckCardEntry,
  type MtgPlayerInput,
  type BattleCompanionMtgProps,
} from './components/game/BattleCompanionMtg';
export * from './components/game/mtg-hud';
export {
  BattleCompanionAos,
  BattleCompanionClassicWargame,
  BattleCompanionSkirmish,
  DEFAULT_AOS_PLAYER_ARMY,
  DEFAULT_AOS_OPPONENT_ARMY,
  DEFAULT_30K_PLAYER_ARMY,
  DEFAULT_30K_OPPONENT_ARMY,
  type BattleCompanionAosLabels,
  type BattleCompanionAosProps,
  type BattleCompanionClassicWargameLabels,
  type BattleCompanionClassicWargameProps,
  type BattleCompanionSkirmishLabels,
  type BattleCompanionSkirmishProps,
  type SkirmishOperativeItem,
} from './components/companions/WargamingCompanions';
export {
  BattleCompanionYugioh,
  BattleCompanionPokemon,
  BattleCompanionLeaderTcg,
  type BattleCompanionYugiohLabels,
  type BattleCompanionYugiohProps,
  type BattleCompanionPokemonLabels,
  type BattleCompanionPokemonProps,
  type BattleCompanionLeaderTcgLabels,
  type BattleCompanionLeaderTcgProps,
} from './components/companions/TcgCompanions';
export {
  CharacterSheetDnd5e,
  CharacterSheetPf2e,
  CharacterSheetCoc,
  CharacterSheetDsa,
  CharacterSheetCyberpunk,
  type CharacterSheetDnd5eLabels,
  type CharacterSheetDnd5eProps,
  type CharacterSheetPf2eLabels,
  type CharacterSheetPf2eProps,
  type CharacterSheetCocLabels,
  type CharacterSheetCocProps,
  type CharacterSheetDsaLabels,
  type CharacterSheetDsaProps,
  type CharacterSheetCyberpunkLabels,
  type CharacterSheetCyberpunkProps,
} from './components/companions/RpgCharacterSheets';
export {
  TcgCardDatabasePanel,
  type TcgDataSourceItem,
  type TcgCardItem,
  type TcgCardDatabaseLabels,
  type TcgCardDatabasePanelProps,
} from './components/companions/TcgCardDatabasePanel';
export { TcgDeckbuilderStudio } from './components/deckbuilder/TcgDeckbuilderStudio';
export { DeckCardDetailPane, type DeckCardDetailPaneProps } from './components/deckbuilder/DeckCardDetailPane';
export { DeckVisualBoardPane, type DeckVisualBoardPaneProps } from './components/deckbuilder/DeckVisualBoardPane';
export { DeckCardBrowserPane, type DeckCardBrowserPaneProps } from './components/deckbuilder/DeckCardBrowserPane';
export {
  DeckImportModal,
  type DeckImportResult,
  type DeckImportModalProps,
} from './components/deckbuilder/DeckImportModal';
export {
  buildNativeDeckExport,
  triggerFileDownload,
  type NativeDeckExport,
} from './components/deckbuilder/deckExport';
export { RpgAccountHubView } from './components/rpg/RpgAccountHubView';
export { RpgCharacterStudio } from './components/rpg/RpgCharacterStudio';
export { RpgDiceTrayPane, type RpgDiceTrayPaneProps } from './components/rpg/RpgDiceTrayPane';
export {
  RpgImportModal,
  type RpgImportResult,
  type RpgImportModalProps,
} from './components/rpg/RpgImportModal';
export {
  RpgCompendiumDrawer,
  type RpgCompendiumDrawerProps,
} from './components/rpg/RpgCompendiumDrawer';
export {
  RpgGmScreenPanel,
  type RpgGmScreenLabels,
  type RpgGmScreenPanelProps,
  type GmEncounterCombatant,
} from './components/rpg/RpgGmScreenPanel';
export {
  buildRpgGtsJson,
  buildRpgFoundryJson,
  buildRpgMarkdownSheet,
} from './components/rpg/rpgExport';
export {
  SUPPORTED_RPG_SYSTEMS,
  createDefaultSheet,
  rollFreeDice,
  rollDamageFormula,
  rollSystemSkillOrAttr,
} from './components/rpg/diceEngine';
export type {
  RpgSystemId,
  RpgAttribute,
  RpgVitalResource,
  RpgSkillEntry,
  RpgAttackEntry,
  RpgAbilityEntry,
  RpgCharacterSheetData,
  SavedRpgCharacterSummary,
  RpgRollOutcome,
  RpgCompendiumEntry,
  RpgDiceRollResult,
  RpgAccountHubLabels,
  RpgAccountHubViewProps,
  RpgStudioLabels,
  RpgCharacterStudioProps,
} from './components/rpg/types';
export {
  TcgAccountHubView,
  type TcgAccountHubLabels,
  type TcgAccountHubViewProps,
} from './components/deckbuilder/TcgAccountHubView';
export {
  SUPPORTED_TCG_SYSTEMS,
  TCG_FORMAT_SPECS,
  getFormatSpec,
  getCardBanStatus,
  getCardLimitInfo,
  validateDeck,
} from './components/deckbuilder/rulesEngine';
export type {
  TcgSystemId,
  TcgDeckZone,
  TcgBanStatus,
  TcgDeckCardEntry,
  SavedTcgDeckSummary,
  TcgZoneRule,
  TcgFormatSpec,
  TcgViolationCode,
  TcgRuleViolation,
  TcgCardLimitInfo,
  TcgDeckValidationResult,
  TcgSearchFilters,
  TcgDeckbuilderLabels,
  TcgDeckbuilderStudioProps,
} from './components/deckbuilder/types';
export {
  CompanionPreviewStudio,
  type CompanionPreviewViewport,
  type CompanionPreviewStudioLabels,
  type CompanionPreviewStudioProps,
} from './components/companions/CompanionPreviewStudio';

// ==========================================
// 7. TOURNAMENTS & LEADERBOARDS
// ==========================================
export { TournamentCard, type UITournament, type TournamentCardProps } from './components/tournament/TournamentCard';
export {
  TournamentDetailView,
  type TournamentDetailViewProps,
  type TournamentDetailLabels,
} from './components/tournament/TournamentDetailView';
export {
  CampaignCard,
  type CampaignCardProps,
  type CampaignCardLabels,
  type UICampaign,
  type UICampaignParticipant,
  type UICampaignForceSummary,
  type UICampaignSession,
} from './components/tournament/CampaignCard';
export {
  WargamingCampaignRosterPanel,
  type WargamingCampaignRosterOption,
  type WargamingCampaignRosterLabels,
  type WargamingCampaignRosterPanelProps,
} from './components/tournament/WargamingCampaignRosterPanel';
export {
  CampaignArchetypePanel,
  inferClientCampaignArchetype,
  type CampaignArchetypeLabels,
  type CampaignArchetypePanelProps,
} from './components/tournament/CampaignArchetypePanel';
export { WargamingCampaignStudio } from './components/wargaming-campaign/WargamingCampaignStudio';
export {
  WARGAMING_FORCE_SYSTEMS,
  WARGAMING_SYSTEM_METAS,
  getWargamingSystemMeta,
  computeForceRating,
  computeUnitRankTitle,
  rollCampaignCasualtyOrScar,
  createStarterCampaignUnit,
  createDefaultCampaignForce,
  parseRosterToCampaignForce,
} from './components/wargaming-campaign/campaignForceEngine';
export type {
  WargamingForceSystemId,
  CampaignUnitStatus,
  CampaignUnitVeterancy,
  CampaignMissionOutcome,
  CampaignBattleOutcome,
  CampaignForceUnit,
  CampaignForceVaultItem,
  CampaignForceTerritory,
  CampaignForceMissionNode,
  CampaignForceStaff,
  CampaignForceBattleLogEntry,
  CampaignForceData,
  WargamingSystemMeta,
  CampaignScarRollResult,
  SavedWargamingForceSummary,
  WargamingCampaignStudioLabels,
  WargamingCampaignStudioProps,
} from './components/wargaming-campaign/types';
export {
  RpgCampaignProgressionPane,
  type RpgCampaignProgressionPaneProps,
} from './components/rpg/RpgCampaignProgressionPane';
export {
  CampaignDetailView,
  type CampaignDetailViewProps,
  type CampaignDetailLabels,
  type CampaignEditorUpdatePayload,
  type CampaignEditorSessionPayload,
} from './components/tournament/CampaignDetailView';
export {
  TournamentMatchupGraphic,
  type UITournamentParticipant,
  type UITournamentMatch,
  type TournamentMatchupGraphicProps,
} from './components/tournament/TournamentMatchupGraphic';
export {
  TournamentStandingsTable,
  type UITournamentStanding,
  type TournamentStandingsTableProps,
} from './components/tournament/TournamentStandingsTable';
export {
  LeaderboardTable,
  PodiumIcons,
  type UIPodiumCounts,
  type UILeaderboardPlayer,
  type UILeaderboardSystemBoard,
  type LeaderboardTableProps,
} from './components/tournament/LeaderboardTable';
export {
  StaffPortalView,
  type StaffEmployment,
  type StaffShift,
  type StaffColleagueShift,
  type StaffTimeOffRequest,
  type StaffTimeOffPayload,
  type StaffPortalSection,
  type StaffPortalLabels,
  type StaffPortalViewProps,
} from './components/staff/StaffPortalView';


// ==========================================
// 8. ARMY VIEWER & PARSERS
// ==========================================
export * from './components/army-viewer/ArmyListView';
export { ArmyListView } from './components/army-viewer/ArmyListView';
export {
  WargamingAccountHubView,
  type SavedWargamingRosterSummary,
  type WargamingAccountHubLabels,
  type WargamingAccountHubViewProps,
} from './components/army-viewer/WargamingAccountHubView';
export { NecromundaCompanionStudio } from './components/necromunda/NecromundaCompanionStudio';
export {
  NecromundaLiveBattlePane,
  type NecromundaLiveBattlePaneProps,
} from './components/necromunda/NecromundaLiveBattlePane';
export {
  NecromundaCampaignRosterPanel,
  type NecromundaCampaignRosterLabels,
  type NecromundaCampaignRosterPanelProps,
} from './components/necromunda/NecromundaCampaignRosterPanel';
export {
  CampaignJournalPanel,
  type UICampaignJournalEntry,
  type CampaignJournalLabels,
  type CampaignJournalPanelProps,
} from './components/tournament/CampaignJournalPanel';
export {
  NECROMUNDA_HOUSES,
  NECROMUNDA_STAT_KEYS,
  compressImageToDataUrl,
  parseRosterToNecromundaGang,
  computeGangRating,
  computeVaultValue,
  computeGangWealth,
  rollD66LastingInjury,
  createStarterFighter,
  createDefaultNecromundaGang,
} from './components/necromunda/necromundaEngine';
export type {
  NecromundaHouse,
  NecromundaFighterRole,
  NecromundaFighterStatus,
  NecromundaFighterStats,
  NecromundaFighter,
  NecromundaVaultItem,
  NecromundaTerritory,
  NecromundaBattleLogEntry,
  NecromundaGangData,
  SavedNecromundaGangSummary,
  NecromundaInjuryRollResult,
  NecromundaStudioLabels,
  NecromundaCompanionStudioProps,
} from './components/necromunda/types';
export { ArmyHeaderCard, ArmyRosterTable } from './components/army-viewer/ArmyRosterOverview';
export { ArmyUnitDatasheet, ArmyRulesGlossary } from './components/army-viewer/ArmyUnitDatasheet';
export {
  parseArmyListData,
  extractMetadataFromRoster,
  type ArmyMetadata,
  type ParsedUnit,
  type ParsedArmyRoster,
} from './components/army-viewer/armyParser';


// ==========================================
// 9. ANIMATIONS & GRAPHICS
// ==========================================
export { AnimatedBackground } from './components/animations/AnimatedBackground';
export { AnimatedContainerBackground } from './components/animations/AnimatedContainerBackground';
export { CommandHubGraphic } from './components/animations/CommandHubGraphic';
export { CommandForgeGraphic } from './components/animations/CommandForgeGraphic';
export { FallingD6Graphic } from './components/animations/FallingD6Graphic';
export { RotatingD20Graphic } from './components/animations/RotatingD20Graphic';
export { FanningCardsGraphic } from './components/animations/FanningCardsGraphic';
export { CardDrawGraphic } from './components/animations/CardDrawGraphic';
export { HexTilePathGraphic } from './components/animations/HexTilePathGraphic';
export { CardCycloneGraphic } from './components/animations/CardCycloneGraphic';
export { PortalDiceSummonGraphic } from './components/animations/PortalDiceSummonGraphic';
export { HobbyEssentialsGraphic } from './components/animations/HobbyEssentialsGraphic';

// Pricing Tier Fortification Graphics
export { OutpostGraphic } from './components/animations/pricedetail/OutpostGraphic';
export { StrongholdGraphic } from './components/animations/pricedetail/StrongholdGraphic';
export { CitadelGraphic } from './components/animations/pricedetail/CitadelGraphic';
export { FortressOfTerraGraphic } from './components/animations/pricedetail/FortressOfTerraGraphic';

// Functional Animations 
export { 
  TacticalTableGraphic, 
  TacticalTableGrid, 
  type TacticalTableProps,
  type TacticalTableLabels,
  type TableCategory,
  type TableStatus
} from './components/animations/TacticalTableGraphic';
export {
  isVenueOpenAt,
  resolveClubTableStatus,
  type OpeningHoursDayConfig,
  type OpeningHoursMap,
  type TableBlockerEntry,
  type TableBookingEntry,
  type ResolveClubTableStatusInput,
  type ResolvedTableStatus,
} from './utils/tableStatus';

export {
  TournamentBracketGraphic,
  type TournamentBracketProps,
  type BracketRound,
  type BracketMatch,
  type BracketParticipant
} from './components/animations/TournamentBracketGraphic';

export {
  SwissTournamentGraphic,
  type SwissTournamentProps,
  type SwissRound,
  type SwissMatch,
  type SwissParticipant
} from './components/animations/SwissTournamentGraphic';

// Marketing Blog Components
export {
  BlogIndexView,
  type BlogIndexViewProps,
} from './components/blog/BlogIndexView';
export {
  BlogArticleView,
  type BlogArticleViewProps,
} from './components/blog/BlogArticleView';
export { RichBlogText } from './components/blog/RichBlogText';
export {
  FaqAccordionSection,
  type FaqAccordionSectionProps,
  type FaqItem,
} from './components/marketing/FaqAccordionSection';
export type {
  BlogPostItem,
  BlogArticleSection,
  BlogContentBlock,
  BlogIndexLabels,
  BlogArticleLabels,
} from './components/blog/types';