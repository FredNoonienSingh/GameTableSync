/* util types */
import type { StaticImageData } from 'next/image';


export type UUID = string;
export type AvatarResource = string | StaticImageData | null;

export enum Status{
    DONE="done",
    ACTIVE="active",
    WAITING="waiting",
    INACTIVE="inactive"
}

export enum GameStatus {
    OPEN = 'Open',
    MATCHED = 'Matched',
    COMPLETED = 'Completed',
    CANCELLED = 'Cancelled',
}

export enum GameFormat {
    ONE_VS_ONE = '1v1',
    TWO_VS_TWO = '2v2',
    FFA = 'FFA',
    COMMANDER = 'Commander',
    MULTIPLAYER = 'Multiplayer',
}

export enum GameCategory {
    WARGAMING = 'wargaming',
    TCG = 'tcg',
    RPG = 'rpg',
}

export enum TournamentStatus {
    REGISTRATION = 'Registration',
    IN_PROGRESS = 'In Progress',
    COMPLETED = 'Completed',
}

export enum MatchStatus {
    PENDING = 'Pending',
    COMPLETED = 'Completed',
    DISPUTED = 'Disputed',
    DISQUALIFIED = 'Disqualified',
}

export enum CampaignStatus {
    REGISTRATION = 'Registration',
    IN_PROGRESS = 'In Progress',
    COMPLETED = 'Completed',
}

export enum LeagueStatus {
    UPCOMING = 'Upcoming',
    ACTIVE = 'Active',
    COMPLETED = 'Completed',
}

export enum CampaignArchetype {
    SKIRMISH_LEAGUE = 'skirmish_league',
    ARMY_NARRATIVE = 'army_narrative',
    MISSION_TREE = 'mission_tree',
    RPG_HEROIC_LEVEL = 'rpg_heroic_level',
    RPG_SKILL_GIG = 'rpg_skill_gig',
}

export enum ClubRole {
    OWNER = 'owner',
    KEYMASTER = 'keymaster',
    EMPLOYEE = 'employee',
    MEMBER = 'member',
    DM = 'dm',
}

export enum CommentSource {
    GTS = 'gts',
    DISCORD = 'discord',
}

export interface DateRange {
    start: Date,
    end: Date
}

export enum BugReportCategory {
    UI = 'ui',
    BOOKING = 'booking',
    TOURNAMENTS = 'tournaments',
    CAMPAIGNS = 'campaigns',
    LEAGUES = 'leagues',
    DISCORD = 'discord',
    MOBILE = 'mobile',
    ACCOUNT = 'account',
    STORE = 'store',
    OTHER = 'other',
}

export enum BugReportSeverity {
    LOW = 'low',
    MEDIUM = 'medium',
    HIGH = 'high',
    CRITICAL = 'critical',
}

export enum BugReportSource {
    USER_SETTINGS = 'user_settings',
    STORE_SETTINGS = 'store_settings',
}

export enum BugReportType {
    BUG = 'bug',
    FEATURE = 'feature',
}
