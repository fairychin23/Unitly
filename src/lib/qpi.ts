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
 * Honors cutoffs (standard Ateneo values). Check these against the current AdDU
 * Student Handbook; extra rules such as minimum grades are not applied here.
 */
export const HONORS = [
  { min: 3.85, label: "Summa Cum Laude" },
  { min: 3.65, label: "Magna Cum Laude" },
  { min: 3.45, label: "Cum Laude" },
] as const;

export const DEANS_LIST_MIN = 3.35;

/** Small epsilon so floating-point noise (e.g. 3.4499999) can't push a value across a cutoff. */
const EPS = 1e-9;

export function latinHonor(qpi: number | null): string | null {
  if (qpi === null) return null;
  return HONORS.find((h) => qpi + EPS >= h.min)?.label ?? null;
}

export function isDeansList(qpi: number | null): boolean {
  return qpi !== null && qpi + EPS >= DEANS_LIST_MIN;
}

/** 2 decimals rounded by default; precise mode shows 4 decimals truncated (never flatters). */
export function formatQpi(qpi: number | null, precise = false): string {
  if (qpi === null) return "—";
  if (precise) return (Math.floor(qpi * 10000 + EPS) / 10000).toFixed(4);
  return qpi.toFixed(2);
}

export function formatUnits(units: number): string {
  return Number.isInteger(units) ? String(units) : units.toFixed(1);
}
