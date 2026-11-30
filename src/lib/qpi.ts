export interface QpiRow {
  units: number;
  points: number | null;
}

export interface QpiResult {
  qpi: number | null;
  gradedUnits: number;
  qualityPoints: number;
}

/** QPI = Σ(points × units) / Σ units, over rows with a numeric grade and units > 0. */
export function computeQpi(rows: QpiRow[]): QpiResult {
  let gradedUnits = 0;
  let qualityPoints = 0;
  for (const r of rows) {
    if (r.points === null || !(r.units > 0)) continue;
    gradedUnits += r.units;
    qualityPoints += r.points * r.units;
  }
  return {
    qpi: gradedUnits > 0 ? qualityPoints / gradedUnits : null,
    gradedUnits,
    qualityPoints,
  };
}

/**
 * AdDU Academic Policies (addu.edu.ph/academic-policies), sections 15 and 20:
 * - the QPI is rounded off to four decimal places, and cutoffs are read against that value;
 * - graduation honors need a cumulative QPI in range and no F or FD in any subject
 *   (plus 80% of courses taken at AdDU, which the calculator can't know);
 * - President's and Dean's List need a semestral QPI in range, at least 15 units that
 *   semester, and no F or FD.
 */
export const HONORS = [
  { min: 3.8, label: "Summa Cum Laude" },
  { min: 3.6, label: "Magna Cum Laude" },
  { min: 3.4, label: "Cum Laude" },
] as const;

export const SEMESTER_LISTS = [
  { min: 3.7, label: "President's List" },
  { min: 3.4, label: "Dean's List" },
] as const;

export const LIST_MIN_UNITS = 15;

/** Small epsilon so floating-point noise (e.g. 3.39999999) can't decide a rounding or a cutoff. */
const EPS = 1e-9;

/** The QPI as AdDU states it: rounded off to four decimal places. */
export function roundQpi(qpi: number): number {
  return Math.round(qpi * 10000 + EPS) / 10000;
}

/** Latin honor for a cumulative QPI; none if any subject has an F or FD. */
export function latinHonor(qpi: number | null, hasFailure = false): string | null {
  if (qpi === null || hasFailure) return null;
  const q = roundQpi(qpi);
  return HONORS.find((h) => q + EPS >= h.min)?.label ?? null;
}

/** President's List or Dean's List for one semester, or null if it doesn't qualify. */
export function semesterList(qpi: number | null, gradedUnits: number, hasFailure = false): string | null {
  if (qpi === null || hasFailure || gradedUnits + EPS < LIST_MIN_UNITS) return null;
  const q = roundQpi(qpi);
  return SEMESTER_LISTS.find((l) => q + EPS >= l.min)?.label ?? null;
}

/** 2 decimals by default; precise mode shows the official 4-decimal rounded QPI. */
export function formatQpi(qpi: number | null, precise = false): string {
  if (qpi === null) return "—";
  if (precise) return roundQpi(qpi).toFixed(4);
  return qpi.toFixed(2);
}

export function formatUnits(units: number): string {
  return Number.isInteger(units) ? String(units) : units.toFixed(1);
}
