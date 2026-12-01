import type { Day, Subject } from '../types/schedule';
import { titleCase } from './text';

/** Calendar file (iCalendar / .ics) export for a class schedule: one weekly event per time slot. */

const TZID = 'Asia/Manila';
/** Manila is UTC+8 all year (no daylight saving). */
const MANILA_OFFSET_MIN = 8 * 60;

const BYDAY: Record<Day, string> = {
  M: 'MO',
  T: 'TU',
  W: 'WE',
  Th: 'TH',
  F: 'FR',
  S: 'SA',
  Su: 'SU',
};
/** JS getUTCDay() index for each of our day codes. */
const JS_DAY: Record<Day, number> = { Su: 0, M: 1, T: 2, W: 3, Th: 4, F: 5, S: 6 };

export interface SemesterDates {
  /** First day of classes, "YYYY-MM-DD". */
  start: string;
  /** Last day of classes, "YYYY-MM-DD". */
  end: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "YYYY-MM-DD" → a Date at UTC midnight (used only as a calendar date). */
function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

const ymd = (d: Date) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
const hm = (minutes: number) => `${pad(Math.floor(minutes / 60))}${pad(minutes % 60)}00`;

/** Escape text values (RFC 5545 §3.3.11). */
export function escapeText(s: string): string {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/([,;])/g, '\\$1');
}

/** Fold lines longer than 75 octets (RFC 5545 §3.1), without splitting a UTF-8 character. */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = '';
  let bytes = 0;
  for (const ch of line) {
    const size = enc.encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74; // continuation lines start with a space
    if (bytes + size > limit) {
      parts.push(current);
      current = '';
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

/** The first date on or after `from` that falls on one of `days`. */
export function firstOccurrence(from: Date, days: Day[]): Date {
  const want = new Set(days.map((d) => JS_DAY[d]));
  const d = new Date(from);
  for (let i = 0; i < 7; i++) {
    if (want.has(d.getUTCDay())) return d;
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return d;
}

/** Group a subject's meetings that share a time and room, so MW 10:30 is one event repeating Mon and Wed. */
function slots(subject: Subject) {
  const map = new Map<string, { days: Day[]; start: number; end: number; room: string }>();
  for (const m of subject.meetings) {
    const key = `${m.start}-${m.end}-${m.room}`;
    const slot = map.get(key) ?? { days: [], start: m.start, end: m.end, room: m.room };
    if (!slot.days.includes(m.day)) slot.days.push(m.day);
    map.set(key, slot);
  }
  const order: Day[] = ['M', 'T', 'W', 'Th', 'F', 'S', 'Su'];
  return [...map.values()].map((s) => ({ ...s, days: order.filter((d) => s.days.includes(d)) }));
}

/** Number of weekly events the file will contain. */
export function countEvents(subjects: Subject[]): number {
  return subjects.reduce((n, s) => n + slots(s).length, 0);
}

export function buildIcs(subjects: Subject[], dates: SemesterDates, now = new Date()): string {
  const start = parseDate(dates.start);
  const end = parseDate(dates.end);
  // UNTIL must be in UTC when DTSTART has a TZID: 23:59:59 Manila on the last day.
  const untilUtc = new Date(
    end.getTime() + (24 * 60 - 1) * 60_000 + 59_000 - MANILA_OFFSET_MIN * 60_000,
  );
  const until = `${ymd(untilUtc)}T${pad(untilUtc.getUTCHours())}${pad(untilUtc.getUTCMinutes())}${pad(untilUtc.getUTCSeconds())}Z`;
  const stamp = `${ymd(now)}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Unitly//Class schedule//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Class schedule',
    `X-WR-TIMEZONE:${TZID}`,
    'BEGIN:VTIMEZONE',
    `TZID:${TZID}`,
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0800',
    'TZOFFSETTO:+0800',
    'TZNAME:PST',
    'END:STANDARD',
    'END:VTIMEZONE',
  ];

  for (const subject of subjects) {
    for (const slot of slots(subject)) {
      if (slot.days.length === 0) continue;
      const first = firstOccurrence(start, slot.days);
      if (first > end) continue;
      const day = ymd(first);
      const summary = `${subject.code} · ${titleCase(subject.title)}`;
      lines.push(
        'BEGIN:VEVENT',
        `UID:${subject.code.replace(/\s+/g, '')}-${slot.days.join('')}-${hm(slot.start)}-${dates.start}@unitly`,
        `DTSTAMP:${stamp}`,
        `DTSTART;TZID=${TZID}:${day}T${hm(slot.start)}`,
        `DTEND;TZID=${TZID}:${day}T${hm(slot.end)}`,
        `RRULE:FREQ=WEEKLY;BYDAY=${slot.days.map((d) => BYDAY[d]).join(',')};UNTIL=${until}`,
        `SUMMARY:${escapeText(summary)}`,
        ...(slot.room ? [`LOCATION:${escapeText(slot.room)}`] : []),
        `DESCRIPTION:${escapeText(`${subject.code}: ${titleCase(subject.title)} (${subject.units} units). Added from Unitly.`)}`,
        'END:VEVENT',
      );
    }
  }

  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

/**
 * Sensible default class dates: the current term's usual span, starting today if the term
 * is already under way (no need to fill the calendar with past weeks).
 */
export function defaultSemesterDates(today = new Date()): SemesterDates {
  const y = today.getFullYear();
  const m = today.getMonth() + 1;
  const iso = (yy: number, mm: number, dd: number) => `${yy}-${pad(mm)}-${pad(dd)}`;
  const todayIso = iso(y, m, today.getDate());
  let start: string;
  let end: string;
  if (m >= 8) [start, end] = [iso(y, 8, 4), iso(y, 12, 12)];
  else if (m <= 5) [start, end] = [iso(y, 1, 12), iso(y, 5, 15)];
  else [start, end] = [iso(y, 6, 8), iso(y, 7, 24)];
  return { start: todayIso > start && todayIso < end ? todayIso : start, end };
}
