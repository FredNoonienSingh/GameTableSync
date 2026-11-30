'use client';

import { useState, useEffect, type CSSProperties } from 'react';
import {
  Container,
  Stack,
  Title,
  Text,
  Paper,
  Grid,
  Group,
  Badge,
  Button,
  Divider,
  Slider,
  SegmentedControl,
  Code,
  Box,
  TextInput,
  Switch,
  Checkbox,
} from '@mantine/core';
import { useMotionValue } from 'framer-motion';
import {
  IconSwords,
  IconPalette,
  IconPlayerPlay,
  IconPlayerPause,
  IconCards,
  IconDice2,
  IconRadar2,
  IconTrophy,
  IconSettings,
} from '@tabler/icons-react';
import { useLocale } from 'next-intl';

import './dev.css';
import archmagosFredJson from '../demo-40k/data/ArchmargosFred (1).json';

// Single top-level import from the UI package
import {
  BCMockup,
  AnimatedBackground,
  AnimatedContainerBackground,
  ThemeToggle,
  LanguageSwitcher,
  Section,
  SubSection,
  SimpleHeader,
  Footer,
  LandingNavbar,
  AppHeader,
  BrandHeader,
  PriceDetail,
  ContactForm,
  FeatureShowcaseCard,
  TabbedShowcase,
  ComingSoonOverlay,
  ProfileSmall,
  SidebarShell,
  AccountShell,
  AccountSectionOutline,
  AccountSettingsPanel,
  ClubShell,
  GameCard,
  GameFilterBar,
  Game40kSetupPanel,
  Game40kSetupModal,
  GameMtgSetupPanel,
  GameMtgSetupModal,
  DEFAULT_40K_SETTINGS,
  DEFAULT_MTG_SETTINGS,
  LaunchCountdown,
  HeroDualCtas,
  AudienceSplitSection,
  OrganizersShowcaseView,
  PlayerHighlightsGrid,
  PlayerFreePromiseBanner,
  MobileAppsTeaserBanner,
  CookieBanner,
  LoginModal,
  DashboardFeed,
  DashboardHub,
  StaffPortalView,
  AccountOverviewView,
  BattleCompanionAos,
  BattleCompanionClassicWargame,
  BattleCompanionSkirmish,
  BattleCompanionYugioh,
  BattleCompanionPokemon,
  BattleCompanionLeaderTcg,
  CharacterSheetDnd5e,
  CharacterSheetPf2e,
  CharacterSheetCoc,
  CharacterSheetDsa,
  CampaignArchetype,
  CampaignArchetypePanel,
  WargamingCampaignRosterPanel,
  CharacterSheetCyberpunk,
  TcgCardDatabasePanel,
  TcgDeckbuilderStudio,
  TcgAccountHubView,
  RpgAccountHubView,
  RpgCharacterStudio,
  RpgGmScreenPanel,
  WargamingAccountHubView,
  NecromundaCompanionStudio,
  NecromundaCampaignRosterPanel,
  CampaignJournalPanel,
  NotFoundView,
  CompanionPreviewStudio,
  FeedTypeGraphic,
  AnnouncementManager,
  GalleryShowcase,
  TournamentCard,
  TournamentDetailView,
  CampaignCard,
  CampaignDetailView,
  CampaignManager,
  ShiftPlannerControls,
  AdminStatsView,
  AdminTrialLicenseManager,
  TournamentMatchupGraphic,
  TournamentStandingsTable,
  LeaderboardTable,
  CommandForgeGraphic,
  CommandHubGraphic,
  FallingD6Graphic,
  RotatingD20Graphic,
  PortalDiceSummonGraphic,
  FanningCardsGraphic,
  CardCycloneGraphic,
  CardDrawGraphic,
  HexTilePathGraphic,
  HobbyEssentialsGraphic,
  OutpostGraphic,
  StrongholdGraphic,
  CitadelGraphic,
  FortressOfTerraGraphic,
  ArmyListView,
  ArmyHeaderCard,
  ArmyRosterTable,
  ArmyUnitDatasheet,
  ArmyRulesGlossary,
  BattleCompanion40k,
  BattleCompanionMtg,
  TacticalTableGrid,
  TournamentBracketGraphic,
  SwissTournamentGraphic,
  type SwissRound,
  type TacticalTableProps,
  type UIGame,
  type GameFilterValues,
  type Game40kSettings,
  type GameMtgSettings,
  type MtgPlayerInput,
  type UITournament,
  type UITournamentStanding,
  type UILeaderboardSystemBoard,
  type ArmyMetadata,
  type ParsedUnit,
  type BracketRound,
  type ClubShellClubSummary,
} from '@gts/ui';

/* ============================================================================
 * MOCK DATA
 * ========================================================================== */

export const MOCK_ARMY_METADATA: ArmyMetadata = {
  name: 'Omnissiahs Vengeance',
  system: 'WARHAMMER 40,000',
  faction: 'Adeptus Mechanicus',
  detachment: 'Skitarii Hunter Cohort',
  points: 1995,
  points_limit: 2000,
};

export const MOCK_ARMY_UNITS: ParsedUnit[] = [
  {
    id: 'unit-1',
    name: 'Skitarii Marshal',
    totalModels: 1,
    role: 'Character',
    points: 55,
    isWarlord: true,
    forceName: 'Adeptus Mechanicus',
    badges: [{ name: 'Clandestine Infiltrator', color: 'brandBlue.6', pts: 20 }],
    modelsText: '1x Skitarii Marshal',
    wargearText: 'Control stave, Mechanicus pistol',
    leadsNames: ['Skitarii Vanguard'],
    ledByNames: [],
    statProfiles: [
      {
        id: 'p1',
        name: 'Skitarii Marshal',
        typeName: 'Model',
        characteristics: [
          { name: 'M', $text: '6"' },
          { name: 'T', $text: '3' },
          { name: 'SV', $text: '4+' },
          { name: 'W', $text: '3' },
          { name: 'LD', $text: '7+' },
          { name: 'OC', $text: '1' },
        ],
      },
    ],
    rangedWeapons: [
      {
        id: 'rw1',
        name: 'Mechanicus pistol',
        typeName: 'Ranged Weapon',
        _count: 1,
        characteristics: [
          { name: 'Range', $text: '12"' },
          { name: 'A', $text: '3' },
          { name: 'BS', $text: '3+' },
          { name: 'S', $text: '4' },
          { name: 'AP', $text: '-1' },
          { name: 'D', $text: '1' },
        ],
      },
    ],
    meleeWeapons: [
      {
        id: 'mw1',
        name: 'Control stave',
        typeName: 'Melee Weapon',
        _count: 1,
        characteristics: [
          { name: 'Range', $text: 'Melee' },
          { name: 'A', $text: '4' },
          { name: 'WS', $text: '3+' },
          { name: 'S', $text: '6' },
          { name: 'AP', $text: '-1' },
          { name: 'D', $text: '2' },
        ],
      },
    ],
    abilities: [
      {
        name: 'Control Edict',
        typeName: 'Abilities',
        characteristics: [
          {
            name: 'Description',
            $text: 'While this model is leading a unit, you can **re-roll hit rolls of 1** for attacks made by models in that unit.',
          },
        ],
      },
    ],
    rules: [{ name: 'Doctrina Imperatives', description: '' }],
    keywords: ['Infantry', 'Character', 'Skitarii', 'Skitarii Marshal'],
  },
];

export const MOCK_ARMY_RULES = [
  {
    name: 'Doctrina Imperatives',
    description:
      'At the start of the battle round, you can select one of the following Doctrina Imperatives to be active for your army until the end of the battle round:\n- **Protector Imperative**: Ranged weapons have the [HEAVY] ability.\n- **Conqueror Imperative**: Ranged weapons have the [ASSAULT] ability.',
  },
];

export const MOCK_OPPONENT_METADATA: ArmyMetadata = {
  name: 'Siege of Hydra Cordatus',
  system: 'WARHAMMER 40,000',
  faction: 'Chaos Space Marines (Iron Warriors)',
  detachment: 'Fellhammer Siege-Host',
  points: 2000,
  points_limit: 2000,
};

export const MOCK_OPPONENT_UNITS: ParsedUnit[] = [
  {
    id: 'opp-unit-1',
    name: 'Lord Discordant on Helstalker',
    totalModels: 1,
    role: 'Character',
    points: 190,
    isWarlord: true,
    forceName: 'Iron Warriors',
    badges: [{ name: 'Iron Artifice', color: 'orange', pts: 10 }],
    modelsText: '1x Lord Discordant on Helstalker',
    wargearText: 'Baleflamer, Magma cutter, Impaler chainglaive, Bladed limbs & tail',
    leadsNames: [],
    ledByNames: [],
    statProfiles: [
      {
        id: 'op1',
        name: 'Lord Discordant',
        typeName: 'Model',
        characteristics: [
          { name: 'M', $text: '14"' },
          { name: 'T', $text: '9' },
          { name: 'SV', $text: '2+' },
          { name: 'W', $text: '10' },
          { name: 'LD', $text: '6+' },
          { name: 'OC', $text: '4' },
        ],
      },
    ],
    rangedWeapons: [
      {
        id: 'orw1',
        name: 'Baleflamer',
        typeName: 'Ranged Weapon',
        _count: 1,
        characteristics: [
          { name: 'Range', $text: '12"' },
          { name: 'A', $text: 'D6+3' },
          { name: 'BS', $text: 'N/A' },
          { name: 'S', $text: '6' },
          { name: 'AP', $text: '-1' },
          { name: 'D', $text: '2' },
        ],
      },
    ],
    meleeWeapons: [
      {
        id: 'omw1',
        name: 'Impaler chainglaive',
        typeName: 'Melee Weapon',
        _count: 1,
        characteristics: [
          { name: 'Range', $text: 'Melee' },
          { name: 'A', $text: '5' },
          { name: 'WS', $text: '2+' },
          { name: 'S', $text: '8' },
          { name: 'AP', $text: '-2' },
          { name: 'D', $text: '3' },
        ],
      },
    ],
    abilities: [
      {
        name: 'Corrupt Machine Spirits',
        typeName: 'Abilities',
        characteristics: [
          {
            name: 'Description',
            $text: 'At the start of your Shooting phase, select one visible enemy **Vehicle** within 12" and roll one D6: on a 2-3, it suffers D3 mortal wounds; on a 4-5, it cannot shoot next turn; on a 6, both apply.',
          },
        ],
      },
    ],
    rules: [{ name: 'Dark Pacts', description: '' }],
    keywords: ['Mounted', 'Character', 'Daemon', 'Vehicle', 'Lord Discordant'],
  },
];

const TENANT_PRESETS: Record<string, { label: string; primary: string; accent: string }> = {
  default: { label: 'GTS Default (Electric Blue)', primary: '#1864ff', accent: '#29d4ff' },
  terra: { label: 'Imperial Gold (Terra)', primary: '#d97706', accent: '#fde047' },
  citadel: { label: 'Warp Violet (Citadel)', primary: '#7c3aed', accent: '#c084fc' },
  khorne: { label: 'Crimson Crusade', primary: '#e0282b', accent: '#ff8787' },
  necron: { label: 'Tomb World Gauss', primary: '#10b981', accent: '#6ee7b7' },
};

const MOCK_SWISS_DATA: SwissRound[] = [
  {
    id: 's-r1',
    title: 'ROUND 1',
    status: 'completed',
    matches: [
      {
        id: '1',
        tableNumber: '12',
        status: 'finished',
        top: { id: 'p1', name: 'TechPriest_Frederic', record: '0-0', score: '20', isWinner: true },
        bottom: { id: 'p2', name: 'HiveTyrant_Max', record: '0-0', score: '0', isWinner: false },
      },
      {
        id: '2',
        tableNumber: '14',
        status: 'finished',
        top: { id: 'p3', name: 'Praetor_Basti', record: '0-0', score: '13', isWinner: true },
        bottom: { id: 'p4', name: 'Neophyte_Lukas', record: '0-0', score: '7', isWinner: false },
      },
      {
        id: '3',
        tableNumber: 'BYE',
        status: 'finished',
        top: { id: 'p5', name: 'KriegMarshal', record: '0-0', score: '20', isWinner: true },
        bottom: { id: null, name: 'BYE', score: '0', isWinner: false },
      },
    ],
  },
  {
    id: 's-r2',
    title: 'ROUND 2',
    status: 'active',
    matches: [
      {
        id: '4',
        tableNumber: '1',
        status: 'open',
        top: { id: 'p1', name: 'TechPriest_Frederic', record: '1-0 (20 VP)', score: null, isWinner: false },
        bottom: { id: 'p5', name: 'KriegMarshal', record: '1-0 (20 VP)', score: null, isWinner: false },
      },
      {
        id: '5',
        tableNumber: '2',
        status: 'open',
        top: { id: 'p3', name: 'Praetor_Basti', record: '1-0 (13 VP)', score: null, isWinner: false },
        bottom: { id: 'p4', name: 'Neophyte_Lukas', record: '0-1 (7 VP)', score: null, isWinner: false },
      },
      {
        id: '6',
        tableNumber: 'BYE',
        status: 'open',
        top: { id: 'p2', name: 'HiveTyrant_Max', record: '0-1 (0 VP)', score: null, isWinner: false },
        bottom: { id: null, name: 'BYE', score: null, isWinner: false },
      },
    ],
  },
  {
    id: 's-r3',
    title: 'ROUND 3',
    status: 'pending',
    matches: [],
  },
];

const INITIAL_ARENA_TABLES: TacticalTableProps[] = [
  {
    id: 'tbl-alpha-01',
    name: 'SECTOR ALPHA-01',
    category: 'wargaming',
    status: 'occupied',
    occupiedUntil: new Date(Date.now() + 1000 * 60 * 95),
    dimensionsLabel: '60" × 44" STRIKE FORCE (WTC)',
  },
  {
    id: 'tbl-alpha-02',
    name: 'SECTOR ALPHA-02',
    category: 'wargaming',
    status: 'free',
    dimensionsLabel: '60" × 44" PERMAFROST SECTOR',
  },
  {
    id: 'tbl-pod-c01',
    name: 'ARCANE POD C-01',
    category: 'card_board',
    status: 'occupied',
    occupiedUntil: new Date(Date.now() + 1000 * 60 * 32),
    dimensionsLabel: '4-PLAYER COMMANDER POD',
  },
  {
    id: 'tbl-pod-c02',
    name: 'DUEL TABLE C-02',
    category: 'card_board',
    status: 'free',
    dimensionsLabel: '2-PLAYER SWISS TCG MAT',
  },
];

const MOCK_GAMES: UIGame[] = [
  {
    id: 1,
    status: 'Open',
    start_time: '2026-11-20T18:30:00Z',
    created_by_id: 99,
    is_virtual: false,
    is_approved: true,
    format_type: '1v1',
    system: 'WARHAMMER 40,000',
    points: 2000,
    players: [{ user_id: 10, display_name: 'TechPriest_Frederic', army: 'Adeptus Mechanicus' }],
  },
  {
    id: 2,
    status: 'Matched',
    start_time: '2026-11-21T14:00:00Z',
    created_by_id: 10,
    is_virtual: true,
    is_approved: true,
    format_type: '1v1',
    system: 'HORUS HERESY',
    points: 3000,
    players: [
      { user_id: 10, display_name: 'TechPriest_Frederic', army: 'Iron Warriors' },
      { user_id: 22, display_name: 'Praetor_Basti', army: 'Imperial Fists' },
    ],
  },
  {
    id: 3,
    status: 'Open',
    start_time: '2026-11-22T19:00:00Z',
    created_by_id: 45,
    is_virtual: false,
    is_approved: false,
    format_type: '2v2',
    system: 'AGE OF SIGMAR',
    points: 2000,
    players: [
      { user_id: 45, display_name: 'SigmarHelden', army: 'Stormcast Eternals', team: 'Team 1' },
      { user_id: 51, display_name: 'SkavenLord', army: 'Skaven', team: 'Team 2' },
    ],
  },
];

const MOCK_TOURNAMENT: UITournament = {
  id: 101,
  name: 'STUTTGART IRON CRUSADE GT 2026',
  system: 'Warhammer 40k',
  format_type: '2000 PTS WTC',
  status: 'Registration',
  start_date: '2026-12-05T09:00:00Z',
  max_players: 4,
  participants_count: 3,
  round_duration_days: 14,
  participants: [
    {
      user_id: 10,
      display_name: 'TechPriest_Frederic',
      city_or_zip: 'Stuttgart (70173)',
      bio: 'Adeptus Mechanicus & Horus Heresy 30k player.',
      discord_account: 'techpriest_fred',
      army_list_id: 1,
      army_list_name: 'Omnissiahs Vengeance',
    },
    {
      user_id: 22,
      display_name: 'Praetor_Basti',
      city_or_zip: 'München',
      bio: 'Imperial Fists bastion defender & TO.',
      discord_account: 'praetor_basti',
      army_list_id: 2,
      army_list_name: 'VII Legion Dorn',
    },
    {
      user_id: 31,
      display_name: 'KriegMarshal',
      city_or_zip: 'Berlin',
      bio: 'Siege regiments & Narrative campaigns.',
      discord_account: 'krieg_marshal',
      army_list_id: null,
      army_list_name: null,
    },
  ],
  matches: [
    {
      id: 501,
      round_number: 1,
      player1_id: 10,
      player1_name: 'TechPriest_Frederic',
      player2_id: 22,
      player2_name: 'Praetor_Basti',
      score_player1: 18,
      score_player2: 12,
      winner_id: 10,
      hand_in_by: '2026-12-12T20:00:00Z',
      status: 'Completed',
    },
    {
      id: 502,
      round_number: 1,
      player1_id: 31,
      player1_name: 'KriegMarshal',
      player2_id: null,
      player2_name: null,
      score_player1: null,
      score_player2: null,
      winner_id: null,
      hand_in_by: '2026-12-12T20:00:00Z',
      status: 'Open',
    },
  ],
};

const MOCK_STANDINGS: UITournamentStanding[] = [
  { userId: 10, name: 'TechPriest_Frederic', wins: 3, draws: 0, losses: 0, totalScore: 56 },
  { userId: 22, name: 'Praetor_Basti', wins: 2, draws: 0, losses: 1, totalScore: 44 },
  { userId: 31, name: 'KriegMarshal', wins: 1, draws: 1, losses: 1, totalScore: 31 },
  { userId: 99, name: 'Erebus_WordBearer', wins: 0, draws: 0, losses: 3, totalScore: 8, isDisqualified: true },
];

const MOCK_LEADERBOARD: Record<string, UILeaderboardSystemBoard> = {
  'Warhammer 40k': {
    ranked: [
      {
        user_id: 10,
        rank: 1,
        display_name: 'TechPriest_Frederic',
        matches_played: 14,
        wins: 12,
        draws: 1,
        losses: 1,
        podiums: { first: 2, second: 1, third: 0 },
      },
      {
        user_id: 22,
        rank: 2,
        display_name: 'Praetor_Basti',
        matches_played: 12,
        wins: 9,
        draws: 1,
        losses: 2,
        podiums: { first: 1, second: 1, third: 1 },
      },
    ],
    unranked: [
      { user_id: 77, display_name: 'Neophyte_Lukas', podiums: { first: 0, second: 0, third: 0 } },
      { user_id: 78, display_name: 'HiveTyrant_Max', podiums: { first: 0, second: 0, third: 1 } },
    ],
  },
  'Horus Heresy (30k)': {
    ranked: [
      {
        user_id: 10,
        rank: 1,
        display_name: 'TechPriest_Frederic',
        matches_played: 8,
        wins: 7,
        draws: 0,
        losses: 1,
        podiums: { first: 1, second: 0, third: 0 },
      },
    ],
    unranked: [],
  },
};

const MOCK_GALLERY_IMAGES = [
  { src: 'https://placehold.co/900x500/14161b/29d4ff?text=TABLE+1+:+PERMAFROST+SECTOR', alt: 'Table 1' },
  { src: 'https://placehold.co/900x500/101216/1864ff?text=TABLE+2+:+FORGE+WORLD+ALPHA', alt: 'Table 2' },
  { src: 'https://placehold.co/900x500/1c1e24/c084fc?text=TABLE+3+:+CITADEL+ARENA', alt: 'Table 3' },
];

