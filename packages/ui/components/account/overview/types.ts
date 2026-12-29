import React from 'react';

export interface AccountEloHistoryPoint {
  index: number;
  label: string;
  date: string;
  elo: number;
  delta: number;
  opponent_name: string;
  result: 'start' | 'win' | 'loss' | 'draw' | string;
  score_label: string;
  source_kind: 'seed' | 'tournament' | 'pickup' | 'rated' | string;
}

export interface AccountSystemEloSeries {
  system: string;
  current_elo: number;
  peak_elo: number;
  matches_played: number;
  wins: number;
  losses: number;
  draws: number;
  rank: number;
  total_players: number;
  history: AccountEloHistoryPoint[];
}

export interface AccountPendingScoreItem {
  id: string;
  kind: 'pickup' | 'tournament' | string;
  system: string;
  title: string;
  opponent_name: string;
  date?: string | null;
  club_name?: string | null;
  tournament_id?: string | null;
  round_number?: number | null;
}

export interface AccountDutyJudgeTournament {
  id: string;
  name: string;
  system: string;
  status: string;
  start_date?: string | null;
  club_name?: string | null;
  open_matches_count: number;
  disputed_matches_count: number;
}

export interface AccountDutyJudgeMatch {
  id: string;
  tournament_id: string;
  tournament_name: string;
  round_number: number;
  player1_name: string;
  player2_name: string;
  status: string;
}

export interface AccountDutyDmCampaign {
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

export interface AccountEarnedBadge {
  id: string;
  code: string;
  tier: 'bronze' | 'silver' | 'gold' | 'cyan' | string;
  icon: 'swords' | 'trophy' | 'crown' | 'shield' | 'compass' | 'gavel' | 'flame' | string;
  earned: boolean;
  progress_label?: string | null;
  custom_title?: string | null;
  custom_description?: string | null;
}

export interface AccountTableReservationItem {
  id: string;
  club_id: string;
  club_name: string;
  club_slug: string;
  table_id: string;
  table_name: string;
  system: string;
  start_time?: string | null;
  end_time?: string | null;
  status: 'Approved' | 'Pending' | 'Rejected' | string;
  note?: string | null;
  opening_hours_on_request?: boolean;
}

export interface AccountOverviewData {
  elo_series: AccountSystemEloSeries[];
  pending_score_submissions: AccountPendingScoreItem[];
  table_reservations?: AccountTableReservationItem[];
  duties: {
    judge_tournaments: AccountDutyJudgeTournament[];
    judge_action_matches: AccountDutyJudgeMatch[];
    dm_campaigns: AccountDutyDmCampaign[];
  };
  badges: AccountEarnedBadge[];
}

export interface AccountBadgeCopy {
  title: string;
  description: string;
}

export interface AccountOverviewLabels {
  eyebrow: string;
  title: string;
  subtitle: string;
  // Score Reminder
  reminderTitle: string;
  reminderSubtitle: string;
  reminderPickupBadge: string;
  reminderTournamentBadge: string;
  reminderVsLabel: string;
  reminderSubmitPickupCta: string;
  reminderSubmitTournamentCta: string;
  // ELO Chart
  eloSectionTitle: string;
  eloSectionSubtitle: string;
  eloEmpty: string;
  eloFindGamesCta: string;
  eloCurrentLabel: string;
  eloPeakLabel: string;
  eloRankLabel: string;
  eloRecordLabel: string;
  eloWinsShort: string;
  eloLossesShort: string;
  eloDrawsShort: string;
  eloMatchesUnit: string;
  eloHistoryHeading: string;
  eloColMatch: string;
  eloColOpponent: string;
  eloColResult: string;
  eloColDelta: string;
  eloColRating: string;
  eloResultWin: string;
  eloResultLoss: string;
  eloResultDraw: string;
  eloResultSeed: string;
  // Judge & DM Duties
  dutiesSectionTitle: string;
  dutiesJudgeHeading: string;
  dutiesJudgeMatchesHeading: string;
  dutiesOpenMatchesBadge: string;
  dutiesDisputedBadge: string;
  dutiesOpenTournamentCta: string;
  dutiesDmHeading: string;
  dutiesChapterLabel: string;
  dutiesNextSessionLabel: string;
  dutiesOpenCampaignCta: string;
  // Earned Badges
  badgesSectionTitle: string;
  badgesSectionSubtitle: string;
  badgeUnlockedLabel: string;
  badgeLockedLabel: string;
  badgeCatalog: Record<string, AccountBadgeCopy>;
  // Table Reservations
  reservationsSectionTitle?: string;
  reservationsSectionSubtitle?: string;
  reservationsEmpty?: string;
  reservationsExploreLocationsCta?: string;
  reservationStatusApproved?: string;
  reservationStatusPending?: string;
  reservationStatusRejected?: string;
  reservationOpenStoreCta?: string;
}

export interface AccountOverviewViewProps {
  locale: string;
  data: AccountOverviewData | null;
  loading?: boolean;
  labels: AccountOverviewLabels;
  extraBottomSlot?: React.ReactNode;
}

export function formatOverviewDate(iso: string | null | undefined, locale: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}
