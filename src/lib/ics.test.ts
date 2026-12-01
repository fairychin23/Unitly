import { describe, expect, it } from 'vitest';
import type { Subject } from '../types/schedule';
import {
  buildIcs,
  countEvents,
  defaultSemesterDates,
  escapeText,
  firstOccurrence,
  foldLine,
} from './ics';

const subject = (over: Partial<Subject> = {}): Subject => ({
  code: 'CS 3142',
  title: 'ALGORITHMS AND COMPLEXITY',
  units: 3,
  colorIndex: 0,
  meetings: [
    { day: 'M', start: 630, end: 720, room: 'C502' },
    { day: 'W', start: 630, end: 720, room: 'C502' },
  ],
  ...over,
});

const unfold = (ics: string) => ics.replace(/\r\n /g, '');

describe('buildIcs', () => {
  const ics = buildIcs(
    [subject()],
    { start: '2026-12-01', end: '2026-12-18' },
    new Date(Date.UTC(2026, 11, 1, 3, 4, 5)),
  );

  it('writes one weekly event per time slot, in Manila time', () => {
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    // Dec 1 2026 is a Tuesday, so the first class is Wednesday Dec 2.
    expect(ics).toContain('DTSTART;TZID=Asia/Manila:20261202T103000');
    expect(ics).toContain('DTEND;TZID=Asia/Manila:20261202T120000');
    // Last day 23:59:59 Manila = 15:59:59 UTC.
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20261218T155959Z');
    expect(ics).toContain('LOCATION:C502');
    expect(ics).toContain('DTSTAMP:20261201T030405Z');
    expect(unfold(ics)).toContain('SUMMARY:CS 3142 · Algorithms and Complexity');
  });

  it('uses CRLF line endings and folds long lines', () => {
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  });

  it('splits different times into separate events', () => {
    const s = subject({
      meetings: [
        { day: 'T', start: 900, end: 990, room: 'F504' },
        { day: 'Th', start: 900, end: 990, room: 'F504' },
        { day: 'S', start: 480, end: 660, room: 'LAB' },
      ],
    });
    expect(countEvents([s])).toBe(2);
    const out = buildIcs([s], { start: '2026-12-01', end: '2026-12-18' });
    expect(out).toContain('BYDAY=TU,TH');
    expect(out).toContain('BYDAY=SA');
  });

  it('skips slots that never happen before the end date', () => {
    const out = buildIcs([subject()], { start: '2026-12-01', end: '2026-12-01' });
    expect(out).not.toContain('BEGIN:VEVENT');
  });
});

describe('helpers', () => {
  it('escapes commas, semicolons, backslashes and newlines', () => {
    expect(escapeText('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne');
  });

  it('folds without breaking multi-byte characters', () => {
    const line = 'SUMMARY:' + '·'.repeat(60);
    const folded = foldLine(line);
    expect(folded.replace(/\r\n /g, '')).toBe(line);
    expect(folded.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  });

  it('finds the first matching weekday', () => {
    const tue = new Date(Date.UTC(2026, 11, 1));
    expect(firstOccurrence(tue, ['T']).getUTCDate()).toBe(1);
    expect(firstOccurrence(tue, ['M']).getUTCDate()).toBe(7);
  });

  it('defaults to the current term, starting today mid-term', () => {
    expect(defaultSemesterDates(new Date(2026, 11, 1))).toEqual({
      start: '2026-12-01',
      end: '2026-12-12',
    });
    expect(defaultSemesterDates(new Date(2027, 0, 2))).toEqual({
      start: '2027-01-12',
      end: '2027-05-15',
    });
  });
});
