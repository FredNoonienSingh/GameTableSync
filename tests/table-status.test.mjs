import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Pure unit tests for packages/ui/utils/tableStatus.ts.
 * Verifies the exact rules that keep closed and on-request stores from
 * ever showing their tables as 'free' / 'open'.
 */
const TABLE_STATUS_SRC = fs.readFileSync(
  path.join(process.cwd(), 'packages/ui/utils/tableStatus.ts'),
  'utf8'
);

// Verify source exports exist
test('packages/ui/utils/tableStatus.ts exports isVenueOpenAt and resolveClubTableStatus', () => {
  assert.match(TABLE_STATUS_SRC, /export function isVenueOpenAt/);
  assert.match(TABLE_STATUS_SRC, /export function resolveClubTableStatus/);
});

// Evaluate the TypeScript logic via Node's native type-stripping or direct mirror import
// Note: Node 22 supports --experimental-strip-types or we can import a stripped runtime copy in memory.
import vm from 'node:vm';

function loadTableStatusModule() {
  // Strip minimal TS annotations cleanly to run the exact source under Node 22
  const js = TABLE_STATUS_SRC
    .replace(/^import type .*$/gm, '')
    .replace(/export interface [\s\S]*?^\}/gm, '')
    .replace(/export type .*$/gm, '')
    .replace(/function parseMinutesOfDay\([^)]*\):\s*number \| null/g, 'function parseMinutesOfDay(hhmm)')
    .replace(/function toIsoDateLocal\([^)]*\):\s*string/g, 'function toIsoDateLocal(d)')
    .replace(/export function isVenueOpenAt\([\s\S]*?\):\s*boolean/g, 'function isVenueOpenAt(openingHours, openingHoursOnRequest, start, end)')
    .replace(/export function resolveClubTableStatus\(\{([\s\S]*?)\}:\s*ResolveClubTableStatusInput\):\s*ResolvedTableStatus/g, 'function resolveClubTableStatus({$1})');

  const sandbox = { Date, Number, String, Math, Object, exports: {} };
  vm.runInNewContext(
    `${js}\nexports.isVenueOpenAt = isVenueOpenAt; exports.resolveClubTableStatus = resolveClubTableStatus;`,
    sandbox
  );
  return sandbox.exports;
}

const { isVenueOpenAt, resolveClubTableStatus } = loadTableStatusModule();

const STANDARD_HOURS = {
  '0': { is_open: false, open: '12:00', close: '20:00' }, // Monday closed
  '1': { is_open: true, open: '14:00', close: '22:00' }, // Tuesday 14-22
  '2': { is_open: true, open: '14:00', close: '22:00' },
  '3': { is_open: true, open: '14:00', close: '22:00' },
  '4': { is_open: true, open: '14:00', close: '01:00' }, // Friday overnight until 01:00
  '5': { is_open: true, open: '10:00', close: '22:00' },
  '6': { is_open: false, open: '12:00', close: '18:00' }, // Sunday closed
};

test('On-request club tables resolve to on_request (never free)', () => {
  const tuesday16 = new Date('2026-12-29T16:00:00');
  const res = resolveClubTableStatus({
    tableId: 't1',
    mode: 'live',
    checkStart: tuesday16,
    checkEnd: tuesday16,
    openingHours: STANDARD_HOURS,
    openingHoursOnRequest: true,
    bookings: [],
    blockers: [],
  });
  assert.equal(res.status, 'on_request');
});

test('Closed store tables resolve to offline (never free)', () => {
  // Monday (closed day)
  const monday16 = new Date('2026-12-28T16:00:00');
  const resClosedDay = resolveClubTableStatus({
    tableId: 't1',
    mode: 'live',
    checkStart: monday16,
    checkEnd: monday16,
    openingHours: STANDARD_HOURS,
    openingHoursOnRequest: false,
  });
  assert.equal(resClosedDay.status, 'offline');

  // Tuesday 11:00 (before 14:00 open)
  const tuesday11 = new Date('2026-12-29T11:00:00');
  const resBeforeOpen = resolveClubTableStatus({
    tableId: 't1',
    mode: 'live',
    checkStart: tuesday11,
    checkEnd: tuesday11,
    openingHours: STANDARD_HOURS,
    openingHoursOnRequest: false,
  });
  assert.equal(resBeforeOpen.status, 'offline');
});

test('Open store with no booking or blocker resolves to free, and overnight hours work', () => {
  const tuesday16 = new Date('2026-12-29T16:00:00');
  const res = resolveClubTableStatus({
    tableId: 't1',
    mode: 'live',
    checkStart: tuesday16,
    checkEnd: tuesday16,
    openingHours: STANDARD_HOURS,
    openingHoursOnRequest: false,
  });
  assert.equal(res.status, 'free');

  // Friday 22:00 - 00:30 (overnight close 01:00)
  const fri22 = new Date('2027-01-01T22:00:00');
  const sat0030 = new Date('2027-01-02T00:30:00');
  assert.equal(isVenueOpenAt(STANDARD_HOURS, false, fri22, sat0030), true);
});

test('Explicit table blocker overrides on_request and open hours to offline', () => {
  const tuesday16 = new Date('2026-12-29T16:00:00');
  const res = resolveClubTableStatus({
    tableId: 't1',
    mode: 'live',
    checkStart: tuesday16,
    checkEnd: tuesday16,
    openingHoursOnRequest: true,
    blockers: [{ specific_date: '2026-12-29', open_time: '15:00', close_time: '19:00', is_blocked: true }],
  });
  assert.equal(res.status, 'offline');
});

test('Active approved booking resolves to occupied with occupiedUntil timestamp', () => {
  const tuesday16 = new Date('2026-12-29T16:00:00');
  const res = resolveClubTableStatus({
    tableId: 't1',
    mode: 'live',
    checkStart: tuesday16,
    checkEnd: tuesday16,
    openingHours: STANDARD_HOURS,
    bookings: [
      {
        table_id: 't1',
        start_time: '2026-12-29T15:00:00',
        end_time: '2026-12-29T18:00:00',
        status: 'Approved',
      },
    ],
  });
  assert.equal(res.status, 'occupied');
  assert.equal(res.occupiedUntil, '2026-12-29T18:00:00');
});