const MOCK_BRACKET_DATA: BracketRound[] = [
  {
    id: 'r1',
    title: 'QUARTERFINALS',
    matches: [
      {
        id: '101',
        status: 'finished',
        top: { id: 'p1', name: 'TechPriest_Frederic', score: '20', isWinner: true },
        bottom: { id: 'p2', name: 'HiveTyrant_Max', score: '0', isWinner: false },
      },
      {
        id: '102',
        status: 'finished',
        top: { id: 'p3', name: 'Praetor_Basti', score: '13', isWinner: true },
        bottom: { id: 'p4', name: 'Neophyte_Lukas', score: '7', isWinner: false },
      },
      {
        id: '103',
        status: 'open',
        top: { id: 'p5', name: 'KriegMarshal', score: '8', isWinner: false },
        bottom: { id: 'p6', name: 'SigmarHelden', score: '8', isWinner: false },
      },
      {
        id: '104',
        status: 'canceled',
        top: { id: 'p7', name: 'Erebus_WordBearer', score: '0', isWinner: false },
        bottom: { id: 'p8', name: 'SkavenLord', score: '0', isWinner: false },
      },
    ],
  },
  {
    id: 'r2',
    title: 'SEMIFINALS',
    matches: [
      {
        id: '201',
        status: 'open',
        top: { id: 'p1', name: 'TechPriest_Frederic', score: null, isWinner: false },
        bottom: { id: 'p3', name: 'Praetor_Basti', score: null, isWinner: false },
      },
      {
        id: '202',
        status: 'open',
        top: { id: null, name: '', score: null, isWinner: false },
        bottom: { id: null, name: '', score: null, isWinner: false },
      },
    ],
  },
  {
    id: 'r3',
    title: 'GRAND FINAL',
    matches: [
      {
        id: '301',
        status: 'open',
        top: { id: null, name: '', score: null, isWinner: false },
        bottom: { id: null, name: '', score: null, isWinner: false },
      },
    ],
  },
];

const MOCK_PROFILE_PLAYERS = [
  {
    DisplayName: 'TechPriest_Frederic',
    city_or_zip: 'Stuttgart (70173)',
    bio: 'Adeptus Mechanicus & Horus Heresy 30k Tactician. Always down for 2000pt WTC.',
    discord_account: 'techpriest_fred',
  },
  {
    DisplayName: 'Praetor_Basti',
    city_or_zip: 'München',
    bio: 'Tournament Organizer @ Forge Arena & Imperial Fists Siege Master.',
    discord_account: 'praetor_basti',
  },
  {
    DisplayName: 'KriegMarshal',
    city_or_zip: 'Berlin',
    bio: 'Historical & Grimdark narrative campaigns.',
  },
];

const MOCK_DEV_USER = {
  id: 'user-10',
  username: 'TechPriest_Frederic',
  email: 'frederic@gametablesync.com',
  discord_id: '123456789012345678',
  discord_account: 'techpriest_fred',
  real_name: 'Frederic B.',
  age: 29,
  city_or_zip: '70173 Stuttgart',
  bio: 'Tabletop Organizer & Competitive 40k / Commander Player.',
  has_password: true,
  isAdmin: true,
};

const MOCK_CLUB_SUMMARIES: ClubShellClubSummary[] = [
  { id: 'club-1', name: 'Forge World Stuttgart', slug: 'forge-stuttgart', tier_label: 'Citadel', role_label: 'Owner' },
  { id: 'club-2', name: 'Terra Outpost Berlin', slug: 'terra-berlin', tier_label: 'Fortress', role_label: 'Keymaster' },
];

const MOCK_MTG_PLAYERS: MtgPlayerInput[] = [
  {
    id: 'seat-1',
    playerName: 'Archmagos',
    deckName: 'Urza Artificer Control',
    commanderName: 'Urza, Lord High Artificer',
    colorIdentity: ['U'],
    cards: [
      { quantity: 1, name: 'Urza, Lord High Artificer', typeLine: 'Legendary Creature — Human Artificer', manaCost: '2UU', section: 'Commander' },
      { quantity: 1, name: 'Sol Ring', typeLine: 'Artifact', manaCost: '1', section: 'Mainboard' },
      { quantity: 1, name: 'Force of Will', typeLine: 'Instant', manaCost: '3UU', section: 'Mainboard' },
    ],
  },
  {
    id: 'seat-2',
    playerName: 'IronForged',
    deckName: 'Rakdos Lord of Riots',
    commanderName: 'Rakdos, Lord of Riots',
    colorIdentity: ['B', 'R'],
    cards: [
      { quantity: 1, name: 'Rakdos, Lord of Riots', typeLine: 'Legendary Creature — Demon', manaCost: 'BBRR', section: 'Commander' },
      { quantity: 1, name: 'Lightning Bolt', typeLine: 'Instant', manaCost: 'R', section: 'Mainboard' },
    ],
  },
  {
    id: 'seat-3',
    playerName: 'AtraxaPrime',
    deckName: 'Phyrexian Superfriends',
    commanderName: "Atraxa, Praetors' Voice",
    colorIdentity: ['W', 'U', 'B', 'G'],
    cards: [
      { quantity: 1, name: "Atraxa, Praetors' Voice", typeLine: 'Legendary Creature — Angel', manaCost: 'GWUB', section: 'Commander' },
    ],
  },
  {
    id: 'seat-4',
    playerName: 'KrenkoMob',
    deckName: 'Mono-Red Goblin Swarm',
    commanderName: 'Krenko, Mob Boss',
    colorIdentity: ['R'],
    cards: [
      { quantity: 1, name: 'Krenko, Mob Boss', typeLine: 'Legendary Creature — Goblin', manaCost: '2RR', section: 'Commander' },
    ],
  },
];

/* ============================================================================
 * HELPER COMPONENT
 * ========================================================================== */

function ClassTag({ name, desc }: { name: string; desc?: string }) {
  return (
    <Group justify="space-between" mb="xs" wrap="wrap" gap="xs">
      <Code
        style={{
          backgroundColor: 'rgba(24, 100, 255, 0.14)',
          color: 'var(--gts-accent)',
          border: '1px solid var(--gts-border-subtle)',
          fontWeight: 700,
          fontSize: '0.78rem',
          padding: '3px 8px',
        }}
      >
        {name}
      </Code>
      {desc && (
        <Text size="xs" style={{ color: 'var(--gts-text-muted)' }}>
          {desc}
        </Text>
      )}
    </Group>
  );
}

/* ============================================================================
 * MAIN PAGE
 * ========================================================================== */

