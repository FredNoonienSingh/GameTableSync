export interface StaffEmployment {
  id: string;
  club_id: string;
  club_name: string;
  club_slug: string;
  club_logo_url?: string | null;
  role_title: string;
  weekly_hours: number;
  hours_this_week: number;
  hours_this_month: number;
  is_keymaster: boolean;
  can_manage_tournaments: boolean;
  can_manage_events: boolean;
}

export interface StaffShift {
  id: string;
  club_id: string;
  club_name: string;
  club_slug: string;
  employee_id: string;
  role_title: string;
  start_time: string;
  end_time: string;
  duration_hours: number;
  note?: string | null;
  is_past: boolean;
}

export interface StaffColleagueShift {
  id: string;
  club_id: string;
  club_name: string;
  employee_id: string;
  display_name: string;
  role_title: string;
  is_me: boolean;
  start_time: string;
  end_time: string;
  note?: string | null;
}

export interface StaffTimeOffRequest {
  id: string;
  club_id: string;
  club_name: string;
  club_slug: string;
  employee_id: string;
  employee_name: string;
  employee_role: string;
  start_date: string;
  end_date: string;
  days: number;
  request_type: 'vacation' | 'sick' | 'personal' | 'other' | string;
  reason?: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | string;
  reviewer_name?: string | null;
  reviewer_note?: string | null;
  created_at?: string | null;
}

export interface StaffTimeOffPayload {
  club_id: string;
  start_date: string;
  end_date: string;
  request_type: string;
  reason: string;
}

export type StaffPortalSection = 'overview' | 'time-off' | 'team';

export interface StaffPortalLabels {
  title: string;
  subtitle: string;
  filterClubAll: string;
  hoursThisWeek: string;
  hoursThisMonth: string;
  targetWeekly: string;
  hoursUnit: string;
  roleKeymaster: string;
  roleTournaments: string;
  roleEvents: string;
  openStorefront: string;
  upcomingShiftsTitle: string;
  upcomingShiftsEmpty: string;
  pastShiftsTitle: string;
  colDate: string;
  colTime: string;
  colClub: string;
  colDuration: string;
  colNote: string;
  colEmployee: string;
  requestTimeOffCta: string;
  timeOffFormTitle: string;
  timeOffFormSubtitle: string;
  fieldClub: string;
  fieldType: string;
  fieldStartDate: string;
  fieldEndDate: string;
  fieldReason: string;
  fieldReasonPlaceholder: string;
  submitRequest: string;
  typeVacation: string;
  typeSick: string;
  typePersonal: string;
  typeOther: string;
  myRequestsTitle: string;
  myRequestsEmpty: string;
  statusPending: string;
  statusApproved: string;
  statusRejected: string;
  statusCancelled: string;
  daysUnit: string;
  cancelRequest: string;
  reviewerNoteLabel: string;
  teamScheduleTitle: string;
  teamScheduleSubtitle: string;
  teamScheduleEmpty: string;
  youBadge: string;
  validationDates: string;
  submitSuccess: string;
  cancelSuccess: string;
}

export interface StaffPortalViewProps {
  locale: string;
  activeSection: StaffPortalSection;
  onSelectSection?: (section: StaffPortalSection) => void;
  employments: StaffEmployment[];
  shifts: StaffShift[];
  colleagueShifts: StaffColleagueShift[];
  timeOffRequests: StaffTimeOffRequest[];
  loading?: boolean;
  submittingTimeOff?: boolean;
  cancellingId?: string | null;
  onSubmitTimeOff: (payload: StaffTimeOffPayload) => Promise<{ ok: boolean; error?: string }>;
  onCancelTimeOff: (requestId: string) => Promise<{ ok: boolean; error?: string }>;
  labels: StaffPortalLabels;
}

export function formatShiftDate(iso: string, locale: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale, {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatShiftRange(startIso: string, endIso: string, locale: string): string {
  const s = new Date(startIso);
  const e = new Date(endIso);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return '';
  const opts: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };
  return `${s.toLocaleTimeString(locale, opts)} – ${e.toLocaleTimeString(locale, opts)}`;
}

export function formatDateOnly(iso: string, locale: string): string {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
