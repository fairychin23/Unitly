/** AdDU grade scale. */
export const GRADE_POINTS: Record<string, number> = {
  A: 4,
  "B+": 3.5,
  B: 3,
  "C+": 2.5,
  C: 2,
  D: 1,
  F: 0,
  FD: 0,
};

/** Marks that carry no quality points and are excluded from the QPI denominator. */
export const NEUTRAL_MARKS = ["W", "WP", "S", "U", "INC"] as const;

export const NEUTRAL_LABELS: Record<string, string> = {
  W: "Withdrawn",
  WP: "Withdrawn with Permission",
  S: "Satisfactory",
  U: "Unsatisfactory",
  INC: "Incomplete",
  FD: "Failure Debarred",
};

/** Failing marks. Any of these rules out graduation honors and the semester's Dean's or President's List. */
export const FAILING_MARKS = ["F", "FD"] as const;

export function isFailing(mark: string): boolean {
  return (FAILING_MARKS as readonly string[]).includes(mark);
}

/**
 * Arrupe Social Formation (ASF) and NSTP grades are not included in the QPI computation
 * (AdDU Academic Policies 17.5), even though the curriculum gives them units.
 */
const QPI_EXCLUDED_CODE = /^\s*(ASF|NSTP)\b/i;

export function isExcludedFromQpi(code: string): boolean {
  return QPI_EXCLUDED_CODE.test(code);
}

/** Order used by the tap-to-pick grade popover. */
export const NUMERIC_GRADES = ["A", "B+", "B", "C+", "C", "D", "F", "FD"] as const;

const NUMBER_TO_LETTER: Record<string, string> = {
  "4": "A",
  "3.5": "B+",
  "3": "B",
  "2.5": "C+",
  "2": "C",
  "1": "D",
  "0": "F",
};

export interface ParsedGrade {
  /** Canonical mark ("A", "B+", "W", ...) or "" for blank. */
  mark: string;
  /** Grade points, or null when the mark doesn't count toward QPI (blank, neutral, invalid). */
  points: number | null;
  valid: boolean;
}

/** Parse what a student typed: letters ("a", "b+"), numbers ("4", "3.50"), or neutral marks. */
export function parseGrade(input: string | undefined | null): ParsedGrade {
  const raw = (input ?? "").trim().toUpperCase().replace(/\s+/g, "");
  if (raw === "") return { mark: "", points: null, valid: true };

  if (raw in GRADE_POINTS) return { mark: raw, points: GRADE_POINTS[raw], valid: true };
  if ((NEUTRAL_MARKS as readonly string[]).includes(raw)) return { mark: raw, points: null, valid: true };

  if (/^\d+(\.\d+)?$/.test(raw)) {
    const key = String(Number(raw));
    const letter = NUMBER_TO_LETTER[key];
    if (letter) return { mark: letter, points: GRADE_POINTS[letter], valid: true };
  }

  return { mark: raw, points: null, valid: false };
}
