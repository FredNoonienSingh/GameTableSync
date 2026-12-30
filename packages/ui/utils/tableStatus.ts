import type { TableStatus } from '../components/animations/TacticalTableGraphic';

export interface OpeningHoursDayConfig {
  is_open?: boolean;
  open?: string | null;
  close?: string | null;
}

export type OpeningHoursMap = Record<string, OpeningHoursDayConfig | undefined>;

export interface TableBlockerEntry {
  specific_date?: string | null;
  open_time?: string | null;
  close_time?: string | null;
  is_blocked?: boolean;
}

export interface TableBookingEntry {
  table_id?: string | null;
  start_time: string;
  end_time: string;
  status?: string;
  is_approved?: boolean;
}

function parseMinutesOfDay(hhmm: string | null | undefined): number | null {
  if (!hhmm) return null;
  const parts = hhmm.trim().split(':');
  if (parts.length < 2) return null;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function toIsoDateLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Check whether a physical venue with fixed opening_hours is open across [start, end].
 * Opening hours keys match Python `datetime.weekday()`: '0' = Monday ... '6' = Sunday.
 */
export function isVenueOpenAt(
  openingHours: OpeningHoursMap | null | undefined,
  openingHoursOnRequest: boolean | undefined,
  start: Date,
  end?: Date
): boolean {
  if (openingHoursOnRequest) return false;
  if (!openingHours || typeof openingHours !== 'object') return true;
  const keys = Object.keys(openingHours);
  if (keys.length === 0) return true;

  // Convert JS getDay() (0=Sun..6=Sat) -> Python weekday (0=Mon..6=Sun)
  const pyWeekday = String((start.getDay() + 6) % 7);
  const cfg = openingHours[pyWeekday];
  if (!cfg || cfg.is_open === false) return false;

  const openMin = parseMinutesOfDay(cfg.open);
  const closeMinRaw = parseMinutesOfDay(cfg.close);
  if (openMin === null || closeMinRaw === null) return true;

  const closeMin = closeMinRaw <= openMin ? closeMinRaw + 24 * 60 : closeMinRaw;
  const startMin = start.getHours() * 60 + start.getMinutes();
  const checkEnd = end && end.getTime() > start.getTime() ? end : new Date(start.getTime() + 60_000);
  const diffMin = Math.max(1, Math.round((checkEnd.getTime() - start.getTime()) / 60_000));
  const endMin = startMin + diffMin;

  return startMin >= openMin && endMin <= closeMin;
}

export interface ResolveClubTableStatusInput {
  tableId: string;
  isActive?: boolean;
  /** Optional server-computed live status when evaluating 'live' mode */
  serverLiveStatus?: string | null;
  serverOccupiedUntil?: string | null;
  mode: 'live' | 'schedule';
  checkStart: Date;
  checkEnd: Date;
  openingHours?: OpeningHoursMap | null;
  openingHoursOnRequest?: boolean;
  bookings?: TableBookingEntry[];
  blockers?: TableBlockerEntry[];
  /** Only treat approved bookings as occupying in live mode (default true in live, false in schedule) */
  approvedOnly?: boolean;
}

export interface ResolvedTableStatus {
  status: TableStatus;
  occupiedUntil: string | null;
}

/**
 * Single source of truth for evaluating TacticalTable status across Storefront,
 * Club Management, and Live Storefront Preview.
 *
 * Rules:
 * 1. Inactive table -> 'offline'
 * 2. Overlapping booking -> 'occupied'
 * 3. Explicit blocker covering [checkStart, checkEnd] -> 'offline'
 * 4. Club is `opening_hours_on_request` -> 'on_request' (never 'free'!)
 * 5. Club is closed according to `opening_hours` -> 'offline' (never 'free'!)
 * 6. Otherwise -> 'free'
 */
export function resolveClubTableStatus({
  tableId,
  isActive = true,
  serverLiveStatus,
  serverOccupiedUntil,
  mode,
  checkStart,
  checkEnd,
  openingHours,
  openingHoursOnRequest = false,
  bookings = [],
  blockers = [],
  approvedOnly,
}: ResolveClubTableStatusInput): ResolvedTableStatus {
  if (isActive === false) {
    return { status: 'offline', occupiedUntil: null };
  }

  // In live mode, trust an explicit non-free serverLiveStatus when present,
  // but still enforce opening_hours_on_request and local opening_hours / blockers.
  if (mode === 'live' && serverLiveStatus === 'occupied') {
    return { status: 'occupied', occupiedUntil: serverOccupiedUntil ?? null };
  }

  // Check bookings overlap
  const requireApproved = approvedOnly ?? mode === 'live';
  for (const b of bookings) {
    if (b.table_id !== tableId) continue;
    if (requireApproved) {
      const isApp = b.is_approved === true || b.status === 'Approved';
      if (!isApp) continue;
    }
    const bStart = new Date(b.start_time);
    const bEnd = new Date(b.end_time);
    if (Number.isNaN(bStart.getTime()) || Number.isNaN(bEnd.getTime())) continue;
    const overlaps =
      mode === 'live'
        ? bStart <= checkStart && checkStart <= bEnd
        : checkStart < bEnd && checkEnd > bStart;
    if (overlaps) {
      return { status: 'occupied', occupiedUntil: b.end_time };
    }
  }

  // Check explicit table blockers on target date
  const targetDateStr = toIsoDateLocal(checkStart);
  for (const blk of blockers) {
    if (!blk.is_blocked || blk.specific_date !== targetDateStr) continue;
    if (!blk.open_time || !blk.close_time) {
      return { status: 'offline', occupiedUntil: null };
    }
    const blkStart = new Date(`${targetDateStr}T${blk.open_time}:00`);
    const blkEnd = new Date(`${targetDateStr}T${blk.close_time}:00`);
    if (Number.isNaN(blkStart.getTime()) || Number.isNaN(blkEnd.getTime())) continue;
    const overlaps =
      mode === 'live'
        ? blkStart <= checkStart && checkStart <= blkEnd
        : checkStart < blkEnd && checkEnd > blkStart;
    if (overlaps) {
      return { status: 'offline', occupiedUntil: null };
    }
  }

  if (mode === 'live' && serverLiveStatus === 'offline') {
    return { status: 'offline', occupiedUntil: null };
  }

  if (openingHoursOnRequest) {
    return { status: 'on_request', occupiedUntil: null };
  }

  if (mode === 'live' && serverLiveStatus === 'on_request') {
    return { status: 'on_request', occupiedUntil: null };
  }

  const venueOpen = isVenueOpenAt(
    openingHours,
    false,
    checkStart,
    mode === 'schedule' ? checkEnd : undefined
  );
  if (!venueOpen) {
    return { status: 'offline', occupiedUntil: null };
  }

  return { status: 'free', occupiedUntil: null };
}
