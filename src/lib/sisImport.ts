import type { Program } from '../types/curriculum';
import { parseGrade } from './grades';
import { emptyState, type CustomSubject, type ProgramState } from './storage';

/** One row of the AdDU SIS "Curriculum / Grades" table. */
export interface SisRow {
  year: number; // 0 when the year level couldn't be read
  semester: number; // 1, 2, 3 (Summer / Intersession); 0 when unknown
  code: string;
  title: string;
  units: number;
  /** Canonical mark ("A", "B+", "W"...) or "" when the SIS shows no grade yet. */
  grade: string;
}

export interface SisParseResult {
  rows: SisRow[];
  /** Non-empty lines that weren't the header and couldn't be read as a subject. */
  skipped: string[];
}

const GRADE_TOKEN = '(?:A|B\\+|B|C\\+|C|D|FD|F|WP|W|S|U|INC|\\d(?:\\.\\d+)?)';
const CODE = '[A-Za-z]{1,6}\\s?\\d{1,5}[A-Za-z]?';
/** Fallback for pastes where the tabs became runs of spaces. */
const SPACED_ROW = new RegExp(
  `^(\\d)\\s*(?:st|nd|rd|th)\\s*Yr\\.?\\s+(1st\\s+Semester|2nd\\s+Semester|Summer|Intersession)\\s+(${CODE})\\s+(.+?)\\s+(\\d+(?:\\.\\d+)?)` +
    `(?:\\s+(${GRADE_TOKEN}))?(?:\\s+(${CODE}(?:\\s*,\\s*${CODE})*))?\\s*$`,
  'i',
);

export function parseYear(cell: string): number {
  const m = /(\d)/.exec(cell);
  return m ? Number(m[1]) : 0;
}

export function parseSemester(cell: string): number {
  const c = cell.toLowerCase();
  if (/summer|intersession|mid-?year/.test(c)) return 3;
  if (/\b1(st)?\b|first/.test(c)) return 1;
  if (/\b2(nd)?\b|second/.test(c)) return 2;
  return 0;
}

const isHeader = (line: string) => /subj\.?\s*no|descriptive\s+title/i.test(line);

function toRow(
  year: string,
  sem: string,
  code: string,
  title: string,
  units: string,
  grade: string,
): SisRow | null {
  const u = Number(units);
  if (!code.trim() || !Number.isFinite(u) || u < 0) return null;
  const g = parseGrade(grade);
  return {
    year: parseYear(year),
    semester: parseSemester(sem),
    code: code.trim().replace(/\s+/g, ' '),
    title: title.trim().replace(/\s+/g, ' '),
    units: u,
    grade: g.valid ? g.mark : '',
  };
}

/** Read the table copied from the SIS. Tab-separated is expected; space-separated is a best effort. */
export function parseSis(text: string): SisParseResult {
  const rows: SisRow[] = [];
  const skipped: string[] = [];

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\u00a0/g, ' ');
    if (!line.trim() || isHeader(line)) continue;

    let row: SisRow | null = null;
    const cells = line.split('\t').map((c) => c.trim());
    if (cells.length >= 5) {
      const [year, sem, code, title, units, grade = ''] = cells;
      row = toRow(year, sem, code, title, units, grade);
    } else {
      const m = SPACED_ROW.exec(line.trim());
      if (m) row = toRow(m[1], m[2], m[3], m[4], m[5], m[6] ?? '');
    }

    if (row) rows.push(row);
    else skipped.push(line.trim());
  }

  return { rows, skipped };
}

export const normCode = (code: string) => code.toUpperCase().replace(/\s+/g, '');

const STOP = new Set(['AND', 'OF', 'THE', 'IN', 'FOR', 'TO', 'A', 'AN', 'WITH', 'ON']);
/** Words that mark a different component of the same course; these must agree. */
const PARTS = new Set(['LEC', 'LAB', 'LABORATORY', 'LECTURE', 'RLE']);

const titleWords = (t: string) =>
  t
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .split(' ')
    .filter((w) => w && !STOP.has(w));

/**
 * Whether two titles name the same subject, allowing small wording changes
 * ("Child, and Adolescent" vs "Child, Adolescent", "PATH-FIT I" vs "PATHFIT 1" aside).
 * Uses word overlap (Dice ≥ 0.6) and requires Lec / Lab / RLE to agree.
 */
