"""Canonical domain enums shared across models, endpoints, and services."""

from enum import Enum


class GameStatus(str, Enum):
    OPEN = "Open"
    MATCHED = "Matched"
    COMPLETED = "Completed"
    CANCELLED = "Cancelled"


class GameFormat(str, Enum):
    ONE_VS_ONE = "1v1"
    TWO_VS_TWO = "2v2"
    FFA = "FFA"
    COMMANDER = "Commander"
    MULTIPLAYER = "Multiplayer"


class GameCategory(str, Enum):
    WARGAMING = "wargaming"
    TCG = "tcg"
    RPG = "rpg"


class TournamentStatus(str, Enum):
    REGISTRATION = "Registration"
    IN_PROGRESS = "In Progress"
    COMPLETED = "Completed"


class MatchStatus(str, Enum):
    PENDING = "Pending"
    COMPLETED = "Completed"
    DISPUTED = "Disputed"
    DISQUALIFIED = "Disqualified"


class CampaignStatus(str, Enum):
    REGISTRATION = "Registration"
    IN_PROGRESS = "In Progress"
    COMPLETED = "Completed"


class LeagueStatus(str, Enum):
    UPCOMING = "Upcoming"
    ACTIVE = "Active"
    COMPLETED = "Completed"


class CampaignArchetype(str, Enum):
    SKIRMISH_LEAGUE = "skirmish_league"
    ARMY_NARRATIVE = "army_narrative"
    MISSION_TREE = "mission_tree"
    RPG_HEROIC_LEVEL = "rpg_heroic_level"
    RPG_SKILL_GIG = "rpg_skill_gig"


class ClubRole(str, Enum):
    OWNER = "owner"
    KEYMASTER = "keymaster"
    EMPLOYEE = "employee"
    MEMBER = "member"
    DM = "dm"


class CommentSource(str, Enum):
    GTS = "gts"
    DISCORD = "discord"


class CommentEntityType(str, Enum):
    GAME = "game"
    ANNOUNCEMENT = "announcement"
    EVENT = "event"
    TOURNAMENT = "tournament"
    CAMPAIGN = "campaign"


class BugReportCategory(str, Enum):
    UI = "ui"
    BOOKING = "booking"
    TOURNAMENTS = "tournaments"
    CAMPAIGNS = "campaigns"
    LEAGUES = "leagues"
    DISCORD = "discord"
    MOBILE = "mobile"
    ACCOUNT = "account"
    STORE = "store"
    OTHER = "other"


class BugReportSeverity(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class BugReportSource(str, Enum):
    USER_SETTINGS = "user_settings"
    STORE_SETTINGS = "store_settings"


class BugReportType(str, Enum):
    BUG = "bug"
    FEATURE = "feature"

