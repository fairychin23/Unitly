import { isExcludedFromQpi, isFailing, parseGrade } from './grades';
import {
  computeQpi,
  LIST_MIN_UNITS,
  roundQpi,
  SEMESTER_LISTS,
  semesterList,
  type QpiResult,
} from './qpi';

/** One subject in the quick semester calculator. */
export interface SemRow {
  id: string;
  code: string;
  units: number;
  grade: string;
}

export interface SemesterState {
  /** e.g. "1st Semester 2026–2027" */
  term: string;
  rows: SemRow[];
}

export const newRowId = () =>
  `sem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const blankRow = (code = '', units = 3): SemRow => ({
  id: newRowId(),
  code,
  units,
  grade: '',
});

/** AdDU's year runs August–May: Aug–Dec is 1st Sem, Jan–May 2nd Sem, Jun–Jul Summer. */
export function currentTermLabel(now = new Date()): string {
  const m = now.getMonth() + 1;
  const y = now.getFullYear();
  if (m >= 8) return `1st Semester ${y}–${y + 1}`;
  if (m <= 5) return `2nd Semester ${y - 1}–${y}`;
  return `Summer ${y}`;
}

export const defaultSemesterState = (): SemesterState => ({
  term: currentTermLabel(),
  rows: Array.from({ length: 5 }, () => blankRow()),
});

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export function sanitizeSemesterState(v: unknown): SemesterState {
  if (!isObj(v)) return defaultSemesterState();
  const rows = Array.isArray(v.rows)
    ? v.rows.filter(
        (r): r is SemRow =>
          isObj(r) &&
          typeof r.id === 'string' &&
          typeof r.code === 'string' &&
          typeof r.grade === 'string' &&
          typeof r.units === 'number' &&
          Number.isFinite(r.units) &&
          r.units >= 0,
      )
    : [];
  return {
    term: typeof v.term === 'string' ? v.term : currentTermLabel(),
    rows: rows.map(({ id, code, units, grade }) => ({ id, code, units, grade })),
  };
}

export interface SemesterResult extends QpiResult {
  /** Units that carry credit this semester (graded or not), excluding ASF/NSTP. */
  totalUnits: number;
  hasFailure: boolean;
  /** "President's List" / "Dean's List" when the semester qualifies. */
  list: string | null;
  /** What's still missing for the next list, in plain words; null when nothing to say. */
  hint: string | null;
}

export function computeSemester(rows: SemRow[]): SemesterResult {
  const scored = rows.map((r) => {
    const g = parseGrade(r.grade);
    const excluded = isExcludedFromQpi(r.code);
    return { units: r.units, points: excluded ? null : g.points, mark: g.mark, excluded };
  });
  const result = computeQpi(scored);
  const totalUnits = scored.reduce((t, r) => t + (r.excluded || !(r.units > 0) ? 0 : r.units), 0);
  const hasFailure = scored.some((r) => isFailing(r.mark));
  const list = semesterList(result.qpi, result.gradedUnits, hasFailure);

  let hint: string | null = null;
  if (result.qpi !== null && !hasFailure) {
    const q = roundQpi(result.qpi);
    const next = [...SEMESTER_LISTS].reverse().find((l) => q < l.min);
    if (result.gradedUnits < LIST_MIN_UNITS) {
      hint = `Lists need at least ${LIST_MIN_UNITS} graded units (${result.gradedUnits} so far).`;
    } else if (next && (!list || next.label !== list)) {
      hint = `${next.label} from ${next.min.toFixed(2)}.`;
    }
  } else if (hasFailure) {
    hint = 'An F or FD rules out the Dean’s and President’s List.';
  }

  return { ...result, totalUnits, hasFailure, list, hint };
}

/** Subjects from a pasted SIS schedule (code + units), ready to grade. */
export function rowsFromSchedule(subjects: { code: string; units: number }[]): SemRow[] {
  return subjects.map((s) => blankRow(s.code, s.units));
}