export function sameSubjectTitle(a: string, b: string): boolean {
  const wa = titleWords(a);
  const wb = titleWords(b);
  if (!wa.length || !wb.length) return true; // nothing to compare against: trust the code
  const pa = wa
    .filter((w) => PARTS.has(w))
    .sort()
    .join();
  const pb = wb
    .filter((w) => PARTS.has(w))
    .sort()
    .join();
  if (pa !== pb) return false;
  const sb = new Set(wb);
  const shared = new Set(wa.filter((w) => sb.has(w))).size;
  return (2 * shared) / (new Set(wa).size + sb.size) >= 0.6;
}

const sectionKey = (r: { year: number; semester: number }) =>
  r.year > 0 && r.semester > 0 ? `${r.year}-${r.semester}` : 'other';

/** Share of the pasted subject codes that appear anywhere in each program, best first. */
export function rankPrograms(
  programs: Program[],
  rows: SisRow[],
): { program: Program; score: number }[] {
  const codes = new Set(rows.map((r) => normCode(r.code)));
  if (!codes.size) return [];
  return programs
    .map((program) => {
      const own = new Set(
        program.years.flatMap((y) =>
          y.semesters.flatMap((s) => s.subjects.map((x) => normCode(x.code))),
        ),
      );
      let hits = 0;
      for (const c of codes) if (own.has(c)) hits++;
      return { program, score: hits / codes.size };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
}

export interface SisImportResult {
  state: ProgramState;
  /** SIS subjects placed on an existing curriculum subject in the same semester. */
  matched: number;
  /** SIS subjects added as custom subjects (not in this curriculum, or in a different semester). */
  added: number;
  /** Curriculum subjects hidden because they aren't on the SIS. */
  hidden: number;
  graded: number;
  /** Semesters marked Completed because the SIS already shows grades for them. */
  completedSections: number;
}

let seq = 0;
const newId = () =>
  `custom-${Date.now().toString(36)}-${(seq++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/**
 * Build a fresh plan that mirrors the SIS: same subjects, same semesters, same grades.
 * Curriculum subjects are reused when the code sits in the same semester; everything else
 * becomes a custom subject, and curriculum subjects missing from the SIS are hidden (restorable).
 */
export function buildSisState(program: Program, rows: SisRow[]): SisImportResult {
  const state = emptyState();

  // Curriculum subjects per section, queued by code so duplicates are consumed once each.
  const bySection = new Map<string, Map<string, { id: string; units: number; title: string }[]>>();
  const allIds: string[] = [];
  for (const y of program.years)
    for (const s of y.semesters) {
      const key = sectionKey({ year: y.year, semester: s.semester });
      const codes =
        bySection.get(key) ?? new Map<string, { id: string; units: number; title: string }[]>();
      for (const sub of s.subjects) {
        const c = normCode(sub.code);
        codes.set(c, [...(codes.get(c) ?? []), { id: sub.id, units: sub.units, title: sub.title }]);
        allIds.push(sub.id);
      }
      bySection.set(key, codes);
    }

  const used = new Set<string>();
  let matched = 0;
  let added = 0;
  let graded = 0;

  for (const row of rows) {
    const key = sectionKey(row);
    // Same code is not enough: curriculum revisions reuse codes for different subjects.
    const hit = bySection
      .get(key)
      ?.get(normCode(row.code))
      ?.find((x) => !used.has(x.id) && sameSubjectTitle(x.title, row.title));
    let id: string;
    if (hit) {
      id = hit.id;
      used.add(id);
      if (hit.units !== row.units) state.unitOverrides[id] = row.units;
      matched++;
    } else {
      id = newId();
      const custom: CustomSubject = {
        id,
        code: row.code,
        title: row.title,
        units: row.units,
        imported: true,
      };
      (state.custom[key] ??= []).push(custom);
      added++;
    }
    if (row.grade) {
      state.grades[id] = row.grade;
      graded++;
      if (key !== 'other') state.completed[key] = true;
    }
  }

  let hidden = 0;
  for (const id of allIds)
    if (!used.has(id) && !state.removed[id]) {
      state.removed[id] = true;
      hidden++;
    }

  return {
    state,
    matched,
    added,
    hidden,
    graded,
    completedSections: Object.keys(state.completed).length,
  };
}
