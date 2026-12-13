import React from 'react';

export interface DashboardPlayerElo {
  system: string;
  elo: number;
  matches_played: number;
  rank: number;
  total_players: number;
}

export interface DashboardPlayerGame {
  id: string;
  system: string;
  format_type: string;
  points?: number | null;
  status: string;
  is_virtual: boolean;
  club_name?: string | null;
  start_time?: string | null;
  players: { user_id: string; display_name: string }[];
}

export interface DashboardPlayerTournament {
  id: string;
  name: string;
  system: string;
  status: string;
  start_date?: string | null;
  club_name?: string | null;
}

export interface DashboardPlayerCampaign {
  id: string;
  title: string;
  system: string;
  category: string;
  status: string;
  current_chapter: number;
  total_chapters?: number | null;
  club_name?: string | null;
  next_session_at?: string | null;
}

export interface DashboardClubSummary {
  id: string;
  name: string;
  slug: string;
  role_label: string;
  members_count: number;
  pending_members_count: number;
  pending_reservations_count: number;
  scheduled_games: {
    id: string;
    system: string;
    format_type: string;
    status: string;
    start_time?: string | null;
    players: string[];
  }[];
  upcoming_events: {
    id: string;
    title: string;
    start_time?: string | null;
    attendees_count: number;
  }[];
  upcoming_tournaments: {
    id: string;
    name: string;
    system: string;
    status: string;
    start_date?: string | null;
    participants_count: number;
    max_players: number;
  }[];
  recent_members: {
    id: string;
    display_name: string;
    status: string;
    created_at?: string | null;
  }[];
}

export interface DashboardEmployeeEmployment {
  club_id: string;
  club_name: string;
  role_title: string;
  weekly_hours: number;
}

export interface DashboardEmployeeShift {
  id: string;
  club_id: string;
  club_name: string;
  start_time?: string | null;
  end_time?: string | null;
  note?: string | null;
  duration_hours: number;
}

export interface DashboardShiftData {
  employments: DashboardEmployeeEmployment[];
  hours_this_week: number;
  upcoming_shifts: DashboardEmployeeShift[];
}

export interface DashboardJudgeTournament {
  id: string;
  name: string;
  system: string;
  club_name?: string | null;
  status: string;
  role_label: string;
  start_date?: string | null;
  open_matches_count: number;
  disputed_matches_count: number;
}

export interface DashboardJudgeMatch {
  id: string;
  tournament_id: string;
  tournament_name: string;
  round_number: number;
  player1_name: string;
  player2_name: string;
  status: string;
  hand_in_by?: string | null;
}

export interface DashboardJudgeData {
  tournaments: DashboardJudgeTournament[];
  action_matches: DashboardJudgeMatch[];
}

export interface DashboardDmCampaign {
  id: string;
  title: string;
  system: string;
  category: string;
  club_name?: string | null;
  status: string;
  participants_count: number;
  max_players: number;
  current_chapter: number;
  total_chapters?: number | null;
  next_session_title?: string | null;
  next_session_at?: string | null;
}

export interface DashboardHubData {
  roles: {
    is_club_manager: boolean;
    is_employee: boolean;
    is_judge: boolean;
    is_dm: boolean;
  };
  player: {
    elos: DashboardPlayerElo[];
    upcoming_games: DashboardPlayerGame[];
    upcoming_tournaments: DashboardPlayerTournament[];
    campaigns: DashboardPlayerCampaign[];
  };
  clubs: DashboardClubSummary[];
  shifts: DashboardShiftData;
  judge: DashboardJudgeData;
  dm: {
    campaigns: DashboardDmCampaign[];
  };
}

export interface LeaderboardEntry {
  rank: number;
  user_id: string;
  display_name: string;
  avatar_url?: string | null;
  elo: number;
  matches_played: number;
  is_me: boolean;
}

export interface LeaderboardSystemOption {
  name: string;
  players_count: number;
}

export interface LeaderboardData {
  systems: LeaderboardSystemOption[];
  selected_system: string | null;
  entries: LeaderboardEntry[];
  my_entry: LeaderboardEntry | null;
}

export interface DashboardHubLabels {
  tabFeed: string;
  tabPlayer: string;
  tabLeaderboards: string;
  tabClub: string;
  tabShifts: string;
  tabJudge: string;
  tabDm: string;
  eloTitle: string;
  eloEmpty: string;
  rankLabel: string;
  matchesUnit: string;
  myGamesTitle: string;
  myGamesEmpty: string;
  myTournamentsTitle: string;
  myTournamentsEmpty: string;
  myCampaignsTitle: string;
  myCampaignsEmpty: string;
  onlineLabel: string;
  browseGamesCta: string;
  leaderboardTitle: string;
  leaderboardSystemLabel: string;
  leaderboardEmpty: string;
  yourRankPrefix: string;
  colRank: string;
  colPlayer: string;
  colElo: string;
  colMatches: string;
  clubSelectLabel: string;
  openClubPanelCta: string;
  kpiScheduledGames: string;
  kpiPendingReservations: string;
  kpiJoinRequests: string;
  kpiMembers: string;
  clubScheduledGamesTitle: string;
  clubScheduledGamesEmpty: string;
  clubEventsTitle: string;
  clubEventsEmpty: string;
  clubTournamentsTitle: string;
  clubTournamentsEmpty: string;
  clubRecentMembersTitle: string;
  clubRecentMembersEmpty: string;
  attendeesUnit: string;
  shiftsTitle: string;
  shiftsEmpty: string;
  weeklyHoursLabel: string;
  openStaffPortalCta?: string;
  judgeTournamentsTitle: string;
  judgeMatchesTitle: string;
  judgeMatchesEmpty: string;
  openMatchesBadge: string;
  disputedBadge: string;
  manageTournamentsCta: string;
  dmCampaignsTitle: string;
  dmCampaignsEmpty: string;
  openDmEditorCta: string;
  chapterLabel: string;
  nextSessionLabel: string;
}

export interface DashboardHubProps {
  locale: string;
  hub: DashboardHubData | null;
  loadingHub?: boolean;
  leaderboard: LeaderboardData | null;
  loadingLeaderboard?: boolean;
  onSelectLeaderboardSystem: (system: string) => void;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  feedSlot: React.ReactNode;
  labels: DashboardHubLabels;
}

export function fmtDate(iso: string | null | undefined, locale: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' });
}
