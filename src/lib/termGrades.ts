/**
 * Course grade from term (grading-period) scores.
 *
 * AdDU default:
 * - each term grade is transmuted on a base of 40: (total score ÷ total possible) × 60 + 40,
 *   so a zero is 40 and a perfect score is 100;
 * - the four terms (Prelim, Midterm, Pre-final, Finals) are weighted equally, since the
 *   university leaves the weights to each course syllabus;
 * - the final percentage maps to letter grades by AdDU Academic Policies section 14:
 *   A 92–100, B+ 88–91, B 84–87, C+ 80–83, C 76–79, D 72–75, F below 72.
 */

export interface TermItem {
  id: string;
  name: string;
  score: number | null;
  total: number | null;
}

export interface Term {
  id: string;
  name: string;
  /** Relative weight, in percent. Weights don't have to add up to 100; they're normalised. */
  weight: number;
  items: TermItem[];
}

export interface GradeSettings {
  /** Transmutation base: 40 for AdDU's base-40, 0 for a plain percentage. */
  base: number;
  /** Round the final percentage to a whole number before reading the letter grade. */
  roundFinal: boolean;
}

export interface GradeCalcState {
  course: string;
  settings: GradeSettings;
  terms: Term[];
}

export const LETTER_BANDS = [
  { letter: 'A', min: 92, points: 4 },
  { letter: 'B+', min: 88, points: 3.5 },
  { letter: 'B', min: 84, points: 3 },
  { letter: 'C+', min: 80, points: 2.5 },
  { letter: 'C', min: 76, points: 2 },
  { letter: 'D', min: 72, points: 1 },
  { letter: 'F', min: 0, points: 0 },
] as const;

export const PASSING = 72;

export const DEFAULT_TERM_NAMES = ['Prelim', 'Midterm', 'Pre-final', 'Finals'] as const;

const EPS = 1e-9;

export const newId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export function newItem(name = ''): TermItem {
  return { id: newId('item'), name, score: null, total: null };
}

/** The AdDU default: four equally weighted terms on base-40. */
export function defaultGradeState(): GradeCalcState {
  return {
    course: '',
    settings: { base: 40, roundFinal: false },
    terms: DEFAULT_TERM_NAMES.map((name) => ({
      id: newId('term'),
      name,
      weight: 25,
      items: [newItem()],
    })),
  };
}

/** Raw fraction (0–1) → transmuted percentage on the given base. */
export function transmute(fraction: number, base: number): number {
  return fraction * (100 - base) + base;
}

/** Inverse of transmute: the raw fraction (0–1) needed for a transmuted percentage. */
export function rawNeeded(percent: number, base: number): number {
  return (percent - base) / (100 - base);
}

export interface TermResult {
  /** Σ score ÷ Σ total over items with both filled in, or null if none. */
  fraction: number | null;
  /** Transmuted term grade, or null if the term has no scores yet. */
  grade: number | null;
  scored: number;
  possible: number;
}

export function termResult(term: Term, base: number): TermResult {
  let scored = 0;
  let possible = 0;
  for (const it of term.items) {
    if (it.score === null || it.total === null || !(it.total > 0)) continue;
    scored += it.score;
    possible += it.total;
  }
  const fraction = possible > 0 ? scored / possible : null;
  return {
    fraction,
    grade: fraction === null ? null : transmute(fraction, base),
    scored,
    possible,
  };
}

export function letterFor(percent: number): (typeof LETTER_BANDS)[number] {
  return LETTER_BANDS.find((b) => percent + EPS >= b.min) ?? LETTER_BANDS[LETTER_BANDS.length - 1];
}

export interface CourseResult {
  terms: TermResult[];
  /** Weighted average of the terms with scores so far (a projection if some are empty). */
  percent: number | null;
  /** The percentage the letter is read from (rounded when roundFinal is on). */
  graded: number | null;
  letter: string | null;
  points: number | null;
  passing: boolean | null;
  /** Share of the total weight that has scores (0–1). */
  weightDone: number;
}

export function courseResult(state: GradeCalcState): CourseResult {
  const { base, roundFinal } = state.settings;
  const terms = state.terms.map((t) => termResult(t, base));
  const totalWeight = state.terms.reduce((s, t) => s + Math.max(0, t.weight), 0);
  let weighted = 0;
  let doneWeight = 0;
  state.terms.forEach((t, i) => {
    const g = terms[i].grade;
    if (g === null || !(t.weight > 0)) return;
    weighted += g * t.weight;
    doneWeight += t.weight;
  });
  const percent = doneWeight > 0 ? weighted / doneWeight : null;
  const graded = percent === null ? null : roundFinal ? Math.round(percent + EPS) : percent;
  const band = graded === null ? null : letterFor(graded);
  return {
    terms,
    percent,
    graded,
    letter: band?.letter ?? null,
    points: band?.points ?? null,
    passing: graded === null ? null : graded + EPS >= PASSING,
    weightDone: totalWeight > 0 ? doneWeight / totalWeight : 0,
  };
}

export interface Needed {
  /** Average term grade needed across the remaining terms. */
  termGrade: number;
  /** The same as a raw score fraction (0–1), before transmutation. */
  raw: number;
  /** False when even perfect scores can't reach it; true when it's already guaranteed. */
  reachable: boolean;
  guaranteed: boolean;
}

/**
 * The average grade needed in the terms that have no scores yet to finish at `targetPercent`.
 * Returns null when every term already has scores (nothing left to plan).
 */
export function neededForTarget(state: GradeCalcState, targetPercent: number): Needed | null {
  const { base } = state.settings;
  let doneWeighted = 0;
  let remainingWeight = 0;
  let totalWeight = 0;
  for (const t of state.terms) {
    if (!(t.weight > 0)) continue;
    totalWeight += t.weight;
    const g = termResult(t, base).grade;
    if (g === null) remainingWeight += t.weight;
    else doneWeighted += g * t.weight;
  }
  if (remainingWeight === 0 || totalWeight === 0) return null;
  const termGrade = (targetPercent * totalWeight - doneWeighted) / remainingWeight;
  return {
    termGrade,
    raw: rawNeeded(termGrade, base),
    reachable: termGrade <= 100 + EPS,
    guaranteed: termGrade <= base + EPS,
  };
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** Validate saved data; falls back to the AdDU default for anything unusable. */
export function sanitizeGradeState(v: unknown): GradeCalcState {
  const fallback = defaultGradeState();
  if (!isObj(v) || !Array.isArray(v.terms)) return fallback;
  const settings = isObj(v.settings) ? v.settings : {};
  const base = num(settings.base);
  const terms: Term[] = v.terms.filter(isObj).map((t) => ({
    id: typeof t.id === 'string' ? t.id : newId('term'),
    name: typeof t.name === 'string' ? t.name : 'Term',
    weight: Math.max(0, num(t.weight) ?? 0),
    items: (Array.isArray(t.items) ? t.items : []).filter(isObj).map((it) => ({
      id: typeof it.id === 'string' ? it.id : newId('item'),
      name: typeof it.name === 'string' ? it.name : '',
      score: num(it.score),
      total: num(it.total),
    })),
  }));
  return {
    course: typeof v.course === 'string' ? v.course : '',
    settings: {
      base: base !== null && base >= 0 && base < 100 ? base : 40,
      roundFinal: settings.roundFinal === true,
    },
    terms: terms.length ? terms : fallback.terms,
  };
}