export default function DevKitchenSinkPage() {
  const locale = useLocale();
  const [sliderVal, setSliderVal] = useState<number>(50);
  const [autoPlay, setAutoPlay] = useState<boolean>(true);
  const [tenantKey, setTenantKey] = useState<string>('default');
  const [cookieOpen, setCookieOpen] = useState<boolean>(false);
  const [loginOpen, setLoginOpen] = useState<boolean>(false);
  const [arenaTables, setArenaTables] = useState<TacticalTableProps[]>(INITIAL_ARENA_TABLES);
  const [selectedClubId, setSelectedClubId] = useState<string>('club-1');
  const [accountStatusMsg, setAccountStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [setup40kSettings, setSetup40kSettings] = useState<Game40kSettings>(DEFAULT_40K_SETTINGS);
  const [setup40kModalOpen, setSetup40kModalOpen] = useState<boolean>(false);
  const [setupMtgSettings, setSetupMtgSettings] = useState<GameMtgSettings>(DEFAULT_MTG_SETTINGS);
  const [setupMtgModalOpen, setSetupMtgModalOpen] = useState<boolean>(false);
  const [mtgSeats, setMtgSeats] = useState<MtgPlayerInput[]>(MOCK_MTG_PLAYERS);

  const [filterVals, setFilterVals] = useState<GameFilterValues>({
    system: null,
    venue: 'all',
    maxPoints: '',
    dateFrom: '',
    dateTo: '',
    sortBy: 'soonest',
  });
  const [devGameViewMode, setDevGameViewMode] = useState<'list' | 'cards'>('list');

  const progress = useMotionValue(0.5);

  useEffect(() => {
    if (!autoPlay) {
      progress.set(sliderVal / 100);
    }
  }, [sliderVal, autoPlay, progress]);

  useEffect(() => {
    if (!autoPlay) return;
    let frameId: number;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - start) / 3500;
      const wave = (Math.sin(elapsed * Math.PI * 2) + 1) / 2;
      progress.set(wave);
      setSliderVal(Math.round(wave * 100));
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [autoPlay, progress]);

  const handleToggleTableStatus = (id: string) => {
    setArenaTables((prev) =>
      prev.map((table) => {
        if (table.id !== id) return table;
        const nextStatus = table.status === 'free' ? 'occupied' : 'free';
        return {
          ...table,
          status: nextStatus,
          occupiedUntil:
            nextStatus === 'occupied' ? new Date(Date.now() + 1000 * 60 * 90) : null,
        };
      })
    );
  };

  const activePreset = TENANT_PRESETS[tenantKey] ?? TENANT_PRESETS.default;
  const tenantOverrideStyle = (
    tenantKey === 'default'
      ? {}
      : {
          '--gts-primary': activePreset.primary,
          '--gts-accent': activePreset.accent,
        }
  ) as CSSProperties;

  return (
    <Box style={{ minHeight: '100vh', position: 'relative', ...tenantOverrideStyle }}>
      <AnimatedBackground />

      <Box className="gts-landing-navbar" style={{ height: 'auto', minHeight: 70, padding: '10px 0' }}>
        <Container size="xl">
          <Group justify="space-between" wrap="wrap" gap="md">
            <Group gap="sm">
              <Badge variant="outline" className="brand-logo gts-price-badge" size="lg">
                /DEV SANDBOX
              </Badge>
              <Text fw={700} className="brand-logo" size="sm">
                GTS UI & CSS CATALOG
              </Text>
            </Group>

            <Group gap="xs" style={{ minWidth: 260, flex: 1, maxWidth: 420 }}>
              <Button
                size="compact-xs"
                variant="outline"
                onClick={() => setAutoPlay(!autoPlay)}
                leftSection={autoPlay ? <IconPlayerPause size={12} /> : <IconPlayerPlay size={12} />}
              >
                {autoPlay ? 'PAUSE' : 'PLAY'}
              </Button>
              <Slider
                value={sliderVal}
                onChange={(val) => {
                  setAutoPlay(false);
                  setSliderVal(val);
                }}
                style={{ flex: 1 }}
                size="sm"
                label={(v) => `progress: ${(v / 100).toFixed(2)}`}
              />
            </Group>

            <Group gap="sm">
              <SegmentedControl
                size="xs"
                value={tenantKey}
                onChange={setTenantKey}
                data={[
                  { label: 'GTS Blue', value: 'default' },
                  { label: 'Terra Gold', value: 'terra' },
                  { label: 'Citadel', value: 'citadel' },
                  { label: 'Crimson', value: 'khorne' },
                  { label: 'Gauss', value: 'necron' },
                ]}
              />
              <LanguageSwitcher />
              <ThemeToggle />
            </Group>
          </Group>
        </Container>
      </Box>

      <Container size="xl" pt={110} pb={120} style={{ position: 'relative', zIndex: 2 }}>
        <Stack gap={60}>
          {/* SECTION 1 */}
          <Stack gap="md">
            <Title order={2} className="brand-logo">
              1. GLOBAL CSS VARIABLES (:root & [data-mantine-color-scheme])
            </Title>
            <Grid gap="md">
              {[
                { varName: '--gts-primary', desc: 'Primary Brand / Borders / Glows' },
                { varName: '--gts-accent', desc: 'Secondary Cyan / Highlights' },
                { varName: '--gts-danger', desc: 'Destructive / Error / Red' },
                { varName: '--gts-warning', desc: 'Pending / Warning / Amber' },
                { varName: '--gts-gold', desc: 'Imperial Gold / Badges' },
                { varName: '--gts-bg-canvas', desc: 'Page Body Background' },
                { varName: '--gts-bg-panel', desc: 'Section Glass Panel' },
                { varName: '--gts-bg-card', desc: 'Standard Card Surface' },
                { varName: '--gts-bg-subcard', desc: 'Nested SubSection / Arena Box' },
                { varName: '--gts-bg-modal', desc: 'Modal & Dropdown Surface' },
                { varName: '--gts-bg-input', desc: 'Form Input Background' },
                { varName: '--gts-text-heading', desc: 'Primary Titles (White / Dark Slate)' },
              ].map((token) => (
                <Grid.Col key={token.varName} span={{ base: 12, xs: 6, md: 3 }}>
                  <Paper p="sm" radius="md" className="gts-subsection-paper">
                    <Group wrap="nowrap" gap="sm">
                      <Box
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 6,
                          backgroundColor: `var(${token.varName})`,
                          border: '1px solid rgba(255,255,255,0.2)',
                          flexShrink: 0,
                        }}
                      />
                      <Stack gap={2}>
                        <Code style={{ fontSize: '0.72rem' }}>{token.varName}</Code>
                        <Text size="xs" style={{ color: 'var(--gts-text-muted)' }}>
                          {token.desc}
                        </Text>
                      </Stack>
                    </Group>
                  </Paper>
                </Grid.Col>
              ))}
            </Grid>
          </Stack>

          <Divider color="var(--gts-border-subtle)" />

          {/* SECTION 2 */}
          <Stack gap="md">
            <Title order={2} className="brand-logo">
              2. CONTAINER & SURFACE CLASSES
            </Title>
            <Grid gap="lg">
              <Grid.Col span={{ base: 12, md: 6 }}>
                <Paper p="xl" radius="md" className="gts-section-paper" h="100%">
                  <ClassTag name=".gts-section-paper" desc="Main Section Glass Container" />
                  <Title order={4} className="brand-logo" mb="xs">
                    SECTION GLASS PANEL
                  </Title>
                  <Text size="sm" style={{ color: 'var(--gts-text-secondary)' }}>
                    Uses <Code>--gts-bg-panel</Code> with <Code>backdrop-filter: blur(8px)</Code> and
                    subtle primary border.
                  </Text>
                </Paper>
              </Grid.Col>

              <Grid.Col span={{ base: 12, md: 6 }}>
                <Paper p="xl" radius="sm" className="gts-subsection-paper" h="100%">
                  <ClassTag name=".gts-subsection-paper" desc="3px Left Accent Callout Box" />
                  <Title order={4} className="brand-logo" mb="xs">
                    SUBSECTION CALLOUT BOX
                  </Title>
                  <Text size="sm" style={{ color: 'var(--gts-text-secondary)' }}>
                    Uses <Code>--gts-bg-subcard</Code> with a 3px solid <Code>--gts-primary</Code> left
                    border.
                  </Text>
                </Paper>
              </Grid.Col>

              <Grid.Col span={{ base: 12, md: 4 }}>
                <Paper p="xl" radius="md" className="gts-contact-card" h="100%">
                  <ClassTag name=".gts-contact-card" desc="3px Top Accent Form Container" />
                  <Title order={4} className="brand-logo" mb="xs">
                    TERMINAL FORM CARD
                  </Title>
                </Paper>
              </Grid.Col>

              <Grid.Col span={{ base: 12, md: 4 }}>
                <Paper
                  p="xl"
                  radius="md"
                  className="gts-price-card"
                  style={{ '--card-color': '#7c3aed' } as CSSProperties}
                  h="100%"
                >
                  <ClassTag name=".gts-price-card" desc="Dynamic --card-color Container" />
                  <Title order={4} className="brand-logo" mb="xs">
                    DYNAMIC TIER CARD
                  </Title>
                </Paper>
              </Grid.Col>

              <Grid.Col span={{ base: 12, md: 4 }}>
                <Paper p="xl" radius="md" className="gts-countdown-box" h="100%">
                  <ClassTag name=".gts-countdown-box" desc="Glowing HUD Metric Tile" />
                  <Title order={4} className="brand-logo" mb="xs">
                    HUD METRIC TILE
                  </Title>
                </Paper>
              </Grid.Col>
            </Grid>
          </Stack>

          <Divider color="var(--gts-border-subtle)" />

          {/* SECTION 3 */}
          <Stack gap="md">
            <Title order={2} className="brand-logo">
              3. TYPOGRAPHY, BUTTONS, INPUTS & BADGES
            </Title>
            <Grid gap="lg">
              <Grid.Col span={{ base: 12, md: 6 }}>
                <Paper p="lg" radius="md" className="gts-section-paper" h="100%">
                  <Stack gap="md">
                    <div>
                      <ClassTag name=".brand-logo .gts-section-intro-title" desc="Hero H1" />
                      <Title order={1} className="brand-logo gts-section-intro-title">
                        HERO HEADING
                      </Title>
                    </div>
                    <div>
                      <ClassTag name=".brand-logo .gts-section-title" desc="Section H2" />
                      <Title order={2} c="brandBlue.4" className="brand-logo gts-section-title">
                        SECTION TITLE
                      </Title>
                    </div>
                    <div>
                      <ClassTag name=".brand-logo .gts-subsection-title" desc="SubSection H4" />
                      <Title order={4} className="brand-logo gts-subsection-title">
                        SUBSECTION HEADING
                      </Title>
                    </div>
                  </Stack>
                </Paper>
              </Grid.Col>

              <Grid.Col span={{ base: 12, md: 6 }}>
                <Paper p="lg" radius="md" className="gts-section-paper" h="100%">
                  <Stack gap="md">
                    <div>
                      <ClassTag name=".gts-price-cta-root" desc="Inherits --card-color with Glow Hover" />
                      <Group grow>
                        <Button
                          variant="default"
                          className="brand-logo"
                          style={{ '--card-color': 'var(--gts-primary)' } as CSSProperties}
                          classNames={{ root: 'gts-price-cta-root', label: 'gts-price-cta-label' }}
                        >
                          PRIMARY TIER CTA
                        </Button>
                        <Button
                          variant="default"
                          className="brand-logo"
                          style={{ '--card-color': '#d97706' } as CSSProperties}
                          classNames={{ root: 'gts-price-cta-root', label: 'gts-price-cta-label' }}
                        >
                          GOLD TIER CTA
                        </Button>
                      </Group>
                    </div>
                    <div>
                      <ClassTag name=".gts-player-free-btn" desc="Accent Cyan Callout Button" />
                      <Button variant="default" fullWidth className="brand-logo gts-player-free-btn">
                        ZUR SPIELER SEITE (.gts-player-free-btn)
                      </Button>
                    </div>
                    <div>
                      <ClassTag
                        name="classNames={{ input: 'gts-input-field', label: 'gts-input-label' }}"
                        desc="Terminal Input Styling"
                      />
                      <TextInput
                        label="COMMANDER EMAIL"
                        placeholder="commander@club.com"
                        classNames={{
                          input: 'gts-input-field',
                          label: 'gts-input-label',
                        }}
                      />
                    </div>
                  </Stack>
                </Paper>
              </Grid.Col>
            </Grid>
          </Stack>

          <Divider color="var(--gts-border-subtle)" />

          {/* SECTION 4 */}
          <Stack gap="md">
            <Title order={2} className="brand-logo">
              4. PRICING TIER FORTIFICATION GRAPHICS
            </Title>
            <Grid gap="lg">
              {[
                {
                  name: '<OutpostGraphic />',
                  props: 'primaryColor="#29d4ff" accentColor="#8ae9ff"',
                  node: (
                    <OutpostGraphic
                      progress={progress}
                      primaryColor="#29d4ff"
                      accentColor="#8ae9ff"
                    />
                  ),
                },
                {
                  name: '<StrongholdGraphic />',
                  props: 'primaryColor="#1864ff" accentColor="#29d4ff"',
                  node: (
                    <StrongholdGraphic
                      progress={progress}
                      primaryColor="#1864ff"
                      accentColor="#29d4ff"
                    />
                  ),
                },
                {
                  name: '<CitadelGraphic />',
                  props: 'primaryColor="#7c3aed" accentColor="#c084fc"',
                  node: (
                    <CitadelGraphic
                      progress={progress}
                      primaryColor="#7c3aed"
                      accentColor="#c084fc"
                    />
                  ),
                },
                {
                  name: '<FortressOfTerraGraphic />',
                  props: 'primaryColor="#d97706" accentColor="#fde047"',
                  node: (
                    <FortressOfTerraGraphic
                      progress={progress}
                      primaryColor="#d97706"
                      accentColor="#fde047"
                    />
                  ),
                },
              ].map((item) => (
                <Grid.Col key={item.name} span={{ base: 12, sm: 6, lg: 3 }}>
                  <Paper p="md" radius="md" className="gts-section-paper">
                    <ClassTag name={item.name} />
                    <Text size="xs" mb="xs" style={{ color: 'var(--gts-text-muted)' }}>
                      {item.props}
                    </Text>
                    <Box className="gts-section-graphic-box" style={{ height: 260 }}>
                      {item.node}
                    </Box>
                  </Paper>
                </Grid.Col>
              ))}
            </Grid>
          </Stack>

          <Divider color="var(--gts-border-subtle)" />

          {/* SECTION 5 */}
          <Stack gap="md">
            <Title order={2} className="brand-logo">
              5. SCROLL & FEATURE ANIMATION GRAPHICS (.gts-graphic-scope)
            </Title>
            <Grid gap="lg">
              {[
                { name: '<CommandHubGraphic />', node: <CommandHubGraphic progress={progress} /> },
                { name: '<CommandForgeGraphic />', node: <CommandForgeGraphic /> },
                { name: '<FallingD6Graphic />', node: <FallingD6Graphic progress={progress} /> },
                { name: '<RotatingD20Graphic />', node: <RotatingD20Graphic progress={progress} /> },
                {
                  name: '<PortalDiceSummonGraphic />',
                  node: <PortalDiceSummonGraphic progress={progress} />,
                },
                { name: '<HexTilePathGraphic />', node: <HexTilePathGraphic progress={progress} /> },
                {
                  name: '<HobbyEssentialsGraphic />',
                  node: <HobbyEssentialsGraphic progress={progress} />,
                },
                { name: '<FanningCardsGraphic />', node: <FanningCardsGraphic progress={progress} /> },
                { name: '<CardCycloneGraphic />', node: <CardCycloneGraphic progress={progress} /> },
                { name: '<CardDrawGraphic />', node: <CardDrawGraphic progress={progress} /> },
              ].map((gfx) => (
                <Grid.Col key={gfx.name} span={{ base: 12, sm: 6, md: 4 }}>
                  <Paper p="md" radius="md" className="gts-section-paper">
                    <ClassTag name={gfx.name} desc="Scroll-linked MotionValue" />
                    <Box className="gts-section-graphic-box" style={{ height: 300 }}>
                      {gfx.node}
                    </Box>
                  </Paper>
                </Grid.Col>
              ))}
            </Grid>
          </Stack>

          <Divider color="var(--gts-border-subtle)" />

          {/* SECTION 6 */}
          <Stack gap="md">
            <Title order={2} className="brand-logo">
              6. COMPOSITE UI COMPONENTS (MATCHMAKING & OVERLAYS)
            </Title>

            <ClassTag
              name="<GameFilterBar /> (.gts-filter-bar)"
              desc="Dynamic system filters, sorting (Soonest / Age / Distance / Points), geolocation & List/Cards toggle"
            />
            <GameFilterBar
              values={filterVals}
              viewMode={devGameViewMode}
              onViewModeChange={setDevGameViewMode}
              geoStatus="ready"
              onRequestGeo={() => {}}
              onChange={setFilterVals}
              onReset={() =>
                setFilterVals({
                  system: null,
                  venue: 'all',
                  maxPoints: '',
                  dateFrom: '',
                  dateTo: '',
                  sortBy: 'soonest',
                })
              }
            />

            <ClassTag
              name="<GameCard /> (.gts-game-card / .gts-game-row)"
              desc="Expandable List Rows & Cards with category icons (Wargaming/TCG), store/club logo, distance pill & matchup arena"
            />
            {devGameViewMode === 'list' ? (
              <Stack gap="xs">
                {MOCK_GAMES.map((game, idx) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    variant="row"
                    expandable
                    defaultExpanded={idx === 0}
                    distanceKm={idx === 0 ? 3.4 : idx === 2 ? 11.8 : null}
                    currentUserId={10}
                    isAuthenticated={true}
                    onJoinClick={() => {}}
                    onLeaveClick={() => {}}
                    onDeleteClick={() => {}}
                  />
                ))}
              </Stack>
            ) : (
              <Grid gap="lg" align="stretch">
                {MOCK_GAMES.map((game, idx) => (
                  <Grid.Col key={game.id} span={{ base: 12, md: 4 }}>
                    <GameCard
                      game={game}
                      variant="card"
                      expandable={false}
                      distanceKm={idx === 0 ? 3.4 : idx === 2 ? 11.8 : null}
                      currentUserId={10}
                      isAuthenticated={true}
                      onJoinClick={() => {}}
                      onLeaveClick={() => {}}
                      onDeleteClick={() => {}}
                    />
                  </Grid.Col>
                ))}
              </Grid>
            )}

            <Grid gap="lg" mt="md" align="stretch">
              <Grid.Col span={{ base: 12, md: 6 }}>
                <Paper p="lg" radius="md" className="gts-section-paper" h="100%">
                  <ClassTag name="<SubSection /> (.gts-subsection-paper)" />
                  <Stack gap="sm">
                    <SubSection
                      title="SWISS & WTC PAIRINGS"
                      description="Automated table assignments, differential scoring matrices, and live round clocks."
                      icon={<IconSwords size={20} />}
                    />
                    <SubSection
                      title="WHITE-LABEL TENANT ENGINE"
                      description="Instant CSS variable injection per subdomain or custom convention domain."
                      icon={<IconPalette size={20} />}
                    />
                  </Stack>
                </Paper>
              </Grid.Col>

              <Grid.Col span={{ base: 12, md: 6 }}>
                <Paper p="lg" radius="md" className="gts-section-paper" h="100%">
                  <ClassTag name="<LaunchCountdown /> & Interactive Overlays" />
                  <LaunchCountdown
                    labels={{
                      label: 'SYSTEM ONLINE IN',
                      days: 'DAYS',
                      hours: 'HRS',
                      minutes: 'MIN',
                      seconds: 'SEC',
                    }}
                  />

                  <Divider my="lg" color="var(--gts-border-subtle)" />

                  <Group justify="center" gap="md">
                    <Button
                      variant="outline"
                      onClick={() => setLoginOpen(true)}
                      className="brand-logo"
                    >
                      OPEN &lt;LoginModal /&gt;
                    </Button>
                    <Button
                      variant="outline"
                      color="red"
                      onClick={() => setCookieOpen(!cookieOpen)}
                      className="brand-logo"
                    >
                      {cookieOpen ? 'HIDE' : 'SHOW'} &lt;CookieBanner /&gt;
                    </Button>
                  </Group>
                </Paper>
              </Grid.Col>
            </Grid>

            <ClassTag
              name="<DashboardHub />"
              desc="Role-tailored tabbed Command Hub: Feed, Player Hub (ELO/Games), Global Leaderboards, Store/Club, Shifts, Judge & DM tabs"
            />
            <DashboardHub
              locale="en"
              hub={{
                roles: { is_club_manager: true, is_employee: true, is_judge: true, is_dm: true },
                player: {
                  elos: [
                    { system: 'Warhammer 40k', elo: 1742, matches_played: 18, rank: 4, total_players: 120 },
                    { system: 'Magic: The Gathering', elo: 1615, matches_played: 9, rank: 12, total_players: 88 },
                  ],
                  upcoming_games: [
                    {
                      id: 'g1',
                      system: 'Warhammer 40k',
                      format_type: '1v1',
                      points: 2000,
                      status: 'Matched',
                      is_virtual: false,
                      club_name: 'Iron Bastion Tabletop',
                      start_time: '2026-11-22T18:00:00Z',
                      players: [
                        { user_id: '1', display_name: 'CommanderVex' },
                        { user_id: '2', display_name: 'ArchonKael' },
                      ],
                    },
                  ],
                  upcoming_tournaments: [],
                  campaigns: [],
                },
                clubs: [
                  {
                    id: 'c1',
                    name: 'Iron Bastion Tabletop',
                    slug: 'iron-bastion',
                    role_label: 'Owner',
                    members_count: 64,
                    pending_members_count: 2,
                    pending_reservations_count: 3,
                    scheduled_games: [
                      {
                        id: 'g1',
                        system: 'Warhammer 40k',
                        format_type: '1v1',
                        status: 'Matched',
                        start_time: '2026-11-22T18:00:00Z',
                        players: ['CommanderVex', 'ArchonKael'],
                      },
                    ],
                    upcoming_events: [],
                    upcoming_tournaments: [],
                    recent_members: [{ id: 'm1', display_name: 'NecronMira', status: 'Pending' }],
                  },
                ],
                shifts: {
                  employments: [{ club_id: 'c1', club_name: 'Iron Bastion Tabletop', role_title: 'Keymaster', weekly_hours: 20 }],
                  hours_this_week: 12,
                  upcoming_shifts: [
                    {
                      id: 's1',
                      club_id: 'c1',
                      club_name: 'Iron Bastion Tabletop',
                      start_time: '2026-11-22T14:00:00Z',
                      end_time: '2026-11-22T20:00:00Z',
                      note: 'Late Shift — Register 1',
                      duration_hours: 6,
                    },
                  ],
                },
                judge: {
                  tournaments: [
                    {
                      id: 't1',
                      name: 'Citadel 40k GT',
                      system: 'Warhammer 40k',
                      club_name: 'Iron Bastion Tabletop',
                      status: 'In Progress',
                      role_label: 'Head Judge',
                      open_matches_count: 4,
                      disputed_matches_count: 1,
                    },
                  ],
                  action_matches: [
                    {
                      id: 'm1',
                      tournament_id: 't1',
                      tournament_name: 'Citadel 40k GT',
                      round_number: 2,
                      player1_name: 'CommanderVex',
                      player2_name: 'ValkyrieSora',
                      status: 'Disputed',
                    },
                  ],
                },
                dm: {
                  campaigns: [
                    {
                      id: 'camp1',
                      title: 'Pariah Nexus Crusade',
                      system: 'Warhammer 40k',
                      category: 'wargaming',
                      club_name: 'Iron Bastion Tabletop',
                      status: 'In Progress',
                      participants_count: 8,
                      max_players: 12,
                      current_chapter: 3,
                      total_chapters: 6,
                      next_session_title: 'Siege of Forge Prime',
                      next_session_at: '2026-11-28T17:00:00Z',
                    },
                  ],
                },
              }}
              leaderboard={{
                systems: [
                  { name: 'Warhammer 40k', players_count: 120 },
                  { name: 'Magic: The Gathering', players_count: 88 },
                ],
                selected_system: 'Warhammer 40k',
                entries: [
                  { rank: 1, user_id: 'u1', display_name: 'WarmasterHorus', elo: 1890, matches_played: 32, is_me: false },
                  { rank: 2, user_id: 'u2', display_name: 'CommanderVex', elo: 1742, matches_played: 18, is_me: true },
                  { rank: 3, user_id: 'u3', display_name: 'StormcastLena', elo: 1710, matches_played: 21, is_me: false },
                ],
                my_entry: { rank: 2, user_id: 'u2', display_name: 'CommanderVex', elo: 1742, matches_played: 18, is_me: true },
              }}
              onSelectLeaderboardSystem={() => {}}
              feedSlot={<Text size="sm" c="dimmed">DashboardFeed renders inside this tab.</Text>}
              labels={{
                tabFeed: 'Feed',
                tabPlayer: 'Player Hub',
                tabLeaderboards: 'Leaderboards',
                tabClub: 'My Store / Club',
                tabShifts: 'My Shifts',
                tabJudge: 'Judge Duties',
                tabDm: 'DM Campaigns',
                eloTitle: 'MY ELO PER GAME SYSTEM',
                eloEmpty: 'No rated matches yet.',
                rankLabel: 'Rank',
                matchesUnit: 'matches',
                myGamesTitle: 'MY UPCOMING PICKUP GAMES',
                myGamesEmpty: 'No upcoming games.',
                myTournamentsTitle: 'MY TOURNAMENTS',
                myTournamentsEmpty: 'No tournaments.',
                myCampaignsTitle: 'MY CAMPAIGNS',
                myCampaignsEmpty: 'No campaigns.',
                onlineLabel: 'Online',
                browseGamesCta: 'Browse Pickup Games',
                leaderboardTitle: 'GLOBAL ELO LEADERBOARD',
                leaderboardSystemLabel: 'Game System',
                leaderboardEmpty: 'No ratings yet.',
                yourRankPrefix: 'Your Rank',
                colRank: 'Rank',
                colPlayer: 'Player',
                colElo: 'ELO',
                colMatches: 'Matches',
                clubSelectLabel: 'Select Store / Club',
                openClubPanelCta: 'Open Club Management',
                kpiScheduledGames: 'Scheduled Games',
                kpiPendingReservations: 'Pending Reservations',
                kpiJoinRequests: 'Join Requests',
                kpiMembers: 'Members',
                clubScheduledGamesTitle: 'SCHEDULED STORE GAMES',
                clubScheduledGamesEmpty: 'No scheduled games.',
                clubEventsTitle: 'UPCOMING EVENTS',
                clubEventsEmpty: 'No upcoming events.',
                clubTournamentsTitle: 'UPCOMING TOURNAMENTS',
                clubTournamentsEmpty: 'No upcoming tournaments.',
                clubRecentMembersTitle: 'RECENT MEMBERS & REQUESTS',
                clubRecentMembersEmpty: 'No members yet.',
                attendeesUnit: 'attending',
                shiftsTitle: 'MY UPCOMING SHIFTS',
                shiftsEmpty: 'No upcoming shifts.',
                weeklyHoursLabel: 'Weekly Hours',
                judgeTournamentsTitle: 'ASSIGNED TOURNAMENTS',
                judgeMatchesTitle: 'OPEN & DISPUTED MATCHES',
                judgeMatchesEmpty: 'No open rulings.',
                openMatchesBadge: 'open',
                disputedBadge: 'disputed',
                manageTournamentsCta: 'Open Tournament Controls',
                dmCampaignsTitle: 'MY CAMPAIGNS AS DM',
                dmCampaignsEmpty: 'No active campaigns.',
                openDmEditorCta: 'Open DM Editor',
                chapterLabel: 'Chapter',
                nextSessionLabel: 'Next Session',
              }}
            />

            <ClassTag
              name="<StaffPortalView />"
              desc="Employee Staff Portal with shift schedules, weekly/monthly hour tracking, team schedule visibility, and time-off request submission & withdrawal."
            />
            <StaffPortalView
              locale="en"
              activeSection="time-off"
              employments={[
                {
                  id: 'emp-1',
                  club_id: 'club-1',
                  club_name: 'Iron Bastion Tabletop',
                  club_slug: 'iron-bastion',
                  role_title: 'Keymaster',
                  weekly_hours: 20,
                  hours_this_week: 12,
                  hours_this_month: 48,
                  is_keymaster: true,
                  can_manage_tournaments: true,
                  can_manage_events: true,
                },
              ]}
              shifts={[
                {
                  id: 'sh-1',
                  club_id: 'club-1',
                  club_name: 'Iron Bastion Tabletop',
                  club_slug: 'iron-bastion',
                  employee_id: 'emp-1',
                  role_title: 'Keymaster',
                  start_time: '2026-11-24T14:00:00Z',
                  end_time: '2026-11-24T20:00:00Z',
                  duration_hours: 6,
                  note: 'Late Shift',
                  is_past: false,
                },
              ]}
              colleagueShifts={[]}
              timeOffRequests={[
                {
                  id: 'to-1',
                  club_id: 'club-1',
                  club_name: 'Iron Bastion Tabletop',
                  club_slug: 'iron-bastion',
                  employee_id: 'emp-1',
                  employee_name: 'Alex',
                  employee_role: 'Keymaster',
                  start_date: '2026-12-22',
                  end_date: '2026-12-27',
                  days: 6,
                  request_type: 'vacation',
                  reason: 'Holiday break',
                  status: 'pending',
                },
              ]}
              onSubmitTimeOff={async () => ({ ok: true })}
              onCancelTimeOff={async () => ({ ok: true })}
              labels={{
                title: 'Staff Portal',
                subtitle: 'Your shifts, working hours, and time-off requests.',
                filterClubAll: 'All Stores',
                hoursThisWeek: 'Hours this week',
                hoursThisMonth: 'Hours this month',
                targetWeekly: 'Weekly target',
                hoursUnit: 'h',
                roleKeymaster: 'Keymaster',
                roleTournaments: 'Tournaments',
                roleEvents: 'Events',
                openStorefront: 'Open Storefront',
                upcomingShiftsTitle: 'Upcoming Shifts',
                upcomingShiftsEmpty: 'No upcoming shifts.',
                pastShiftsTitle: 'Recent Shifts',
                colDate: 'Date',
                colTime: 'Time',
                colClub: 'Store / Club',
                colDuration: 'Duration',
                colNote: 'Note',
                colEmployee: 'Employee',
                requestTimeOffCta: 'Request Time Off',
                timeOffFormTitle: 'Request Time Off',
                timeOffFormSubtitle: 'Submit vacation, sick leave, or personal time off.',
                fieldClub: 'Store / Club',
                fieldType: 'Leave Type',
                fieldStartDate: 'From',
                fieldEndDate: 'To',
                fieldReason: 'Note / Reason',
                fieldReasonPlaceholder: 'Optional note...',
                submitRequest: 'Submit Request',
                typeVacation: 'Vacation',
                typeSick: 'Sick Leave',
                typePersonal: 'Personal',
                typeOther: 'Other',
                myRequestsTitle: 'My Time-Off Requests',
                myRequestsEmpty: 'No requests yet.',
                statusPending: 'Pending',
                statusApproved: 'Approved',
                statusRejected: 'Rejected',
                statusCancelled: 'Cancelled',
                daysUnit: 'days',
                cancelRequest: 'Withdraw',
                reviewerNoteLabel: 'Manager Note',
                teamScheduleTitle: 'Team Schedule',
                teamScheduleSubtitle: 'Next 14 days',
                teamScheduleEmpty: 'No team shifts.',
                youBadge: 'You',
                validationDates: 'Invalid dates.',
                submitSuccess: 'Submitted!',
                cancelSuccess: 'Withdrawn.',
              }}
            />

            <ClassTag
              name="<AccountOverviewView />"
              desc="Account Overview with per-system Organized Play ELO SVG progression chart, pending score submission reminder banner, active Judge & DM duties, table reservations, and earned badges grid."
            />
            <AccountOverviewView
              locale="en"
              data={{
                elo_series: [
                  {
                    system: 'Warhammer 40k',
                    current_elo: 1584,
                    peak_elo: 1598,
                    matches_played: 4,
                    wins: 3,
                    losses: 1,
                    draws: 0,
                    rank: 7,
                    total_players: 120,
                    history: [
                      { index: 0, label: 'Start', date: '2026-10-01', elo: 1500, delta: 0, opponent_name: '—', result: 'start', score_label: '1500', source_kind: 'seed' },
                      { index: 1, label: 'Citadel GT • R1', date: '2026-10-12', elo: 1532, delta: 32, opponent_name: 'ValkyrieSora', result: 'win', score_label: '85:62', source_kind: 'tournament' },
                      { index: 2, label: 'Citadel GT • R2', date: '2026-10-12', elo: 1564, delta: 32, opponent_name: 'IronForged', result: 'win', score_label: '90:70', source_kind: 'tournament' },
                      { index: 3, label: 'Berlin League • R1', date: '2026-11-02', elo: 1546, delta: -18, opponent_name: 'CommanderVex', result: 'loss', score_label: '68:82', source_kind: 'tournament' },
                      { index: 4, label: 'Berlin League • R2', date: '2026-11-18', elo: 1584, delta: 38, opponent_name: 'SkavenLord', result: 'win', score_label: '94:55', source_kind: 'tournament' },
                    ],
                  },
                ],
                pending_score_submissions: [
                  {
                    id: 'pend-1',
                    kind: 'tournament',
                    system: 'Warhammer 40k',
                    title: 'Berlin Winter Crusade League • R3',
                    opponent_name: 'CommanderVex',
                    date: '2026-11-21T18:00:00Z',
                    club_name: 'Iron Bastion Tabletop',
                  },
                ],
                duties: {
                  judge_tournaments: [
                    {
                      id: 't1',
                      name: 'Citadel 40k GT',
                      system: 'Warhammer 40k',
                      status: 'In Progress',
                      club_name: 'Iron Bastion Tabletop',
                      open_matches_count: 3,
                      disputed_matches_count: 1,
                    },
                  ],
                  judge_action_matches: [],
                  dm_campaigns: [
                    {
                      id: 'c1',
                      title: 'Pariah Nexus Crusade',
                      system: 'Warhammer 40k',
                      category: 'wargaming',
                      club_name: 'Iron Bastion Tabletop',
                      status: 'In Progress',
                      participants_count: 8,
                      max_players: 12,
                      current_chapter: 3,
                      total_chapters: 6,
                    },
                  ],
                },
                table_reservations: [
                  {
                    id: 'res-1',
                    club_id: 'club-1',
                    club_name: 'Iron Bastion Tabletop',
                    club_slug: 'iron-bastion-tabletop',
                    table_id: 'tbl-1',
                    table_name: 'Sector Imperialis Alpha (60x44" WTC)',
                    system: 'Warhammer 40k',
                    status: 'Approved',
                    start_time: '2026-11-23T17:00:00Z',
                    end_time: '2026-11-23T20:30:00Z',
                    note: '2000 Pts AdMech vs Chaos Space Marines',
                  },
                ],
                badges: [
                  { id: 'b1', code: 'first_blood', tier: 'bronze', icon: 'swords', earned: true, progress_label: '1 / 1' },
                  { id: 'b2', code: 'elo_climber', tier: 'gold', icon: 'crown', earned: true, progress_label: '1584 / 1550 ELO' },
                  { id: 'b3', code: 'arbiter_of_law', tier: 'gold', icon: 'gavel', earned: true, progress_label: '1 / 1' },
                  { id: 'b4', code: 'veteran_commander', tier: 'silver', icon: 'shield', earned: false, progress_label: '4 / 5' },
                ],
              }}
              labels={{
                eyebrow: 'PLAYER HUB & PROFILE',
                title: 'YOUR COMMAND CENTER',
                subtitle: 'Organized Play ELO progression, pending score reminders, Judge/DM duties, table reservations & earned badges.',
                reminderTitle: 'PENDING SCORE SUBMISSIONS',
                reminderSubtitle: 'Matches awaiting your score submission.',
                reminderPickupBadge: 'Pickup Game',
                reminderTournamentBadge: 'Tournament Match',
                reminderVsLabel: 'vs.',
                reminderSubmitPickupCta: 'Submit Result',
                reminderSubmitTournamentCta: 'Report Score',
                eloSectionTitle: 'ELO PROGRESSION BY GAME SYSTEM (ORGANIZED PLAY)',
                eloSectionSubtitle: 'Only official Organized Play tournament matches count toward your global ELO rating.',
                eloEmpty: 'No rated tournament matches yet.',
                eloFindGamesCta: 'Browse Tournaments',
                eloCurrentLabel: 'Current ELO',
                eloPeakLabel: 'Peak ELO',
                eloRankLabel: 'Global Rank',
                eloRecordLabel: 'Record',
                eloWinsShort: 'W',
                eloLossesShort: 'L',
                eloDrawsShort: 'D',
                eloMatchesUnit: 'Matches',
                eloHistoryHeading: 'Recent Rated Matches',
                eloColMatch: 'Match',
                eloColOpponent: 'Opponent',
                eloColResult: 'Result',
                eloColDelta: 'Δ ELO',
                eloColRating: 'Rating',
                eloResultWin: 'Win',
                eloResultLoss: 'Loss',
                eloResultDraw: 'Draw',
                eloResultSeed: 'Start',
                dutiesSectionTitle: 'JUDGE & DM DUTIES',
                dutiesJudgeHeading: 'Assigned Tournaments as Judge',
                dutiesJudgeMatchesHeading: 'Open Pairings',
                dutiesOpenMatchesBadge: 'open',
                dutiesDisputedBadge: 'disputed',
                dutiesOpenTournamentCta: 'Open Tournament',
                dutiesDmHeading: 'My Campaigns as DM',
                dutiesChapterLabel: 'Chapter',
                dutiesNextSessionLabel: 'Next Session',
                dutiesOpenCampaignCta: 'Open DM Editor',
                reservationsSectionTitle: 'MY TABLE RESERVATIONS',
                reservationsSectionSubtitle: 'Your booked and requested gaming tables at partner stores & clubs.',
                reservationsEmpty: 'You have no active table reservations.',
                reservationsExploreLocationsCta: 'Explore Locations & Tables',
                reservationStatusApproved: 'Approved',
                reservationStatusPending: 'Pending',
                reservationStatusRejected: 'Rejected',
                reservationOpenStoreCta: 'Open Storefront',
                badgesSectionTitle: 'EARNED BADGES & MILESTONES',
                badgesSectionSubtitle: 'Unlock badges by playing rated matches.',
                badgeUnlockedLabel: 'Unlocked',
                badgeLockedLabel: 'Locked',
                badgeCatalog: {
                  first_blood: { title: 'First Blood', description: 'Complete your first rated match.' },
                  elo_climber: { title: 'Rising Champion', description: 'Reach 1550+ ELO.' },
                  arbiter_of_law: { title: 'Arbiter of Law', description: 'Serve as Tournament Judge.' },
                  veteran_commander: { title: 'Veteran Commander', description: 'Complete 5 rated matches.' },
                },
              }}
            />

            <ClassTag
              name="<CompanionPreviewStudio />, <BattleCompanionAos />, <BattleCompanionClassicWargame />, <BattleCompanionSkirmish />, <BattleCompanionYugioh />, <BattleCompanionPokemon />, <BattleCompanionLeaderTcg />, <TcgCardDatabasePanel />, <CharacterSheetDnd5e />, <CharacterSheetPf2e />, <CharacterSheetCoc />, <CharacterSheetDsa /> & <CharacterSheetCyberpunk />"
              desc="Multi-system Battle Companions, live TCG Card Database integration (Scryfall, YGOPRODeck, TCGdex, OPTCG, Lorcast, Fab Cube, SWU-DB), RPG Character Sheets, and responsive viewport scaling studio."
            />
            {false && (
              <>
                <BattleCompanionAos
                  labels={{
                    title: 'AoS',
                    subtitle: '',
                    roundLabel: 'Round',
                    priorityRollBtn: 'Roll',
                    doubleTurnBadge: 'Double',
                    underdogBadge: 'Underdog',
                    player1Label: 'P1',
                    player2Label: 'P2',
                    cpLabel: 'CP',
                    vpLabel: 'VP',
                    tacticLabel: 'Tactic',
                    tacticCompletedBtn: 'Score',
                    phasesHeading: 'Phase',
                    phases: ['Hero'],
                    tacticsOptions: ['Take the Flanks'],
                    nextRoundBtn: 'Next',
                    resetBtn: 'Reset',
                  }}
                />
                <BattleCompanionClassicWargame
                  labels={{
                    title: '30k',
                    subtitle: '',
                    systemSelectLabel: 'System',
                    turnLabel: 'Turn',
                    nextTurnBtn: 'Next',
                    phases: ['Move'],
                    player1Label: 'P1',
                    player2Label: 'P2',
                    primaryVpLabel: 'Primary',
                    secondaryVpLabel: 'Secondary',
                    reactionsLeftLabel: 'Reactions',
                    moraleIntegrityLabel: 'Morale',
                    slayWarlordBadge: 'Warlord',
                  }}
                />
                <BattleCompanionSkirmish
                  labels={{
                    title: 'Skirmish',
                    subtitle: '',
                    systemSelectLabel: 'System',
                    turningPointLabel: 'TP',
                    nextTurningPointBtn: 'Next',
                    critOpsVpLabel: 'Crit',
                    tacOpsVpLabel: 'Tac',
                    killOpsVpLabel: 'Kill',
                    cpLabel: 'CP',
                    operativesHeading: 'Operatives',
                    orderEngage: 'Engage',
                    orderConceal: 'Conceal',
                    readyBadge: 'Ready',
                    expendedBadge: 'Done',
                    activateBtn: 'Activate',
                    woundsLabel: 'W',
                    aplLabel: 'APL',
                  }}
                />
                <BattleCompanionYugioh
                  labels={{
                    title: 'YGO',
                    subtitle: '',
                    turnLabel: 'Turn',
                    nextTurnBtn: 'Next',
                    resetBtn: 'Reset',
                    duelist1Label: 'D1',
                    duelist2Label: 'D2',
                    lpLabel: 'LP',
                    halveBtn: '/2',
                    countersLabel: 'Counters',
                    coinFlipBtn: 'Coin',
                    coinHeads: 'Heads',
                    coinTails: 'Tails',
                    diceRollBtn: 'D6',
                    phases: ['DP'],
                  }}
                />
                <BattleCompanionPokemon
                  labels={{
                    title: 'PKMN',
                    subtitle: '',
                    trainer1Label: 'T1',
                    trainer2Label: 'T2',
                    prizeCardsHeading: 'Prizes',
                    prizeCardLabel: 'Prize',
                    activeSlotLabel: 'Active',
                    benchSlotLabel: 'Bench',
                    damageLabel: 'Dmg',
                    koResetBtn: 'KO',
                    conditionPoisoned: 'Poison',
                    conditionBurned: 'Burn',
                    conditionAsleep: 'Sleep',
                    conditionParalyzed: 'Para',
                    vstarPowerAvailable: 'VSTAR',
                    vstarPowerUsed: 'Used',
                  }}
                />
                <BattleCompanionLeaderTcg
                  labels={{
                    title: 'Leader',
                    subtitle: '',
                    systemSelectLabel: 'System',
                    player1Label: 'P1',
                    player2Label: 'P2',
                    lifeOrLoreLabel: 'Life',
                    resourcePoolLabel: 'Pool',
                    activeResourcesLabel: 'Active',
                    powerBoostLabel: 'Boost',
                    refreshResourcesBtn: 'Ready',
                  }}
                />
                <TcgCardDatabasePanel
                  sources={[]}
                  cards={[]}
                  selectedSystem="Magic: The Gathering"
                  searchQuery=""
                  onSystemChange={() => {}}
                  onSearchQueryChange={() => {}}
                  onSearchSubmit={() => {}}
                  labels={{
                    title: 'DB',
                    subtitle: '',
                    sourcesHeading: 'Sources',
                    systemLabel: 'System',
                    searchPlaceholder: 'Search',
                    searchBtn: 'Go',
                    liveModeBadge: 'Live',
                    curatedModeBadge: 'Catalog',
                    emptyResult: 'Empty',
                    docsLinkLabel: 'Docs',
                  }}
                />
                <CharacterSheetDnd5e
                  labels={{
                    title: 'DnD',
                    subtitle: '',
                    characterName: 'Hero',
                    classAndLevel: 'L5',
                    acLabel: 'AC',
                    initiativeLabel: 'Init',
                    speedLabel: 'Spd',
                    proficiencyBonusLabel: 'Prof',
                    hpLabel: 'HP',
                    tempHpLabel: 'Temp',
                    deathSavesLabel: 'Saves',
                    spellSlotsHeading: 'Slots',
                    skillsHeading: 'Skills',
                    rollD20Btn: 'd20',
                    abilities: [],
                    skills: [],
                  }}
                />
                <CharacterSheetPf2e
                  labels={{
                    title: 'PF2e',
                    characterName: 'Hero',
                    ancestryAndClass: 'Fighter',
                    actionsHeading: 'Actions',
                    reactionLabel: 'Reaction',
                    heroPointsLabel: 'Hero',
                    focusPointsLabel: 'Focus',
                    shieldHpLabel: 'Shield',
                    conditionsHeading: 'Conditions',
                    proficienciesHeading: 'Prof',
                    resetTurnBtn: 'Reset',
                    conditions: [],
                    proficiencies: [],
                  }}
                />
                <CharacterSheetCoc
                  labels={{
                    title: 'CoC',
                    investigatorName: 'Investigator',
                    occupation: 'Scholar',
                    sanityLabel: 'SAN',
                    luckLabel: 'Luck',
                    hpLabel: 'HP',
                    mpLabel: 'MP',
                    majorWoundBadge: 'Wound',
                    madnessBadge: 'Madness',
                    colSkill: 'Skill',
                    colRegular: 'Reg',
                    colHard: 'Hard',
                    colExtreme: 'Ext',
                    rollD100Btn: 'd100',
                    skills: [],
                  }}
                />
                <CharacterSheetDsa
                  labels={{
                    title: 'DSA',
                    heroName: 'Alrik',
                    profession: 'Mage',
                    lepLabel: 'LeP',
                    aspLabel: 'AsP',
                    kapLabel: 'KaP',
                    schipLabel: 'Schip',
                    painLevelLabel: 'Pain',
                    talentsHeading: 'Talents',
                    roll3d20Btn: '3d20',
                    attributes: [],
                    talents: [],
                  }}
                />
                <CharacterSheetCyberpunk
                  labels={{
                    title: 'Cyberpunk',
                    handleAndRole: 'Solo',
                    edgeOrLuckLabel: 'Edge',
                    essenceOrHumanityLabel: 'Essence',
                    initiativeLabel: 'Init',
                    ammoOrRamLabel: 'Ammo',
                    physicalMonitorHeading: 'Physical',
                    stunMonitorHeading: 'Stun',
                    woundPenaltyLabel: 'Penalty',
                    cyberwareHeading: 'Cyberware',
                    cyberwareList: [],
                  }}
                />
                <TcgAccountHubView
                  savedDecks={[]}
                  buildNewDeckHref={() => '#'}
                  buildEditDeckHref={() => '#'}
                  labels={{
                    eyebrow: '',
                    title: '',
                    subtitle: '',
                    newDeckTileLabel: '',
                    newDeckTileHint: '',
                    deleteDeckBtn: '',
                    decksCountUnit: '',
                    cardsCountUnit: '',
                    legalBadge: '',
                    illegalBadge: '',
                    formats: {},
                  }}
                />
                <RpgAccountHubView
                  characters={[]}
                  builderBasePath="/de/rpg-builder"
                  labels={{
                    eyebrow: 'RPG',
                    title: 'RPG Vault',
                    subtitle: '',
                    charactersCountSuffix: 'Characters',
                    newCharacterTileTitle: 'New Character',
                    newCharacterTileSubtitle: '',
                    openCharacterBtn: 'Open',
                    deleteCharacterBtn: 'Delete',
                    levelPrefix: 'Lv.',
                    hpLabel: 'HP',
                    emptyHint: '',
                    backToRpgHub: 'Back',
                  }}
                />
                <RpgCharacterStudio
                  savedCharacters={[]}
                  labels={{
                    eyebrow: 'RPG',
                    title: 'RPG Studio',
                    subtitle: '',
                    characterNamePlaceholder: '',
                    classPlaceholder: '',
                    originPlaceholder: '',
                    levelLabel: 'Lv.',
                    saveBtn: 'Save',
                    savingBtn: 'Saving',
                    savedToast: '',
                    saveErrorToast: '',
                    deletedToast: '',
                    newCharacterBtn: 'New',
                    deleteCharacterBtn: 'Delete',
                    characterMenuTitle: 'Menu',
                    savedCharactersLabel: '',
                    savedCharactersPlaceholder: '',
                    systemLabel: '',
                    hpLabel: 'HP',
                    defenseLabel: 'AC',
                    attributesHeading: 'Attributes',
                    clickToRollHint: '',
                    tabSkills: 'Skills',
                    tabAttacks: 'Attacks',
                    tabAbilities: 'Abilities',
                    tabInventory: 'Inventory',
                    addSkillBtn: 'Add',
                    addAttackBtn: 'Add',
                    addAbilityBtn: 'Add',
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
                    rollAttackBtn: 'Attack',
                    rollDamageBtn: 'Damage',
                    diceTrayTitle: 'Dice Tray',
                    diceModeNormal: 'Normal',
                    diceModeAdv: 'Adv',
                    diceModeDis: 'Dis',
                    targetDcLabel: 'DC',
                    clearLogBtn: 'Clear',
                    emptyRollLog: '',
                    outcomeLabels: {
                      crit_success: 'Crit',
                      extreme_success: 'Extreme',
                      hard_success: 'Hard',
                      success: 'Success',
                      failure: 'Fail',
                      crit_failure: 'Fumble',
                      neutral: 'Roll',
                    },
                  }}
                />
                <RpgGmScreenPanel
                  campaignSystem="D&D 5e"
                  participants={[]}
                  canManage
                  isParticipant={false}
                />
                <WargamingAccountHubView
                  rosters={[]}
                  labels={{
                    eyebrow: 'WARGAMING',
                    title: 'Army Lists',
                    subtitle: '',
                    allSystemsTab: 'All Systems',
                    otherSystemsTab: 'Other',
                    uploadTileTitle: 'Upload NewRecruit JSON',
                    uploadTileSubtitle: '',
                    uploadingLabel: 'Uploading...',
                    uploadSuccessToast: '',
                    uploadErrorToast: '',
                    deleteRosterBtn: 'Delete',
                    deletedToast: '',
                    pointsUnit: 'pts',
                    emptyHint: '',
                    viewerModalTitle: 'Army Roster',
                    viewerLoadingLabel: 'Loading...',
                  }}
                />
                <NecromundaCompanionStudio
                  savedGangs={[]}
                  labels={{
                    eyebrow: 'NECROMUNDA',
                    title: 'Necromunda Gang Companion',
                    gangNamePlaceholder: 'Gang Name',
                    houseLabel: 'House',
                    ratingLabel: 'Rating',
                    wealthLabel: 'Wealth',
                    creditsLabel: 'Credits',
                    reputationLabel: 'Rep',
                    saveBtn: 'Save',
                    savingBtn: 'Saving...',
                    savedToast: 'Saved',
                    saveErrorToast: 'Error',
                    deletedToast: 'Deleted',
                    gangMenuTitle: 'Gang Menu',
                    savedGangsLabel: 'Saved Gangs',
                    savedGangsPlaceholder: 'Load...',
                    newGangBtn: 'New Gang',
                    deleteGangBtn: 'Delete',
                    postBattleXpAllBtn: '+1 XP All',
                    recoverAllBtn: 'Recover All',
                    tabFighters: 'Fighters',
                    tabVault: 'Vault',
                    tabTerritories: 'Territories',
                    tabBattleLog: 'Battles',
                    addFighterBtn: 'Recruit',
                    fighterNamePlaceholder: 'Fighter Name',
                    fighterCostLabel: 'Cost',
                    xpLabel: 'XP',
                    spendXpBtn: 'Advance',
                    advancementPlaceholder: 'Advancement...',
                    injuriesHeading: 'Lasting Injuries',
                    rollInjuryBtn: 'Roll D66',
                    noInjuriesLabel: 'None',
                    weaponsLabel: 'Weapons',
                    skillsLabel: 'Skills',
                    addGearPlaceholder: 'Add weapon...',
                    vaultHeading: 'Gang Vault',
                    vaultValueLabel: 'Stash Value',
                    vaultItemNamePlaceholder: 'Item...',
                    addVaultItemBtn: 'Add',
                    territoriesHeading: 'Territories',
                    collectIncomeBtn: 'Collect',
                    territoryNamePlaceholder: 'Territory',
                    territoryBoonPlaceholder: 'Boon',
                    addTerritoryBtn: 'Add',
                    battleLogHeading: 'Battle Log',
                    opponentPlaceholder: 'Opponent',
                    scenarioPlaceholder: 'Scenario',
                    logBattleBtn: 'Log Battle',
                    notesLabel: 'Notes',
                    notesPlaceholder: 'Notes...',
                    statusLabels: { Active: 'Active', 'In Recovery': 'Recovery', Captured: 'Captured', Dead: 'Dead' },
                    outcomeLabels: { Win: 'Win', Loss: 'Loss', Draw: 'Draw' },
                  }}
                />
                <NecromundaCampaignRosterPanel participants={[]} isParticipant={false} />
                <CampaignJournalPanel
                  campaignName="Underhive Dominion"
                  currentChapter={1}
                  entries={[]}
                  canManage
                  isParticipant
                />
                <NotFoundView
                  homeHref="/de"
                  secondaryHref="/de/players"
                  labels={{
                    eyebrow: 'FEHLER 404 • KRITISCHER PATZER',
                    title: 'NATÜRLICHE 1 — SEITE NICHT GEFUNDEN',
                    subtitle: 'Dieser Spieltisch ist vom Brett gerollt.',
                    homeBtn: 'Zur Startseite',
                    secondaryBtn: 'Für Spieler',
                    rerollBtn: 'W20 neu würfeln',
                    critFailMsg: 'Natürliche 1 — Kritischer Patzer!',
                    critSuccessMsg: 'Natürliche 20! Immer noch 404, aber starker Wurf!',
                    normalRollPrefix: 'Gewürfelt',
                  }}
                />
              </>
            )}
            <CompanionPreviewStudio
              tcgSources={[
                {
                  id: 'scryfall',
                  system: 'Magic: The Gathering',
                  provider: 'Scryfall REST API',
                  endpoint: 'https://api.scryfall.com/cards/search',
                  docs_url: 'https://scryfall.com/docs/api',
                  auth_required: false,
                  status: 'active',
                },
                {
                  id: 'ygoprodeck',
                  system: 'Yu-Gi-Oh!',
                  provider: 'YGOPRODeck API v7',
                  endpoint: 'https://db.ygoprodeck.com/api/v7/cardinfo.php',
                  docs_url: 'https://ygoprodeck.com/api-guide/',
                  auth_required: false,
                  status: 'active',
                },
                {
                  id: 'tcgdex',
                  system: 'Pokémon TCG',
                  provider: 'TCGdex Open API v2',
                  endpoint: 'https://api.tcgdex.net/v2/en/cards',
                  docs_url: 'https://tcgdex.dev/',
                  auth_required: false,
                  status: 'active',
                },
              ]}
              tcgCards={[
                {
                  id: 'ygo-1',
                  system: 'Yu-Gi-Oh!',
                  name: 'Blue-Eyes White Dragon',
                  type_line: 'Dragon / Normal',
                  cost: 'Level 8 • LIGHT',
                  stats: 'ATK 3000 / DEF 2500',
                  oracle_text: 'This legendary dragon is a powerful engine of destruction.',
                  set_name: 'LOB',
                  rarity: 'Ultra Rare',
                  source_name: 'YGOPRODeck',
                },
              ]}
              tcgSelectedSystem="Yu-Gi-Oh!"
              tcgSearchQuery=""
              onTcgSystemChange={() => {}}
              onTcgSearchQueryChange={() => {}}
              onTcgSearchSubmit={() => {}}
              labels={{
                title: 'Battle Companions & Character Sheets',
                subtitle: 'Interactive preview across Wargaming, TCG, and RPG systems.',
                viewportDesktop: 'Desktop (100%)',
                viewportTablet: 'Tablet (768px)',
                viewportMobile: 'Mobile (390px)',
                tabWargaming: 'Wargaming',
                tabTcg: 'TCG & Database',
                tabRpg: 'RPG Sheets',
                selectTemplateLabel: 'Template',
                wargaming40kOption: 'Warhammer 40k',
                wargamingAosOption: 'Age of Sigmar (4e)',
                wargamingClassicOption: 'Horus Heresy (30k) & Old World',
                wargamingSkirmishOption: 'Kill Team & Skirmish',
                tcgMtgOption: 'Magic: The Gathering',
                tcgYugiohOption: 'Yu-Gi-Oh! (8000 LP)',
                tcgPokemonOption: 'Pokémon TCG',
                tcgLeaderOption: 'One Piece / Lorcana / FAB / SWU',
                tcgDatabaseOption: 'Live TCG Card Database',
                rpgDnd5eOption: 'D&D 5e',
                rpgPf2eOption: 'Pathfinder 2e',
                rpgCocOption: 'Call of Cthulhu 7e',
                rpgDsaOption: 'DSA 5',
                rpgCyberpunkOption: 'Shadowrun / Cyberpunk RED',
                aos: {
                  title: 'AGE OF SIGMAR (4E) BATTLE COMPANION',
                  subtitle: '5 Battle Rounds, Priority Roll, Command Points & Battle Tactics.',
                  roundLabel: 'Round',
                  priorityRollBtn: 'Roll Priority',
                  doubleTurnBadge: 'Double-Turn',
                  underdogBadge: 'Underdog (+1 CP)',
                  player1Label: 'Player 1',
                  player2Label: 'Player 2',
                  cpLabel: 'Command Points',
                  vpLabel: 'Victory Points',
                  tacticLabel: 'Battle Tactic',
                  tacticCompletedBtn: 'Score',
                  phasesHeading: 'Phase',
                  phases: ['Start', 'Hero', 'Movement', 'Shooting', 'Charge', 'Combat', 'End'],
                  tacticsOptions: ['Take the Flanks', 'Seize the Center'],
                  nextRoundBtn: 'Next Round',
                  resetBtn: 'Reset',
                },
                classicWargame: {
                  title: 'HORUS HERESY & OLD WORLD COMPANION',
                  subtitle: '6 Game Turns, Reactions & Army Morale.',
                  systemSelectLabel: 'System',
                  turnLabel: 'Turn',
                  nextTurnBtn: 'Next Turn',
                  phases: ['Strategy', 'Movement', 'Shooting', 'Assault'],
                  player1Label: 'Loyalist',
                  player2Label: 'Traitor',
                  primaryVpLabel: 'Primary VP',
                  secondaryVpLabel: 'Secondary VP',
                  reactionsLeftLabel: 'Reactions',
                  moraleIntegrityLabel: 'Morale',
                  slayWarlordBadge: 'Warlord',
                },
                skirmish: {
                  title: 'KILL TEAM & SKIRMISH COMPANION',
                  subtitle: '4 Turning Points & Alternating Activations.',
                  systemSelectLabel: 'System',
                  turningPointLabel: 'TP',
                  nextTurningPointBtn: 'Next TP',
                  critOpsVpLabel: 'Crit Ops',
                  tacOpsVpLabel: 'Tac Ops',
                  killOpsVpLabel: 'Kill Ops',
                  cpLabel: 'CP',
                  operativesHeading: 'Operatives',
                  orderEngage: 'Engage',
                  orderConceal: 'Conceal',
                  readyBadge: 'Ready',
                  expendedBadge: 'Expended',
                  activateBtn: 'Activate',
                  woundsLabel: 'W',
                  aplLabel: 'APL',
                },
                yugioh: {
                  title: 'YU-GI-OH! DUEL CALCULATOR (8000 LP)',
                  subtitle: 'Fast LP calculator, phases & RNG.',
                  turnLabel: 'Turn',
                  nextTurnBtn: 'Next Turn',
                  resetBtn: 'Reset',
                  duelist1Label: 'Duelist 1',
                  duelist2Label: 'Duelist 2',
                  lpLabel: 'LP',
                  halveBtn: '÷2',
                  countersLabel: 'Counters',
                  coinFlipBtn: 'Coin',
                  coinHeads: 'Heads',
                  coinTails: 'Tails',
                  diceRollBtn: 'D6',
                  phases: ['DP', 'SP', 'MP1', 'BP', 'MP2', 'EP'],
                },
                pokemon: {
                  title: 'POKÉMON TCG COMPANION',
                  subtitle: '6 Prize Cards & Active/Bench Damage.',
                  trainer1Label: 'Trainer 1',
                  trainer2Label: 'Trainer 2',
                  prizeCardsHeading: 'Prizes',
                  prizeCardLabel: 'Prize',
                  activeSlotLabel: 'Active Pokémon',
                  benchSlotLabel: 'Bench',
                  damageLabel: 'Damage',
                  koResetBtn: 'K.O.',
                  conditionPoisoned: 'Poisoned',
                  conditionBurned: 'Burned',
                  conditionAsleep: 'Asleep',
                  conditionParalyzed: 'Paralyzed',
                  vstarPowerAvailable: 'VSTAR Ready',
                  vstarPowerUsed: 'VSTAR Used',
                },
                leaderTcg: {
                  title: 'LEADER & HERO TCG COMPANION',
                  subtitle: 'One Piece, Lorcana, Flesh & Blood, Star Wars: Unlimited.',
                  systemSelectLabel: 'System',
                  player1Label: 'Player 1',
                  player2Label: 'Player 2',
                  lifeOrLoreLabel: 'Life / Lore',
                  resourcePoolLabel: 'Resources',
                  activeResourcesLabel: 'DON!! / Ink',
                  powerBoostLabel: 'Boost',
                  refreshResourcesBtn: 'Ready All',
                },
                tcgDatabase: {
                  title: 'TCG CARD DATA SOURCES',
                  subtitle: 'Scryfall, YGOPRODeck, TCGdex, OPTCG, Lorcast, Fab Cube, SWU-DB.',
                  sourcesHeading: 'Sources',
                  systemLabel: 'System',
                  searchPlaceholder: 'Search card...',
                  searchBtn: 'Search',
                  liveModeBadge: 'Live API',
                  curatedModeBadge: 'Catalog',
                  emptyResult: 'No cards.',
                  docsLinkLabel: 'Docs',
                },
                dnd5e: {
                  title: 'D&D 5E CHARACTER SHEET',
                  subtitle: 'Abilities, Skills & Spell Slots.',
                  characterName: 'Seraphina Vale',
                  classAndLevel: 'Paladin 5',
                  acLabel: 'AC',
                  initiativeLabel: 'Init',
                  speedLabel: 'Speed',
                  proficiencyBonusLabel: 'Prof',
                  hpLabel: 'HP',
                  tempHpLabel: 'Temp',
                  deathSavesLabel: 'Saves',
                  spellSlotsHeading: 'Spell Slots',
                  skillsHeading: 'Skills',
                  rollD20Btn: 'Roll d20',
                  abilities: [
                    { key: 'str', label: 'STR', score: 18 },
                    { key: 'dex', label: 'DEX', score: 12 },
                    { key: 'con', label: 'CON', score: 16 },
                    { key: 'int', label: 'INT', score: 10 },
                    { key: 'wis', label: 'WIS', score: 13 },
                    { key: 'cha', label: 'CHA', score: 16 },
                  ],
                  skills: [{ name: 'Athletics', ability: 'STR', bonus: '+7', proficient: true }],
                },
                pf2e: {
                  title: 'PATHFINDER 2E CHARACTER SHEET',
                  characterName: 'Korvus',
                  ancestryAndClass: 'Dwarf Fighter 4',
                  actionsHeading: '3-Action Economy',
                  reactionLabel: 'Reaction',
                  heroPointsLabel: 'Hero Points',
                  focusPointsLabel: 'Focus Points',
                  shieldHpLabel: 'Shield HP',
                  conditionsHeading: 'Conditions',
                  proficienciesHeading: 'Proficiencies',
                  resetTurnBtn: 'New Turn',
                  conditions: [{ name: 'Frightened', value: 1 }],
                  proficiencies: [{ name: 'Martial Weapons', rank: 'E', bonus: '+13' }],
                },
                coc: {
                  title: 'CALL OF CTHULHU 7E SHEET',
                  investigatorName: 'Dr. Blackwood',
                  occupation: 'Antiquarian',
                  sanityLabel: 'SAN',
                  luckLabel: 'Luck',
                  hpLabel: 'HP',
                  mpLabel: 'MP',
                  majorWoundBadge: 'Major Wound',
                  madnessBadge: 'Madness',
                  colSkill: 'Skill',
                  colRegular: 'Regular',
                  colHard: 'Hard',
                  colExtreme: 'Extreme',
                  rollD100Btn: 'd100',
                  skills: [{ name: 'Library Use', value: 75 }],
                },
                dsa: {
                  title: 'DSA 5 HERO SHEET',
                  heroName: 'Alrik',
                  profession: 'Guild Mage',
                  lepLabel: 'LeP',
                  aspLabel: 'AsP',
                  kapLabel: 'KaP',
                  schipLabel: 'Schip',
                  painLevelLabel: 'Pain',
                  talentsHeading: 'Talents (3d20)',
                  roll3d20Btn: '3d20',
                  attributes: [{ key: 'MU', value: 14 }],
                  talents: [{ name: 'Willpower', checks: ['MU', 'IN', 'CH'], fw: 10 }],
                },
                cyberpunk: {
                  title: 'SHADOWRUN & CYBERPUNK SHEET',
                  handleAndRole: 'N3ON-VEX • Street Samurai',
                  edgeOrLuckLabel: 'Edge',
                  essenceOrHumanityLabel: 'Essence',
                  initiativeLabel: 'Initiative',
                  ammoOrRamLabel: 'Ammo',
                  physicalMonitorHeading: 'Physical Monitor',
                  stunMonitorHeading: 'Stun Monitor',
                  woundPenaltyLabel: 'Wound Penalty',
                  cyberwareHeading: 'Cyberware',
                  cyberwareList: ['Wired Reflexes 2'],
                },
              }}
            />

            <ClassTag
              name="<DashboardFeed />, <FeedTypeGraphic /> & <AnnouncementManager />"
              desc="Logged-in Command Feed aggregating connected store announcements, events, tournaments, and games, plus post-type HUD graphics and the reusable S3-image announcement composer."
            />
            <Group gap="md" wrap="wrap" mb="sm">
              <FeedTypeGraphic kind="global" />
              <FeedTypeGraphic kind="announcement" />
              <FeedTypeGraphic kind="event" />
              <FeedTypeGraphic kind="tournament" />
              <FeedTypeGraphic kind="campaign" />
              <FeedTypeGraphic kind="game" />
            </Group>
            <Grid gap="lg">
              <Grid.Col span={{ base: 12, lg: 7 }}>
                <DashboardFeed
                  locale="de"
                  connectedClubs={[
                    { id: 'c1', name: 'Iron Bastion Tabletop', slug: 'iron-bastion' },
                  ]}
                  items={[
                    {
                      id: 'announcement:demo-1',
                      kind: 'announcement',
                      is_global: true,
                      is_pinned: true,
                      title: 'Platform Update: Command Feed Live',
                      summary: 'Connected store updates, tournaments, and open games now appear in one chronological feed.',
                      timestamp: '2026-11-18T18:00:00Z',
                      author_name: 'SudoAdmin',
                    },
                    {
                      id: 'tournament:demo-2',
                      kind: 'tournament',
                      title: 'Autumn GT 2000pts',
                      summary: '3-round Swiss event with terrain packs provided.',
                      timestamp: '2026-11-22T09:00:00Z',
                      event_time: '2026-11-22T09:00:00Z',
                      club: { id: 'c1', name: 'Iron Bastion Tabletop', slug: 'iron-bastion' },
                      meta: { system: 'Warhammer 40k', participants_count: 14, max_players: 24 },
                      href_path: '/tournaments',
                    },
                  ]}
                  labels={{
                    title: 'COMMAND FEED',
                    subtitle: 'Connected store announcements, events, tournaments, and games.',
                    refresh: 'Refresh',
                    filterAll: 'All',
                    filterAnnouncements: 'Announcements',
                    filterEvents: 'Events',
                    filterTournaments: 'Tournaments',
                    filterGames: 'Games',
                    kindAnnouncement: 'Store Announcement',
                    kindGlobalAnnouncement: 'Platform News',
                    kindEvent: 'Event',
                    kindTournament: 'Tournament',
                    kindGame: 'Game',
                    pinnedBadge: 'Pinned',
                    connectedStoresLabel: 'CONNECTED STORES',
                    noConnectedStores: 'No stores connected yet.',
                    discoverLocationsCta: 'Explore locations',
                    emptyTitle: 'No feed entries',
                    emptySubtitle: 'Connect to a store to see updates.',
                    openDetails: 'View',
                    quickGames: 'Games',
                    quickTournaments: 'Tournaments',
                    quickLocations: 'Locations',
                    attendeesLabel: 'attending',
                    playersLabel: 'players',
                    pointsSuffix: 'pts',
                  }}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, lg: 5 }}>
                <AnnouncementManager
                  locale="de"
                  announcements={[
                    {
                      id: 'ann-demo-1',
                      title: 'New Terrain Tables Arrived',
                      body: 'Six new WTC-standard tables are now available for weekend bookings.',
                      is_pinned: true,
                      created_at: '2026-11-18T15:30:00Z',
                      author_name: 'Store Keymaster',
                    },
                  ]}
                  onCreate={async () => true}
                  onDelete={async () => {}}
                  labels={{
                    sectionTitle: 'NEW ANNOUNCEMENT',
                    sectionSubtitle: 'Supports optional S3 image attachment & feed pinning.',
                    titleLabel: 'Title',
                    titlePlaceholder: 'Announcement title',
                    bodyLabel: 'Message',
                    bodyPlaceholder: 'Write an update...',
                    imageLabel: 'Attach image (Optional)',
                    imagePlaceholder: 'PNG, JPG, WEBP or GIF',
                    clearImage: 'Remove image',
                    pinLabel: 'Pin to top of feed',
                    publishButton: 'Publish announcement',
                    listTitle: 'PUBLISHED ANNOUNCEMENTS',
                    emptyList: 'No announcements yet.',
                    pinnedBadge: 'Pinned',
                    deleteTooltip: 'Delete announcement',
                  }}
                />
              </Grid.Col>
            </Grid>
          </Stack>

          <Divider color="var(--gts-border-subtle)" />

          {/* SECTION 7 */}
          <Stack gap="md">
            <Title order={2} className="brand-logo">
              7. ARMY ROSTER & DATASHEETS
            </Title>
            <ClassTag
              name="<ArmyHeaderCard />, <ArmyRosterTable />, <ArmyUnitDatasheet />, <ArmyRulesGlossary />"
              desc="Theme-aware faction rosters, stat tables, and markdown-enabled rules."
            />

            <ArmyHeaderCard metadata={MOCK_ARMY_METADATA} />
            <ArmyRosterTable units={MOCK_ARMY_UNITS} />

            <Stack gap="xl">
              {MOCK_ARMY_UNITS.map((unit) => (
                <ArmyUnitDatasheet key={unit.id} unit={unit} />
              ))}
            </Stack>

            <ArmyRulesGlossary rules={MOCK_ARMY_RULES} />
          </Stack>

          <Divider color="var(--gts-border-subtle)" />

          {/* SECTION 8 */}
          <Stack gap="md">
            <Title order={2} className="brand-logo">
              8. TOURNAMENTS, LEADERBOARD & GALLERY
            </Title>

            <ClassTag
              name="<TournamentCard /> & <TournamentMatchupGraphic />"
              desc="Swiss tournament overview card with embedded slot/matchup matrix"
            />
            <TournamentCard
              tournament={MOCK_TOURNAMENT}
              isAuthenticated={true}
              isRegistered={false}
              onRegisterClick={() => {}}
              onUnregisterClick={() => {}}
              onViewDetails={() => {}}
            />

            <ClassTag
              name="<TournamentDetailView />"
              desc="Full tournament detail layout with scaling bracket/Swiss stage and ELO-sorted participant sidebar."
            />
            <TournamentDetailView
              tournament={{
                ...MOCK_TOURNAMENT,
                club: { id: 'c1', name: 'Iron Bastion Tabletop', slug: 'iron-bastion' },
                participants: (MOCK_TOURNAMENT.participants || []).map((p, i) => ({
                  ...p,
                  elo: 1680 - i * 45,
                })),
              }}
              locale="de"
              isAuthenticated={true}
              isRegistered={false}
              onRegisterClick={() => {}}
              onUnregisterClick={() => {}}
              labels={{
                backToTournaments: 'All tournaments',
                statusRegistration: 'REGISTRATION OPEN',
                statusInProgress: 'IN PROGRESS',
                statusCompleted: 'COMPLETED',
                koBracketBadge: 'KO BRACKET',
                swissSystemBadge: 'SWISS SYSTEM',
                venueOnline: 'ONLINE / REMOTE',
                venueInPerson: 'IN-PERSON',
                roundDurationLabel: 'Round duration',
                daysUnit: 'days',
                hoursUnit: 'hrs',
                asyncLabel: 'Async',
                liveLabel: 'Live',
                registerCta: 'REGISTER FOR TOURNAMENT',
                unregisterCta: 'UNREGISTER',
                fullCta: 'FULL',
                bracketSectionTitle: 'KO TOURNAMENT BRACKET',
                swissSectionTitle: 'SWISS ROUND TRACKER',
                standingsTitle: 'STANDINGS',
                playersSidebarTitle: 'PLAYERS',
                eloBadgeSuffix: 'ELO',
                noPlayersYet: 'No players registered yet.',
                roundPrefix: 'ROUND',
                roundSemifinals: 'SEMIFINALS',
                roundFinals: 'FINALS',
                swissPendingSuffix: 'SWISS',
                tbdLabel: 'TBD',
                byeLabel: 'BYE',
              }}
            />

            <ClassTag
              name="<CampaignCard /> & <CampaignDetailView />"
              desc="Narrative Wargaming & RPG campaign card and detail view with chapter progress, session log, and roster."
            />
            <CampaignCard
              campaign={{
                id: 'dev-camp-1',
                name: 'Pariah Nexus Crusade — Sector IX',
                system: 'Warhammer 40k',
                category: 'wargaming',
                campaign_type: 'Crusade',
                setting: 'Nephilim Sector',
                description: 'Story-driven narrative escalation campaign with persistent unit honours and relics.',
                is_virtual: false,
                max_players: 12,
                current_chapter: 2,
                total_chapters: 6,
                session_cadence: 'Bi-weekly',
                status: 'In Progress',
                start_date: '2026-11-28T14:00:00Z',
                participants_count: 8,
                club: { id: 'c1', name: 'Iron Bastion Tabletop', slug: 'iron-bastion' },
              }}
              locale="de"
              isAuthenticated={true}
              isParticipant={false}
              onJoinClick={() => {}}
              onLeaveClick={() => {}}
              onViewDetails={() => {}}
              labels={{
                statusRegistration: 'REGISTRATION OPEN',
                statusInProgress: 'IN PROGRESS',
                statusCompleted: 'COMPLETED',
                categoryWargaming: 'Wargaming',
                categoryRpg: 'RPG',
                venueOnline: 'ONLINE / VTT',
                venueInPerson: 'IN-PERSON',
                chapterProgress: 'CHAPTER {current} OF {total}',
                viewDetails: 'CHRONICLE & DETAILS',
                joinCta: 'JOIN CAMPAIGN',
                leaveCta: 'LEAVE',
                fullCta: 'FULL',
              }}
            />
            <CampaignDetailView
              campaign={{
                id: 'dev-camp-2',
                name: 'Curse of Strahd — Nebel über Barovia',
                system: 'Dungeons & Dragons 5e',
                category: 'rpg',
                campaign_type: 'Story Arc',
                setting: 'Barovia',
                description: 'Gothic horror narrative campaign set in the Demiplane of Dread.',
                is_virtual: false,
                max_players: 5,
                current_chapter: 3,
                total_chapters: 10,
                session_cadence: 'Weekly',
                status: 'In Progress',
                start_date: '2026-11-22T18:30:00Z',
                participants_count: 4,
                club: { id: 'c2', name: 'Dice Knights e.V.', slug: 'dice-knights' },
                participants: [
                  { id: 'p1', user_id: 'u1', display_name: 'LoreMasterTarik', role: 'GM', faction_or_character: 'Game Master' },
                  { id: 'p2', user_id: 'u2', display_name: 'NecronMira', role: 'Player', faction_or_character: 'Elara (Twilight Cleric)' },
                ],
                sessions: [
                  { id: 's1', chapter_number: 1, title: 'Das Todeshaus', summary: 'Die Gruppe betritt den Nebel und entdeckt das alte Herrenhaus.', status: 'Completed', scheduled_at: '2026-11-08T18:30:00Z' },
                  { id: 's2', chapter_number: 2, title: 'Taverne Blut der Rebe', summary: 'Erste Begegnung mit Ismark und Ireena in Barovia.', status: 'Scheduled', scheduled_at: '2026-11-29T18:30:00Z' },
                ],
              }}
              locale="de"
              isAuthenticated={true}
              isParticipant={true}
              onJoinClick={() => {}}
              onLeaveClick={() => {}}
              labels={{
                backToCampaigns: 'All campaigns',
                statusRegistration: 'REGISTRATION OPEN',
                statusInProgress: 'IN PROGRESS',
                statusCompleted: 'COMPLETED',
                categoryWargaming: 'Wargaming',
                categoryRpg: 'RPG',
                venueOnline: 'ONLINE / VTT',
                venueInPerson: 'IN-PERSON',
                chapterProgress: 'CHAPTER {current} OF {total}',
                joinCta: 'JOIN CAMPAIGN',
                leaveCta: 'LEAVE',
                fullCta: 'FULL',
                chaptersTitle: 'CHAPTERS & SESSIONS',
                chapterPrefix: 'CHAPTER',
                sessionScheduled: 'SCHEDULED',
                sessionCompleted: 'COMPLETED',
                noSessionsYet: 'No sessions scheduled yet.',
                rosterTitle: 'PARTICIPANTS',
                noPlayersYet: 'No participants joined yet.',
              }}
            />

            <ClassTag
              name="<CampaignManager />"
              desc="Store & Club Editor module to create, progress, log sessions for, and delete narrative campaigns."
            />
            <CampaignManager
              campaigns={[
                {
                  id: 'dev-camp-mgr-1',
                  name: 'Pariah Nexus Crusade — Sector IX',
                  system: 'Warhammer 40k',
                  category: 'wargaming',
                  campaign_type: 'Crusade',
                  setting: 'Nephilim Sector',
                  description: 'Narrative escalation campaign with persistent unit honours.',
                  is_virtual: false,
                  max_players: 12,
                  current_chapter: 2,
                  total_chapters: 6,
                  session_cadence: 'Bi-weekly',
                  status: 'In Progress',
                  start_date: '2026-11-28T14:00:00Z',
                  participants_count: 8,
                },
              ]}
              onCreate={() => true}
              onUpdateStatus={() => {}}
              onAdvanceChapter={() => {}}
              onAddSession={() => true}
              onDelete={() => {}}
              labels={{
                formTitle: 'CREATE NEW CAMPAIGN',
                formSubtitle: 'For narrative wargaming campaigns or ongoing RPG tables.',
                nameLabel: 'Campaign name',
                namePlaceholder: 'e.g. Pariah Nexus Crusade',
                categoryLabel: 'Category',
                categoryWargaming: 'Wargaming',
                categoryRpg: 'RPG',
                systemLabel: 'Game system',
                systemPlaceholder: 'e.g. Warhammer 40k',
                typeLabel: 'Format / Type',
                typePlaceholder: 'e.g. Crusade, Story Arc',
                settingLabel: 'Setting',
                settingPlaceholder: 'e.g. Nephilim Sector',
                cadenceLabel: 'Session cadence',
                cadencePlaceholder: 'e.g. Bi-weekly',
                maxPlayersLabel: 'Max players',
                totalChaptersLabel: 'Planned chapters',
                startDateLabel: 'Start date',
                descriptionLabel: 'Description',
                descriptionPlaceholder: 'Story & house rules...',
                createButton: 'Create campaign',
                listTitle: 'STORE CAMPAIGNS',
                emptyList: 'No campaigns created yet.',
                statusRegistration: 'REGISTRATION OPEN',
                statusInProgress: 'IN PROGRESS',
                statusCompleted: 'COMPLETED',
                chapterProgress: 'CHAPTER {current} OF {total}',
                advanceChapterCta: '+1 Chapter',
                addSessionCta: 'Add session',
                cancelCta: 'Cancel',
                sessionChapterLabel: 'Chapter #',
                sessionTitleLabel: 'Session title',
                sessionTitlePlaceholder: 'e.g. Chapter 3: The Breach',
                sessionSummaryLabel: 'Summary',
                sessionSummaryPlaceholder: 'Short recap...',
                sessionDateLabel: 'Date (optional)',
                saveSessionCta: 'Save session',
                deleteTooltip: 'Delete campaign',
              }}
            />

            <ClassTag
              name="<ShiftPlannerControls />"
              desc="Store custom role manager, reusable shift templates (Early/Late shift), and date-range bulk shift scheduler."
            />
            <ShiftPlannerControls
              staffRoles={['Keymaster', 'Register 1', 'Inventory', 'Tournament Organizer']}
              shiftTemplates={[
                { id: 't1', name: 'Frühschicht', start_time: '09:00', end_time: '14:00' },
                { id: 't2', name: 'Spätschicht', start_time: '14:00', end_time: '20:00' },
              ]}
              employeeOptions={[
                { value: 'e1', label: 'CommanderVex (Keymaster)' },
                { value: 'e2', label: 'ManaWeaver (Register 1)' },
              ]}
              onSaveRoles={() => {}}
              onSaveTemplates={() => {}}
              onBulkCreateShifts={() => true}
              labels={{
                rolesTitle: 'STORE ROLES',
                rolesSubtitle: 'Define custom role labels for your staff.',
                rolePlaceholder: 'e.g. Register 1, Inventory...',
                addRoleCta: 'Add role',
                removeRoleTooltip: 'Remove role',
                templatesTitle: 'SHIFT TEMPLATES',
                templatesSubtitle: 'Reusable shift presets with fixed hours.',
                templateNameLabel: 'Shift name',
                templateNamePlaceholder: 'e.g. Early Shift, Late Shift',
                startTimeLabel: 'From',
                endTimeLabel: 'To',
                addTemplateCta: 'Save template',
                removeTemplateTooltip: 'Delete template',
                schedulerTitle: 'ASSIGN SHIFTS BY DATE RANGE',
                schedulerSubtitle: 'Assign a preset across a date range and selected weekdays.',
                employeeLabel: 'Employee',
                employeePlaceholder: 'Select employee...',
                templateSelectLabel: 'Shift template',
                templateSelectPlaceholder: 'Select preset',
                dateFromLabel: 'From date',
                dateToLabel: 'To date',
                weekdaysLabel: 'Weekdays',
                weekdayShortLabels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                noteLabel: 'Note',
                notePlaceholder: 'e.g. Early Shift — Register 1',
                assignShiftsCta: 'Assign shifts',
              }}
            />

            <ClassTag
              name="<AdminStatsView /> & <AdminTrialLicenseManager />"
              desc="Sudo Admin platform statistics dashboard and time-limited trial license generator."
            />
            <AdminStatsView
              stats={{
                users_total: 412,
                admins_count: 3,
                clubs_total: 24,
                stores_count: 15,
                clubs_only_count: 9,
                tables_total: 148,
                games_total: 318,
                games_open: 27,
                tournaments_total: 42,
                tournaments_active: 9,
                campaigns_total: 16,
                campaigns_active: 11,
                events_total: 58,
                announcements_total: 31,
                licenses_total: 26,
                licenses_active: 22,
                licenses_trial_active: 5,
                recent_users_30d: 48,
                recent_clubs_30d: 4,
                recent_games_30d: 79,
                recent_tournaments_30d: 12,
                clubs_by_tier: [
                  { tier: 'tier_1', label: 'Outpost', count: 9 },
                  { tier: 'tier_2', label: 'Stronghold', count: 7 },
                  { tier: 'tier_3', label: 'Citadel', count: 6 },
                  { tier: 'tier_4', label: 'Fortress of Terra', count: 2 },
                ],
                licenses_by_tier: [
                  { tier: 'tier_1', label: 'Outpost', count: 9 },
                  { tier: 'tier_2', label: 'Stronghold', count: 8 },
                  { tier: 'tier_3', label: 'Citadel', count: 6 },
                  { tier: 'tier_4', label: 'Fortress of Terra', count: 3 },
                ],
              }}
              labels={{
                usersTitle: 'Users',
                adminsSub: 'AppAdmins',
                clubsTitle: 'Stores & Clubs',
                storesClubsSub: 'Stores / Clubs',
                licensesTitle: 'Active Licenses',
                trialsSub: 'active trials',
                gamesTitle: 'Pickup Games',
                openSub: 'open',
                tournamentsTitle: 'Tournaments',
                activeSub: 'active',
                campaignsTitle: 'Campaigns',
                tablesTitle: 'Gaming Tables',
                eventsAnnouncementsTitle: 'Events & News',
                growthTitle: 'GROWTH & ACTIVITY',
                last30DaysBadge: 'LAST 30 DAYS',
                newUsers: 'New Users',
                newClubs: 'New Stores / Clubs',
                newGames: 'Pickup Games',
                newTournaments: 'Tournaments',
                clubsByTierTitle: 'CLUBS & STORES BY TIER',
                licensesByTierTitle: 'LICENSES BY TIER',
              }}
            />
            <AdminTrialLicenseManager
              locale="de"
              licenses={[
                {
                  id: 'lic-dev-1',
                  owner_id: 'u1',
                  owner_name: 'IronBastionOwner',
                  owner_email: 'owner@ironbastion.de',
                  tier: 'tier_3',
                  tier_label: 'Citadel',
                  status: 'active',
                  is_trial: true,
                  trial_note: 'SPIEL Essen 30-day partner trial',
                  is_expired: false,
                  days_remaining: 24,
                  valid_until: '2026-12-13T12:00:00Z',
                  clubs: [{ id: 'c1', name: 'Iron Bastion Tabletop', slug: 'iron-bastion' }],
                },
              ]}
              userOptions={[{ value: 'u1', label: 'IronBastionOwner (owner@ironbastion.de)' }]}
              clubOptions={[{ value: 'c1', label: 'Iron Bastion Tabletop' }]}
              tierOptions={[
                { value: 'tier_1', label: 'Outpost (tier_1)' },
                { value: 'tier_2', label: 'Stronghold (tier_2)' },
                { value: 'tier_3', label: 'Citadel (tier_3)' },
                { value: 'tier_4', label: 'Fortress of Terra (tier_4)' },
              ]}
              onGenerateTrial={() => true}
              onUpdateStatus={() => {}}
              onExtendLicense={() => {}}
              onDeleteLicense={() => {}}
              labels={{
                generatorTitle: 'GENERATE TRIAL LICENSE',
                generatorSubtitle: 'Mirrors the full feature set of the selected tier for a custom timespan.',
                ownerLabel: 'User (License owner)',
                ownerPlaceholder: 'Select user...',
                tierLabel: 'Feature Set (Tier)',
                durationLabel: 'Duration (days)',
                clubOptionalLabel: 'Bind to club / store (optional)',
                clubOptionalPlaceholder: 'No club',
                noteLabel: 'Internal note (optional)',
                notePlaceholder: 'e.g. Partner demo...',
                generateButton: 'Generate trial license',
                listTitle: 'ALL LICENSES',
                filterAll: 'All',
                filterTrials: 'Trials',
                filterPaid: 'Standard',
                colOwner: 'Owner',
                colFeatureSet: 'Feature Set',
                colClubs: 'Bound Clubs',
                colValidity: 'Validity',
                colStatus: 'Status',
                colActions: 'Actions',
                trialBadge: 'TRIAL',
                paidBadge: 'LICENSE',
                expiredBadge: 'EXPIRED',
                daysLeftSuffix: 'days left',
                unlimitedLabel: 'Unlimited',
                noClubsBound: 'Unassigned',
                extend14Tooltip: 'Extend by 14 days',
                deleteTooltip: 'Delete license',
                emptyList: 'No licenses found.',
                statusActive: 'Active',
                statusCanceled: 'Canceled',
                statusExpired: 'Expired',
              }}
            />

            <ClassTag
              name="<TournamentStandingsTable />"
              desc="Extracted from TournamentDetailView.tsx"
            />
            <TournamentStandingsTable standings={MOCK_STANDINGS} />

            <ClassTag
              name="<LeaderboardTable /> & <PodiumIcons />"
              desc="Multi-system ELO & Podium Leaderboard"
            />
            <LeaderboardTable data={MOCK_LEADERBOARD} />

            <ClassTag
              name="<GalleryShowcase />"
              desc="Auto-rotating arena gallery with clickable upcoming thumbnails"
            />
            <GalleryShowcase images={MOCK_GALLERY_IMAGES} />
          </Stack>

          <Divider color="var(--gts-border-subtle)" />

          {/* SECTION 9 */}
          <Stack gap="md">
            <Title order={2} className="brand-logo">
              9. WARHAMMER 40,000 IN-GAME BATTLE COMPANION
            </Title>
            <ClassTag
              name="<BattleCompanion40k />"
              desc="Live CP/VP ledger, WTC 20-0 matrix, phase stepper, chess clock, wound/battle-shock tracker & dual datasheet inspector"
            />
            <BattleCompanion40k
              playerArmy={{
                playerName: 'TechPriest_Frederic',
                metadata: MOCK_ARMY_METADATA,
                units: MOCK_ARMY_UNITS,
              }}
              opponentArmy={{
                playerName: 'Warsmith_Basti',
                metadata: MOCK_OPPONENT_METADATA,
                units: MOCK_OPPONENT_UNITS,
              }}
            />
          </Stack>

          <Divider color="var(--gts-border-subtle)" />

          {/* SECTION 10 */}
          <Stack gap="md">
            <Group justify="space-between" align="center" wrap="wrap">
              <Title order={2} className="brand-logo">
                10. CLUB FLOOR & TACTICAL TABLE TELEMETRY
              </Title>
              <Badge variant="outline" className="brand-logo gts-price-badge">
                CLICK ANY TABLE TO TOGGLE FREE / OCCUPIED
              </Badge>
            </Group>

            <ClassTag
              name="<TacticalTableGrid /> & <TacticalTableGraphic />"
              desc="Wargaming (60x44 battlemat + radar sweep) & Card/Boardgame pods with live Date countdown"
            />

            <TacticalTableGrid
              tables={arenaTables}
              onSelectTable={handleToggleTableStatus}
            />
          </Stack>

          <Divider color="var(--gts-border-subtle)" />

          {/* SECTION 11 */}
          <Stack gap="md">
            <Group justify="space-between" align="center" wrap="wrap">
              <Title order={2} className="brand-logo">
                11. K.O. TOURNAMENT BRACKET GRAPHIC
              </Title>
              <Badge variant="outline" className="brand-logo gts-price-badge">
                HORIZONTAL SCROLL ENABLED
              </Badge>
            </Group>

            <ClassTag
              name="<TournamentBracketGraphic />"
              desc="Dynamic flex-based data tree with active pulse states, TBD tracking, and Framer Motion stagger."
            />

            <Paper p="md" radius="md" className="gts-section-paper">
              <TournamentBracketGraphic rounds={MOCK_BRACKET_DATA} />
            </Paper>
          </Stack>
        </Stack>

            {/* ================================================================
              12. SWISS PAIRING TOURNAMENT TRACK
             ================================================================ */}
          <Divider color="var(--gts-border-subtle)" />

          <Stack gap="md">
            <Group justify="space-between" align="center" wrap="wrap">
              <Title order={2} className="brand-logo">
                12. SWISS SYSTEM TRACK GRAPHIC
              </Title>
              <Badge variant="outline" className="brand-logo gts-price-badge">
                HORIZONTAL SCROLL ENABLED
              </Badge>
            </Group>

            <ClassTag
              name="<SwissTournamentGraphic />"
              desc="Parallel pairing tracks handling Byes, table numbers, running win/loss records, and pending pair states."
            />

            <SwissTournamentGraphic rounds={MOCK_SWISS_DATA} />
          </Stack>

          {/* ================================================================
              13. HEADERS, NAVIGATION BARS, BRAND HEADER & FOOTER
             ================================================================ */}
          <Divider color="var(--gts-border-subtle)" />

          <Stack gap="md">
            <Title order={2} className="brand-logo">
              13. HEADERS, NAVIGATION BARS, BRAND HEADER &amp; FOOTER
            </Title>

            <ClassTag
              name="<AppHeader /> (.gts-app-header)"
              desc="Main application navigation bar with multi-club switcher dropdown & admin state"
            />
            <Box className="gts-dev-header-frame">
              <AppHeader
                locale={locale}
                isAuthenticated={true}
                isAdmin={true}
                clubRoles={[
                  {
                    club_id: 'club-1',
                    club_name: 'Forge World Stuttgart',
                    club_slug: 'forge-stuttgart',
                    tier: 'tier_3',
                    is_owner: true,
                    is_keymaster: true,
                    role_title: 'Owner',
                  },
                ]}
                onOpenLogin={() => setLoginOpen(true)}
                onLogout={() => {}}
              />
            </Box>

            <ClassTag
              name="<LandingNavbar /> (.gts-landing-navbar)"
              desc="Marketing site top navbar with language switcher, theme toggle & demo CTA"
            />
            <Box className="gts-dev-fixed-frame">
              <LandingNavbar />
            </Box>

            <ClassTag
              name="<SimpleHeader /> (.gts-simple-header)"
              desc="Compact branded back-to-home header for subpages"
            />
            <Box className="gts-dev-header-frame">
              <SimpleHeader href={`/${locale}`} />
            </Box>

            <Paper p="xl" radius="md" className="gts-section-paper">
              <ClassTag
                name="<BrandHeader />"
                desc="Scroll-linked metallic shimmer logo & hero title"
              />
              <BrandHeader />
            </Paper>

            <ClassTag name="<Footer /> (.gts-footer)" desc="Global application & landing footer" />
            <Footer
              imprintHref={`/${locale}/imprint`}
              privacyHref={`/${locale}/privacy`}
              termsHref={`/${locale}/terms`}
            />
          </Stack>

          {/* ================================================================
              14. SIDEBAR, ACCOUNT & CLUB MANAGEMENT SHELLS
             ================================================================ */}
          <Divider color="var(--gts-border-subtle)" />

          <Stack gap="md">
            <Title order={2} className="brand-logo">
              14. APPLICATION SHELLS &amp; ACCOUNT PANELS
            </Title>

            <ClassTag
              name="<SidebarShell />"
              desc="Generic sidebar shell supporting navigation groups + custom filter sidebarContent (used by Games, Tournaments & Locations)"
            />
            <Box className="gts-dev-shell-frame">
              <SidebarShell
                title="LOCATIONS & FILTERS"
                mobileMenuLabel="Filter & Navigation"
                activePath={`/${locale}/dev`}
                summary={
                  <Paper p="sm" radius="md" withBorder className="gts-panel-summary">
                    <Text fw={700} size="sm" className="gts-text-heading">
                      12 Locations gefunden
                    </Text>
                    <Text size="xs" className="gts-text-muted">
                      Umkreis: 50 km • Wargaming &amp; TCG
                    </Text>
                  </Paper>
                }
                groups={[
                  {
                    key: 'nav',
                    items: [
                      {
                        key: 'open',
                        label: 'Offene Challenges',
                        href: `/${locale}/dev`,
                        exact: true,
                        icon: <IconRadar2 size={18} />,
                      },
                      {
                        key: 'tournaments',
                        label: 'Turnier-Übersicht',
                        href: '#tournaments',
                        icon: <IconTrophy size={18} />,
                      },
                    ],
                  },
                ]}
                sidebarContent={
                  <Stack gap="xs">
                    <Text className="gts-eyebrow">Kategorien</Text>
                    <Checkbox defaultChecked label="Wargaming" size="xs" />
                    <Checkbox defaultChecked label="Trading Card Games" size="xs" />
                    <Checkbox label="Rollenspiel (RPG)" size="xs" />
                    <Switch defaultChecked label="Jetzt geöffnet" size="xs" mt={4} />
                  </Stack>
                }
              >
                <AccountSectionOutline
                  badge="SIDEBAR CONTENT AREA"
                  title="MAIN WORKSPACE CANVAS"
                  subtitle="Content placed inside <SidebarShell /> adapts cleanly alongside desktop sticky navigation and mobile drawers."
                  cards={[
                    { badge: 'LIST ITEM', title: 'Forge World Stuttgart', description: '60×44" Tische & WTC Gelände verfügbar.' },
                    { badge: 'OPEN', title: 'Friday Night Magic Pod', description: '4 Commander Plätze frei ab 18:00 Uhr.' },
                  ]}
                />
              </SidebarShell>
            </Box>

            <ClassTag
              name="<AccountShell /> & <AccountSectionOutline />"
              desc="Player profile navigation sidebar with Discord verification & admin badge"
            />
            <Box className="gts-dev-shell-frame">
              <AccountShell
                locale={locale}
                activePath={`/${locale}/account`}
                user={MOCK_DEV_USER}
                onLogout={() => {}}
                labels={{
                  title: 'SPIELER ACCOUNT',
                  overview: 'Übersicht',
                  clubs: 'Meine Clubs & Stores',
                  tournaments: 'Turniere',
                  games: 'Spiele',
                  systems: 'Spielsysteme',
                  systemsWargaming: 'Wargaming',
                  systemsTcg: 'TCG',
                  systemsRpg: 'RPG',
                  settings: 'Einstellungen',
                  logout: 'Abmelden',
                  discordVerified: 'Verifiziert',
                  adminBadge: 'Admin',
                  mobileMenuButton: 'Account Menü',
                }}
              >
                <AccountSectionOutline
                  badge="PLAYER PROFILE"
                  title="COMMANDER OVERVIEW"
                  subtitle="Embedded preview of <AccountSectionOutline /> inside <AccountShell />."
                  cards={[
                    { badge: 'ELO 1640', title: 'Warhammer 40k', description: '12 Siege / 1 Niederlage' },
                    { badge: '3 CLUBS', title: 'Mitgliedschaften', description: 'Verknüpft mit lokalen Stores' },
                    { badge: 'ACTIVE', title: 'Laufende Turniere', description: 'Runde 2 Abgabefrist am Sonntag' },
                  ]}
                />
              </AccountShell>
            </Box>

            <ClassTag
              name="<AccountSettingsPanel />"
              desc="Full player profile editor, avatar upload, Discord OAuth linking & password reset panel"
            />
            <AccountSettingsPanel
              user={MOCK_DEV_USER}
              statusMessage={accountStatusMsg}
              onSaveProfile={async () => {
                setAccountStatusMsg({ type: 'success', text: 'Demo-Profil im Dev Sandbox-Modus gespeichert.' });
              }}
              onUploadAvatar={async (file) => {
                setAccountStatusMsg({ type: 'success', text: `Avatar-Datei "${file.name}" ausgewählt.` });
              }}
              onConnectDiscord={() => {
                setAccountStatusMsg({ type: 'success', text: 'Discord OAuth2 Verknüpfung ausgelöst.' });
              }}
              onSavePasswordMock={async () => {
                setAccountStatusMsg({ type: 'success', text: 'Passwort-Update simuliert.' });
              }}
              labels={{
                badge: 'PROFIL & KONTO',
                title: 'ACCOUNT EINSTELLUNGEN',
                subtitle: 'Verwalte deine Profildaten, deinen Avatar und deine Discord-Verknüpfung.',
                avatarBadge: 'AVATAR',
                avatarTitle: 'Profilbild',
                avatarDescription: 'PNG, JPG, WEBP oder GIF bis 5 MB (SeaweedFS S3 Storage).',
                avatarUploadBtn: 'Neues Bild hochladen',
                avatarHint: 'Empfohlen: quadratisches Format 256×256px.',
                profileBadge: 'IDENTITÄT',
                profileTitle: 'Spielerprofil',
                profileDescription: 'Diese Infos erscheinen auf deiner Mini-Profile-Card im Matchmaking.',
                usernameLabel: 'Benutzername',
                usernamePlaceholder: 'Kommandant',
                emailLabel: 'E-Mail',
                realNameLabel: 'Klarnamen (optional)',
                realNamePlaceholder: 'Max Mustermann',
                ageLabel: 'Alter',
                agePlaceholder: '29',
                cityLabel: 'Stadt / PLZ',
                cityPlaceholder: '70173 Stuttgart',
                cityHint: 'Hilft anderen Spielern bei lokalen Absprachen.',
                bioLabel: 'Kurzbeschreibung',
                bioPlaceholder: 'Armeen, Spielstil, bevorzugte Systeme...',
                bioHint: 'Maximal 300 Zeichen.',
                saveProfileBtn: 'Profil speichern',
                discordBadge: 'DISCORD',
                discordTitle: 'Discord Integration',
                discordDescription: 'Synchronisiere Turnier-Pings und Spiel-Webhooks.',
                discordConnectedBadge: 'Verbunden',
                discordNotConnectedBadge: 'Nicht verbunden',
                discordConnectedAs: 'Verknüpft als',
                discordConnectBtn: 'Mit Discord verknüpfen',
                discordResyncBtn: 'Discord-Profil neu synchronisieren',
                securityBadge: 'SICHERHEIT',
                securityTitle: 'Passwort ändern',
                securityDescription: 'Lokales Account-Passwort setzen oder aktualisieren.',
                securityMockBadge: 'DEV PREVIEW',
                currentPasswordLabel: 'Aktuelles Passwort',
                newPasswordLabel: 'Neues Passwort',
                confirmPasswordLabel: 'Passwort bestätigen',
                passwordMismatchError: 'Die neuen Passwörter stimmen nicht überein.',
                savePasswordBtn: 'Passwort speichern',
              }}
            />

            <ClassTag
              name="<ClubShell />"
              desc="Store & Club Management sidebar with multi-store switcher dropdown (Fortress of Terra)"
            />
            <Box className="gts-dev-shell-frame">
              <ClubShell
                locale={locale}
                activePath={`/${locale}/club`}
                club={MOCK_CLUB_SUMMARIES.find((c) => c.id === selectedClubId) ?? MOCK_CLUB_SUMMARIES[0]}
                clubs={MOCK_CLUB_SUMMARIES}
                onSelectClub={setSelectedClubId}
                onLogout={() => {}}
                labels={{
                  title: 'CLUB MANAGEMENT',
                  overview: 'Übersicht & Tische',
                  publicPage: 'Storefront Seite',
                  events: 'Events',
                  tournaments: 'Turniere',
                  pictures: 'Galerien',
                  banlist: 'Hausverbote',
                  employees: 'Mitarbeiter & Schichten',
                  licenses: 'Lizenzen & Abrechnung',
                  logout: 'Abmelden',
                  mobileMenuButton: 'Store Menü',
                  switchClubPlaceholder: 'Store wechseln',
                }}
              >
                <AccountSectionOutline
                  badge="STORE WORKBENCH"
                  title={MOCK_CLUB_SUMMARIES.find((c) => c.id === selectedClubId)?.name || 'Store Overview'}
                  subtitle="Switch stores via the <ClubShell /> dropdown to inspect multi-store host management."
                  cards={[
                    { badge: '12 TISCHE', title: 'Tisch-Inventar', description: 'Wargaming, TCG Pods & RPG Räume' },
                    { badge: 'LIVE', title: 'Reservierungen', description: 'Keymaster Freigabe-Warteschlange' },
                  ]}
                />
              </ClubShell>
            </Box>
          </Stack>

          {/* ================================================================
              15. MARKETING, SECTIONS & INTERACTIVE CONTAINERS
             ================================================================ */}
          <Divider color="var(--gts-border-subtle)" />

          <Stack gap="md">
            <Title order={2} className="brand-logo">
              15. MARKETING, SECTION LAYOUTS &amp; INTERACTIVE CONTAINERS
            </Title>

            <ClassTag
              name="<Section />"
              desc="Landing section wrapper in centered intro mode & split graphicSlot mode"
            />
            <Paper radius="md" className="gts-section-paper">
              <Section
                badge="CORE PLATFORM SECTION"
                title="MODULAR TOURNAMENT ENGINE"
                description="Demonstrating the split graphicSlot mode of <Section /> paired with a live progress graphic."
                graphicSlot={(p) => <HexTilePathGraphic progress={p} />}
              />
            </Paper>

            <ClassTag
              name="<PriceDetail />"
              desc="4-tier licensing cards with built-in Monthly/Yearly switch & fortification SVG graphics"
            />
            <Grid gap="lg">
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <PriceDetail
                  badge="VEREINE"
                  title="OUTPOST"
                  price="15 €"
                  period="/ Monat"
                  yearlyPrice="12,75 €"
                  yearlyPeriod="/ Monat"
                  description="Ideal für lokale Spielclubs & Community-Treffs."
                  features={['Bis zu 6 Spieltische', 'Max. 2 Turniere', '1 Bildergalerie']}
                  borderColor="#29d4ff"
                  ctaLabel="OUTPOST WÄHLEN"
                  ctaHref="#outpost"
                  graphic={<OutpostGraphic progress={progress} primaryColor="#29d4ff" accentColor="#8ae9ff" />}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <PriceDetail
                  badge="STORES"
                  title="STRONGHOLD"
                  price="49 €"
                  period="/ Monat"
                  yearlyPrice="41,65 €"
                  yearlyPeriod="/ Monat"
                  description="Für wachsende Hobby-Stores mit regelmäßigen Events."
                  features={['Bis zu 16 Spieltische', 'Max. 5 Turniere', '3 Bildergalerien']}
                  borderColor="#1864ff"
                  ctaLabel="STRONGHOLD WÄHLEN"
                  ctaHref="#stronghold"
                  graphic={<StrongholdGraphic progress={progress} primaryColor="#1864ff" accentColor="#29d4ff" />}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <PriceDetail
                  badge="PRO ARENA"
                  title="CITADEL"
                  price="79 €"
                  period="/ Monat"
                  yearlyPrice="67,15 €"
                  yearlyPeriod="/ Monat"
                  description="Vollautomatisches Storefront-, Schicht- & Turniersystem."
                  features={['Unbegrenzte Tische', 'Eigene Subdomain', 'Mitarbeiter-Schichtplaner']}
                  borderColor="#7c3aed"
                  ctaLabel="CITADEL WÄHLEN"
                  ctaHref="#citadel"
                  graphic={<CitadelGraphic progress={progress} primaryColor="#7c3aed" accentColor="#c084fc" />}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
                <PriceDetail
                  badge="MULTI-STORE HOST"
                  title="FORTRESS OF TERRA"
                  price="149 €"
                  period="/ Monat"
                  yearlyPrice="126,65 €"
                  yearlyPeriod="/ Monat"
                  description="Für Ladenketten & Großverbände inkl. 3 vollwertiger Stores."
                  features={['3 Stores inklusive', '+25 € je Zusatz-Store', '25 Bildergalerien']}
                  borderColor="#d97706"
                  ctaLabel="FORTRESS WÄHLEN"
                  ctaHref="#fortress"
                  graphic={<FortressOfTerraGraphic progress={progress} primaryColor="#d97706" accentColor="#fde047" />}
                />
              </Grid.Col>
            </Grid>

            <ClassTag
              name="<FeatureShowcaseCard />, <ContactForm />, <HeroDualCtas />, <AudienceSplitSection />, <OrganizersShowcaseView />, <PlayerHighlightsGrid /> & <PlayerFreePromiseBanner />"
              desc="Split mockup showcase card, Early Access / Founding Partner form, B2B/B2C Dual-Audience Split Section, B2B Organizers Showcase & Player Live Highlights Grid"
            />
            <FeatureShowcaseCard
              withContainer={false}
              badge="INTERACTIVE DEMO • 2027 COMPANION MODULE"
              title="DIGITAL MATCH HUD FOR 40K & MTG"
              description="Interactive CP/VP ledger, WTC differential calculator, chess clock, and BSData datasheet inspector directly on table tablets."
              href={`/${locale}/demo-40k`}
              linkLabel="Launch Interactive Demo"
              imageSrc={BCMockup}
              imageAlt="Battle Companion Preview"
              imageTag="INTERACTIVE DEMO"
            />
            <HeroDualCtas
              organizersHref={`/${locale}/organizers`}
              playersHref={`/${locale}/players`}
              demoHref={`/${locale}/demo-40k`}
              labels={{
                ctaOrganizers: 'For Stores, Clubs & TOs',
                ctaPlayers: 'For Players (Forever €0)',
                ctaDemo: 'Watch Live Demo',
                splitBadge: 'TWO SIDES • ONE ECOSYSTEM',
                splitTitle: 'HOW BOTH SIDES WIN',
                splitSubtitle: 'Connecting local venues and active players.',
                b2bBadge: 'B2B • STORES & CLUBS',
                b2bTitle: 'FOR STORES & CLUBS',
                b2bSubtitle: 'Venue floor, tables, tournaments & staff in one hub.',
                b2bBullet1: 'Custom Storefront (yourstore.gametablesync.com)',
                b2bBullet2: 'Table calendar with dimensions & blockers',
                b2bBullet3: 'Sync & Async tournament engine + Judge Desk',
                b2bBullet4: 'Staff & shift planner',
                b2bBenefitLabel: 'Your Benefit',
                b2bBenefitText: 'Less Discord & Excel chaos, fuller tables.',
                b2bCta: 'Explore Store & Club Features',
                b2cBadge: 'B2C • PLAYER HUB',
                b2cFreeTag: 'FOREVER €0.00',
                b2cTitle: 'FOR PLAYERS & GROUPS',
                b2cSubtitle: 'Find matches, reserve tables, track ELO.',
                b2cBullet1: 'Discover nearby stores & reserve open tables',
                b2cBullet2: '1v1 & 2v2 Pickup Games (In-Person & Online)',
                b2cBullet3: 'Multi-week Async Leagues & weekend tournaments',
                b2cBullet4: 'Multi-system ELO & 8 milestone badges',
                b2cBenefitLabel: 'Your Benefit',
                b2cBenefitText: 'Find opponents and tables near you in seconds.',
                b2cCta: 'Explore All Player Tools',
                pillarsBadge: 'PLATFORM ARCHITECTURE',
                pillarsTitle: 'THE 3-PILLAR ECOSYSTEM',
                pillarsSubtitle: 'Production-ready modules for store, club & table.',
                pillar1Badge: 'WARGAMING • TCG • RPG',
                pillar1Title: 'ALL 3 WORLDS UNDER ONE ROOF',
                pillar1Description: 'Wargaming, TCGs & Pen & Paper RPGs unified.',
                pillar2Badge: 'DISCORD ↔ GTS',
                pillar2Title: 'BIDIRECTIONAL DISCORD SYNC',
                pillar2Description: 'Two-way live sync between your Discord server and GTS.',
                pillar3Badge: 'DECKBUILDER & COMPANIONS',
                pillar3Title: 'DECKBUILDER & GAME COMPANIONS',
                pillar3Description: 'TCG Deckbuilder, NewRecruit JSON viewer & live match companions.',
              }}
            />
            {false && (
              <>
                <AudienceSplitSection
                  organizersHref={`/${locale}/organizers`}
                  playersHref={`/${locale}/players`}
                  demoHref={`/${locale}/demo-40k`}
                  demoMtgHref={`/${locale}/demo-mtg`}
                  labels={{
                    ctaOrganizers: '',
                    ctaPlayers: '',
                    ctaDemo: '',
                    splitBadge: '',
                    splitTitle: '',
                    splitSubtitle: '',
                    b2bBadge: '',
                    b2bTitle: '',
                    b2bSubtitle: '',
                    b2bBullet1: '',
                    b2bBullet2: '',
                    b2bBullet3: '',
                    b2bBullet4: '',
                    b2bBenefitLabel: '',
                    b2bBenefitText: '',
                    b2bCta: '',
                    b2cBadge: '',
                    b2cFreeTag: '',
                    b2cTitle: '',
                    b2cSubtitle: '',
                    b2cBullet1: '',
                    b2cBullet2: '',
                    b2cBullet3: '',
                    b2cBullet4: '',
                    b2cBenefitLabel: '',
                    b2cBenefitText: '',
                    b2cCta: '',
                    pillarsBadge: '',
                    pillarsTitle: '',
                    pillarsSubtitle: '',
                    pillar1Badge: '',
                    pillar1Title: '',
                    pillar1Description: '',
                    pillar2Badge: '',
                    pillar2Title: '',
                    pillar2Description: '',
                    pillar3Badge: '',
                    pillar3Title: '',
                    pillar3Description: '',
                  }}
                />
                <OrganizersShowcaseView
                  pricingHref={`/${locale}/pricing`}
                  contactHref={`/${locale}#contact`}
                  labels={{
                    heroBadge: '',
                    heroTitle: '',
                    heroSubtitle: '',
                    heroCtaPricing: '',
                    heroCtaFounding: '',
                    storefront: { badge: '', title: '', description: '', sub1Title: '', sub1Description: '', sub2Title: '', sub2Description: '', sub3Title: '', sub3Description: '' },
                    tables: { badge: '', title: '', description: '', sub1Title: '', sub1Description: '', sub2Title: '', sub2Description: '', sub3Title: '', sub3Description: '' },
                    tournaments: { badge: '', title: '', description: '', sub1Title: '', sub1Description: '', sub2Title: '', sub2Description: '', sub3Title: '', sub3Description: '' },
                    staff: { badge: '', title: '', description: '', sub1Title: '', sub1Description: '', sub2Title: '', sub2Description: '', sub3Title: '', sub3Description: '' },
                    discord: { badge: '', title: '', description: '', sub1Title: '', sub1Description: '', sub2Title: '', sub2Description: '', sub3Title: '', sub3Description: '' },
                    foundingBadge: '',
                    foundingTitle: '',
                    foundingDescription: '',
                    foundingBullet1: '',
                    foundingBullet2: '',
                    foundingBullet3: '',
                    foundingCtaPricing: '',
                    foundingCtaContact: '',
                  }}
                />
                <PlayerHighlightsGrid
                  labels={{
                    sectionBadge: '',
                    sectionTitle: '',
                    sectionSubtitle: '',
                    deckbuilderAndRoster: { badge: '', title: '', description: '' },
                    discordSync: { badge: '', title: '', description: '' },
                    eloAndLeagues: { badge: '', title: '', description: '' },
                    narrativeCampaigns: { badge: '', title: '', description: '' },
                  }}
                />
                <PlayerFreePromiseBanner
                  labels={{
                    badge: '',
                    freeForeverTag: '',
                    title: '',
                    description: '',
                  }}
                />
                <MobileAppsTeaserBanner
                  labels={{
                    badge: '',
                    comingSoonTag: '',
                    title: '',
                    description: '',
                    iosStoreLabel: '',
                    iosPlatformLabel: '',
                    androidStoreLabel: '',
                    androidPlatformLabel: '',
                  }}
                />
                <TcgDeckbuilderStudio
                  sources={[]}
                  savedDecks={[]}
                  onSearchCards={async () => ({ cards: [], source_mode: 'curated' })}
                  labels={{
                    eyebrow: '',
                    title: '',
                    subtitle: '',
                    systemLabel: '',
                    formatLabel: '',
                    deckNameLabel: '',
                    deckNamePlaceholder: '',
                    savedDecksLabel: '',
                    savedDecksPlaceholder: '',
                    newDeckBtn: '',
                    saveDeckBtn: '',
                    savingDeckBtn: '',
                    deleteDeckBtn: '',
                    clearDeckBtn: '',
                    exportTextBtn: '',
                    copiedToast: '',
                    savedToast: '',
                    deletedToast: '',
                    saveErrorToast: '',
                    searchPlaceholder: '',
                    searchBtn: '',
                    filterTypeLabel: '',
                    filterColorLabel: '',
                    filterLegalityLabel: '',
                    filterAllOption: '',
                    filterLegalOnlyOption: '',
                    filterRestrictedOption: '',
                    filterBannedOption: '',
                    viewGridLabel: '',
                    viewListLabel: '',
                    collapseSidebarLabel: '',
                    expandSidebarLabel: '',
                    emptySearchResult: '',
                    emptyDeckHint: '',
                    legalBadge: '',
                    illegalBadge: '',
                    rulesSummaryHeading: '',
                    allRulesPassed: '',
                    inkableStatsLabel: '',
                    activeColorsLabel: '',
                    addToMainBtn: '',
                    addToExtraBtn: '',
                    addToSideBtn: '',
                    setAsCommanderBtn: '',
                    setAsLeaderBtn: '',
                    setAsBaseBtn: '',
                    setAsHeroBtn: '',
                    banStatus: { legal: '', banned: '', limited: '', semi_limited: '', not_legal: '' },
                    zones: { main: '', extra: '', side: '', commander: '', leader: '', base: '', hero: '' },
                    formats: {},
                    violations: {
                      card_banned: '',
                      card_not_legal: '',
                      copy_limit_exceeded: '',
                      limited_exceeded: '',
                      semi_limited_exceeded: '',
                      zone_min_not_met: '',
                      zone_max_exceeded: '',
                      color_identity_mismatch: '',
                      too_many_ink_colors: '',
                      ace_spec_limit: '',
                      wrong_zone_for_card: '',
                    },
                  }}
                />
                <TcgAccountHubView
                  savedDecks={[]}
                  buildNewDeckHref={() => '#'}
                  buildEditDeckHref={() => '#'}
                  labels={{
                    eyebrow: '',
                    title: '',
                    subtitle: '',
                    newDeckTileLabel: '',
                    newDeckTileHint: '',
                    deleteDeckBtn: '',
                    decksCountUnit: '',
                    cardsCountUnit: '',
                    legalBadge: '',
                    illegalBadge: '',
                    formats: {},
                  }}
                />
                <RpgAccountHubView
                  characters={[]}
                  builderBasePath="/de/rpg-builder"
                  labels={{
                    eyebrow: 'RPG',
                    title: 'RPG Vault',
                    subtitle: '',
                    charactersCountSuffix: 'Characters',
                    newCharacterTileTitle: 'New Character',
                    newCharacterTileSubtitle: '',
                    openCharacterBtn: 'Open',
                    deleteCharacterBtn: 'Delete',
                    levelPrefix: 'Lv.',
                    hpLabel: 'HP',
                    emptyHint: '',
                    backToRpgHub: 'Back',
                  }}
                />
                <RpgCharacterStudio
                  savedCharacters={[]}
                  labels={{
                    eyebrow: 'RPG',
                    title: 'RPG Studio',
                    subtitle: '',
                    characterNamePlaceholder: '',
                    classPlaceholder: '',
                    originPlaceholder: '',
                    levelLabel: 'Lv.',
                    saveBtn: 'Save',
                    savingBtn: 'Saving',
                    savedToast: '',
                    saveErrorToast: '',
                    deletedToast: '',
                    newCharacterBtn: 'New',
                    deleteCharacterBtn: 'Delete',
                    characterMenuTitle: 'Menu',
                    savedCharactersLabel: '',
                    savedCharactersPlaceholder: '',
                    systemLabel: '',
                    hpLabel: 'HP',
                    defenseLabel: 'AC',
                    attributesHeading: 'Attributes',
                    clickToRollHint: '',
                    tabSkills: 'Skills',
                    tabAttacks: 'Attacks',
                    tabAbilities: 'Abilities',
                    tabInventory: 'Inventory',
                    addSkillBtn: 'Add',
                    addAttackBtn: 'Add',
                    addAbilityBtn: 'Add',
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
                    rollAttackBtn: 'Attack',
                    rollDamageBtn: 'Damage',
                    diceTrayTitle: 'Dice Tray',
                    diceModeNormal: 'Normal',
                    diceModeAdv: 'Adv',
                    diceModeDis: 'Dis',
                    targetDcLabel: 'DC',
                    clearLogBtn: 'Clear',
                    emptyRollLog: '',
                    outcomeLabels: {
                      crit_success: 'Crit',
                      extreme_success: 'Extreme',
                      hard_success: 'Hard',
                      success: 'Success',
                      failure: 'Fail',
                      crit_failure: 'Fumble',
                      neutral: 'Roll',
                    },
                  }}
                />
                <RpgGmScreenPanel
                  campaignSystem="D&D 5e"
                  participants={[]}
                  canManage
                  isParticipant={false}
                />
                <WargamingAccountHubView
                  rosters={[]}
                  labels={{
                    eyebrow: 'WARGAMING',
                    title: 'Army Lists',
                    subtitle: '',
                    allSystemsTab: 'All Systems',
                    otherSystemsTab: 'Other',
                    uploadTileTitle: 'Upload NewRecruit JSON',
                    uploadTileSubtitle: '',
                    uploadingLabel: 'Uploading...',
                    uploadSuccessToast: '',
                    uploadErrorToast: '',
                    deleteRosterBtn: 'Delete',
                    deletedToast: '',
                    pointsUnit: 'pts',
                    emptyHint: '',
                    viewerModalTitle: 'Army Roster',
                    viewerLoadingLabel: 'Loading...',
                  }}
                />
                <NecromundaCompanionStudio
                  savedGangs={[]}
                  labels={{
                    eyebrow: 'NECROMUNDA',
                    title: 'Necromunda Gang Companion',
                    gangNamePlaceholder: 'Gang Name',
                    houseLabel: 'House',
                    ratingLabel: 'Rating',
                    wealthLabel: 'Wealth',
                    creditsLabel: 'Credits',
                    reputationLabel: 'Rep',
                    saveBtn: 'Save',
                    savingBtn: 'Saving...',
                    savedToast: 'Saved',
                    saveErrorToast: 'Error',
                    deletedToast: 'Deleted',
                    gangMenuTitle: 'Gang Menu',
                    savedGangsLabel: 'Saved Gangs',
                    savedGangsPlaceholder: 'Load...',
                    newGangBtn: 'New Gang',
                    deleteGangBtn: 'Delete',
                    postBattleXpAllBtn: '+1 XP All',
                    recoverAllBtn: 'Recover All',
                    tabFighters: 'Fighters',
                    tabVault: 'Vault',
                    tabTerritories: 'Territories',
                    tabBattleLog: 'Battles',
                    addFighterBtn: 'Recruit',
                    fighterNamePlaceholder: 'Fighter Name',
                    fighterCostLabel: 'Cost',
                    xpLabel: 'XP',
                    spendXpBtn: 'Advance',
                    advancementPlaceholder: 'Advancement...',
                    injuriesHeading: 'Lasting Injuries',
                    rollInjuryBtn: 'Roll D66',
                    noInjuriesLabel: 'None',
                    weaponsLabel: 'Weapons',
                    skillsLabel: 'Skills',
                    addGearPlaceholder: 'Add weapon...',
                    vaultHeading: 'Gang Vault',
                    vaultValueLabel: 'Stash Value',
                    vaultItemNamePlaceholder: 'Item...',
                    addVaultItemBtn: 'Add',
                    territoriesHeading: 'Territories',
                    collectIncomeBtn: 'Collect',
                    territoryNamePlaceholder: 'Territory',
                    territoryBoonPlaceholder: 'Boon',
                    addTerritoryBtn: 'Add',
                    battleLogHeading: 'Battle Log',
                    opponentPlaceholder: 'Opponent',
                    scenarioPlaceholder: 'Scenario',
                    logBattleBtn: 'Log Battle',
                    notesLabel: 'Notes',
                    notesPlaceholder: 'Notes...',
                    statusLabels: { Active: 'Active', 'In Recovery': 'Recovery', Captured: 'Captured', Dead: 'Dead' },
                    outcomeLabels: { Win: 'Win', Loss: 'Loss', Draw: 'Draw' },
                  }}
                />
                <NecromundaCampaignRosterPanel participants={[]} isParticipant={false} />
                <CampaignJournalPanel
                  campaignName="Underhive Dominion"
                  currentChapter={1}
                  entries={[]}
                  canManage
                  isParticipant
                />
                <NotFoundView
                  homeHref="/de"
                  secondaryHref="/de/players"
                  labels={{
                    eyebrow: 'FEHLER 404 • KRITISCHER PATZER',
                    title: 'NATÜRLICHE 1 — SEITE NICHT GEFUNDEN',
                    subtitle: 'Dieser Spieltisch ist vom Brett gerollt.',
                    homeBtn: 'Zur Startseite',
                    secondaryBtn: 'Für Spieler',
                    rerollBtn: 'W20 neu würfeln',
                    critFailMsg: 'Natürliche 1 — Kritischer Patzer!',
                    critSuccessMsg: 'Natürliche 20! Immer noch 404, aber starker Wurf!',
                    normalRollPrefix: 'Gewürfelt',
                  }}
                />
              </>
            )}
            <ContactForm />

            <ClassTag
              name="<TabbedShowcase />"
              desc="Swipeable & animated tabbed showcase (embeds <AnimatedContainerBackground />)"
            />
            <TabbedShowcase
              badge="SYSTEM ARENA"
              title="MULTI-SYSTEM PLATFORM"
              subtitle="Swipe or switch between Tabletop Wargaming, TCG Pods & RPG Campaigns."
              tabs={[
                {
                  value: 'wargaming',
                  label: 'WARGAMING',
                  icon: <IconSwords size={16} />,
                  badge: '60×44"',
                  color: '#1864ff',
                  content: (
                    <Stack gap="sm" p="md">
                      <Title order={4} className="brand-logo">WARHAMMER 40K • HORUS HERESY • AOS</Title>
                      <Text size="sm" className="gts-text-secondary">
                        Full BSData catalog sync, army roster parser, WTC pairings, and table terrain layouts.
                      </Text>
                    </Stack>
                  ),
                },
                {
                  value: 'tcg',
                  label: 'TRADING CARDS',
                  icon: <IconCards size={16} />,
                  badge: 'BO3 / EDH',
                  color: '#7c3aed',
                  content: (
                    <Stack gap="sm" p="md">
                      <Title order={4} className="brand-logo">MAGIC • POKÉMON • ONE PIECE</Title>
                      <Text size="sm" className="gts-text-secondary">
                        4-player Commander life tracker, Swiss round pods, and store event ticketing.
                      </Text>
                    </Stack>
                  ),
                },
                {
                  value: 'rpg',
                  label: 'ROLEPLAYING',
                  icon: <IconDice2 size={16} />,
                  badge: 'ROOMS',
                  color: '#10b981',
                  content: (
                    <Stack gap="sm" p="md">
                      <Title order={4} className="brand-logo">D&amp;D • PATHFINDER • CALL OF CTHULHU</Title>
                      <Text size="sm" className="gts-text-secondary">
                        Session finder, private campaign tables, and recurring group calendar slots.
                      </Text>
                    </Stack>
                  ),
                },
              ]}
            />

            <ClassTag
              name="<AnimatedContainerBackground />"
              desc="Standalone tactical SVG grid + animated laser beams for enclosed containers"
            />
            <Box p="xl" className="gts-dev-container-bg-box">
              <AnimatedContainerBackground />
              <Stack gap="xs" className="gts-dev-container-bg-content">
                <Badge variant="outline" w="fit-content" className="brand-logo gts-game-meta-tag">
                  ANIMATED CONTAINER OVERLAY
                </Badge>
                <Title order={4} className="brand-logo">ENCLOSED TACTICAL SCANLINES</Title>
                <Text size="sm" className="gts-text-secondary">
                  Inherits active --gts-primary and --gts-accent colors automatically from the tenant theme bar.
                </Text>
              </Stack>
            </Box>

            <ClassTag
              name="<ComingSoonOverlay />"
              desc="Variants: ribbon, tilted stamp & compact pill (hover or click to peek)"
            />
            <Grid gap="lg">
              {(['ribbon', 'tilted', 'pill'] as const).map((variant) => (
                <Grid.Col key={variant} span={{ base: 12, md: 4 }}>
                  <ComingSoonOverlay
                    variant={variant}
                    label={`PREVIEW: ${variant.toUpperCase()}`}
                    sublabel="Q1 2027"
                  >
                    <Paper p="xl" radius="md" className="gts-section-paper">
                      <Stack gap="xs">
                        <Badge variant="outline" w="fit-content" className="gts-status-badge" data-tone="accent">
                          FEATURE CARD
                        </Badge>
                        <Title order={4} className="brand-logo">
                          VARIANT: {variant.toUpperCase()}
                        </Title>
                        <Text size="sm" className="gts-text-secondary">
                          Hover over desktop card or tap to temporarily reveal content underneath.
                        </Text>
                      </Stack>
                    </Paper>
                  </ComingSoonOverlay>
                </Grid.Col>
              ))}
            </Grid>
          </Stack>

          {/* ================================================================
              16. PLAYER PROFILES, STANDALONE MATCHUPS & FULL ARMY VIEWER
             ================================================================ */}
          <Divider color="var(--gts-border-subtle)" />

          <Stack gap="md">
            <Title order={2} className="brand-logo">
              16. PLAYER PROFILES, MATCHUP MATRIX &amp; ARMY LIST VIEWER
            </Title>

            <ClassTag
              name="<ProfileSmall />"
              desc="Hover & compact player card with avatar fallback, city/ZIP, bio & Discord handle"
            />
            <Grid gap="lg">
              {MOCK_PROFILE_PLAYERS.map((player) => (
                <Grid.Col key={player.DisplayName} span={{ base: 12, md: 4 }}>
                  <Paper p="md" radius="md" className="gts-section-paper" h="100%">
                    <ProfileSmall player={player} />
                  </Paper>
                </Grid.Col>
              ))}
            </Grid>

            <ClassTag
              name="<TournamentMatchupGraphic />"
              desc="Standalone round matchup card grid — hover player names to trigger <ProfileSmall /> tooltips"
            />
            <Paper p="lg" radius="md" className="gts-section-paper">
              <TournamentMatchupGraphic
                maxPlayers={MOCK_TOURNAMENT.max_players}
                participants={MOCK_TOURNAMENT.participants}
                matches={MOCK_TOURNAMENT.matches}
                roundNumber={1}
                onInspectArmyList={() => {}}
              />
            </Paper>

            <ClassTag
              name="<ArmyListView />"
              desc="End-to-end BSData / NewRecruit JSON roster parser -> Header, Table, Datasheets & Glossary"
            />
            <ArmyListView
              data={{
                metadata: MOCK_ARMY_METADATA,
                roster_data: archmagosFredJson,
              }}
              backLabel="RESET / BACK DEMO"
              onBack={() => {}}
            />
          </Stack>

          {/* ================================================================
              17. GAME SETUP PANELS & MODALS (40K & MTG)
             ================================================================ */}
          <Divider color="var(--gts-border-subtle)" />

          <Stack gap="md">
            <Title order={2} className="brand-logo">
              17. GAME SETUP PANELS &amp; MODALS (WARHAMMER 40K &amp; MTG)
            </Title>

            <Group justify="space-between" wrap="wrap">
              <ClassTag
                name="<Game40kSetupPanel /> & <Game40kSetupModal />"
                desc="Mission, deployment, chess clock & painted VP configuration"
              />
              <Button
                size="xs"
                variant="outline"
                leftSection={<IconSettings size={14} />}
                className="brand-logo"
                onClick={() => setSetup40kModalOpen(true)}
              >
                OPEN &lt;Game40kSetupModal /&gt;
              </Button>
            </Group>
            <Game40kSetupPanel
              settings={setup40kSettings}
              onChange={setSetup40kSettings}
              playerLabel="TechPriest_Frederic"
              opponentLabel="Warsmith_Basti"
              onSwapSides={() => {}}
              onStartOrResume={() => {}}
            />

            <Group justify="space-between" wrap="wrap" mt="md">
              <ClassTag
                name="<GameMtgSetupPanel /> & <GameMtgSetupModal />"
                desc="Format selector, seat count, starting life & Commander tracking"
              />
              <Button
                size="xs"
                variant="outline"
                leftSection={<IconSettings size={14} />}
                className="brand-logo"
                onClick={() => setSetupMtgModalOpen(true)}
              >
                OPEN &lt;GameMtgSetupModal /&gt;
              </Button>
            </Group>
            <GameMtgSetupPanel
              settings={setupMtgSettings}
              onChange={setSetupMtgSettings}
              onRotateSeats={() => setMtgSeats((prev) => [...prev.slice(1), prev[0]])}
              onStartOrResume={() => {}}
            />
          </Stack>

          {/* ================================================================
              18. MAGIC: THE GATHERING IN-GAME BATTLE COMPANION
             ================================================================ */}
          <Divider color="var(--gts-border-subtle)" />

          <Stack gap="md">
            <Title order={2} className="brand-logo">
              18. MAGIC: THE GATHERING IN-GAME BATTLE COMPANION
            </Title>
            <ClassTag
              name="<BattleCompanionMtg />"
              desc="Multi-seat Commander/EDH HUD: life totals, commander damage matrix, monarch/initiative, phases & decklist modal"
            />
            <BattleCompanionMtg
              players={mtgSeats}
              settings={setupMtgSettings}
              backLabel="EXIT DEV HUD"
              onOpenSettings={() => setSetupMtgModalOpen(true)}
            />
          </Stack>

          {/* ================================================================
              19. MULTI-ARCHETYPE CAMPAIGN COMMAND BOARD & FORCE SHOWCASE
             ================================================================ */}
          <Divider color="var(--gts-border-subtle)" />

          <Stack gap="md">
            <Title order={2} className="brand-logo">
              19. CAMPAIGN ARCHETYPE COMMAND BOARD &amp; FORCE SHOWCASE
            </Title>
            <ClassTag
              name="<CampaignArchetypePanel /> + <WargamingCampaignRosterPanel />"
              desc="Supports all 5 Campaign Archetypes (Skirmish/Sports Leagues, Army Narrative Hex Maps, Branching Mission Trees, Heroic Level RPGs, and Skill/Gig Threat Clocks)"
            />
            <CampaignArchetypePanel
              category="wargaming"
              system="Warhammer 40k"
              archetype={CampaignArchetype.ARMY_NARRATIVE}
              archetypeState={{
                supply_cap: 1500,
                territories: [
                  {
                    id: 'sec-1',
                    name: 'Hive Spire Alpha',
                    controller: 'Imperium Alliance',
                    boon: '+1 RP per Cycle',
                    contested: false,
                  },
                  {
                    id: 'sec-2',
                    name: 'Promethium Refinery IX',
                    controller: 'Chaos Warband',
                    boon: 'Forward Deployment',
                    contested: true,
                  },
                ],
              }}
              participants={[]}
              canManage={true}
            />
            <WargamingCampaignRosterPanel
              system="Warhammer 40k"
              participants={[
                {
                  id: 'p-1',
                  user_id: 'u-1',
                  display_name: 'TechPriest_Frederic',
                  role: 'Player',
                  force_summary: {
                    id: 'f-1',
                    kind: 'wargaming_force',
                    system: 'Warhammer 40k',
                    name: 'Iron Hands Taskforce',
                    faction: 'Space Marines',
                    rating: 1000,
                    treasury: 5,
                    reputation: 3,
                    territories_count: 2,
                    units: [
                      {
                        id: 'unit-1',
                        name: 'Iron Father Kardan',
                        role: 'Character',
                        status: 'Active',
                        cost: 110,
                        xp: 18,
                        injuries: [],
                        advancements: ['Artificer Bionics', 'Master-Crafted Omnissian Axe'],
                        backstory: 'Veteran of the Pariah Nexus campaign.',
                      },
                    ],
                  },
                },
              ]}
              isParticipant={false}
              labels={{
                heading: 'Crusade Order of Battle Showcase',
                linkForcePlaceholder: 'Link Force...',
                noForceLinked: 'No force linked',
                xpLabel: 'XP',
                scarsLabel: 'Scars',
              }}
            />
          </Stack>

      </Container>

      <Game40kSetupModal
        opened={setup40kModalOpen}
        onClose={() => setSetup40kModalOpen(false)}
        settings={setup40kSettings}
        onChange={setSetup40kSettings}
        playerLabel="TechPriest_Frederic"
        opponentLabel="Warsmith_Basti"
      />
      <GameMtgSetupModal
        opened={setupMtgModalOpen}
        onClose={() => setSetupMtgModalOpen(false)}
        settings={setupMtgSettings}
        onChange={setSetupMtgSettings}
        onRotateSeats={() => setMtgSeats((prev) => [...prev.slice(1), prev[0]])}
      />
      <LoginModal
        opened={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLogin={() => setLoginOpen(false)}
        onRegister={() => setLoginOpen(false)}
        onRequestPasswordReset={async () => true}
        onConfirmPasswordReset={async () => true}
      />
      <CookieBanner opened={cookieOpen} onAccept={() => setCookieOpen(false)} />
    </Box>
  );
}