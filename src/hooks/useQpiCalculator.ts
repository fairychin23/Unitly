import { useMemo } from "react";
import type { Program } from "../types/curriculum";
import { isExcludedFromQpi, isFailing, parseGrade, type ParsedGrade } from "../lib/grades";
import { computeQpi, type QpiResult } from "../lib/qpi";
import type { ProgramState } from "../lib/storage";

export interface RowView {
  id: string;
  code: string;
  title: string;
  units: number; // effective (after override)
  baseUnits: number;
  overridden: boolean;
  custom: boolean;
  /** Custom subject that came from an SIS import; rendered like a curriculum subject. */
  imported: boolean;
  gradeText: string;
  grade: ParsedGrade;
  /** Grade points that count toward QPI; null when blank, neutral, or the subject is excluded. */
  points: number | null;
  /** ASF or NSTP: graded, but never part of the QPI or the unit totals. */
  excluded: boolean;
}

export interface SectionView {
  key: string; // "1-2" or "other"
  year: number;
  semester: number;
  label: string;
  rows: RowView[];
  result: QpiResult;
  totalUnits: number;
  completed: boolean;
  hasGrades: boolean;
  /** Any F or FD in this semester, which rules out Dean's and President's List. */
  hasFailure: boolean;
  /** Curriculum subjects the student deleted from this semester, for restoring. */
  removed: { id: string; code: string; title: string }[];
}

export interface YearView {
  key: string;
  label: string;
  sections: SectionView[];
  result: QpiResult;
  totalUnits: number;
}

export interface QpiSummary {
  years: YearView[];
  cumulative: QpiResult;
  /** QPI using only semesters marked completed; null if none are marked. */
  actual: QpiResult | null;
  totalUnits: number;
  /** Any F or FD anywhere, which rules out graduation honors. */
  hasFailure: boolean;
}

export const OTHER_KEY = "other";

export function semesterLabel(sem: number): string {
  if (sem === 1) return "1st Semester";
  if (sem === 2) return "2nd Semester";
  if (sem === 3) return "Summer / Intersession";
  return `Term ${sem}`;
}

const ORDINAL = ["", "First", "Second", "Third", "Fourth", "Fifth", "Sixth"];
export const yearLabel = (y: number) => (ORDINAL[y] ? `${ORDINAL[y]} Year` : `Year ${y}`);

const creditUnits = (rows: RowView[]) => rows.reduce((t, r) => t + (r.units > 0 && !r.excluded ? r.units : 0), 0);
const anyFailing = (rows: RowView[]) => rows.some((r) => isFailing(r.grade.mark));

export function buildSummary(program: Program, state: ProgramState): QpiSummary {
  const toRow = (
    s: { id: string; code: string; title: string; units: number; imported?: true },
    custom: boolean,
  ): RowView => {
    const imported = custom && s.imported === true;
    const override = custom && !imported ? undefined : state.unitOverrides[s.id];
    const gradeText = state.grades[s.id] ?? "";
    const grade = parseGrade(gradeText);
    const excluded = isExcludedFromQpi(s.code);
    return {
      id: s.id,
      code: s.code,
      title: s.title,
      units: override ?? s.units,
      baseUnits: s.units,
      overridden: override !== undefined && override !== s.units,
      custom,
      imported,
      gradeText,
      grade,
      points: excluded ? null : grade.points,
      excluded,
    };
  };

  const makeSection = (key: string, year: number, semester: number, label: string, curriculum: RowView[]): SectionView => {
    const rows = curriculum.filter((r) => !state.removed[r.id]);
    const removed = curriculum.filter((r) => state.removed[r.id]).map(({ id, code, title }) => ({ id, code, title }));
    const all = [...rows, ...(state.custom[key] ?? []).map((c) => toRow(c, true))];
    return {
      key,
      year,
      semester,
      label,
      rows: all,
      result: computeQpi(all),
      totalUnits: creditUnits(all),
      completed: !!state.completed[key],
      hasGrades: all.some((r) => r.grade.mark !== ""),
      hasFailure: anyFailing(all),
      removed,
    };
  };

  const years: YearView[] = [];
  const otherRows: RowView[] = [];

  for (const y of [...program.years].sort((a, b) => a.year - b.year)) {
    const sections: SectionView[] = [];
    for (const sem of [...y.semesters].sort((a, b) => a.semester - b.semester)) {
      const rows = sem.subjects.map((s) => toRow(s, false));
      if (y.year === 0 || sem.semester === 0) {
        otherRows.push(...rows);
        continue;
      }
      sections.push(makeSection(`${y.year}-${sem.semester}`, y.year, sem.semester, semesterLabel(sem.semester), rows));
    }
    if (sections.length) years.push(toYear(`y${y.year}`, yearLabel(y.year), sections));
  }

  if (otherRows.length || state.custom[OTHER_KEY]?.length) {
    years.push(toYear(OTHER_KEY, "Other / Unscheduled", [makeSection(OTHER_KEY, 0, 0, "Unscheduled subjects", otherRows)]));
  }

  const allRows = years.flatMap((y) => y.sections.flatMap((s) => s.rows));
  const completedSections = years.flatMap((y) => y.sections.filter((s) => s.completed));

  return {
    years,
    cumulative: computeQpi(allRows),
    actual: completedSections.length ? computeQpi(completedSections.flatMap((s) => s.rows)) : null,
    totalUnits: creditUnits(allRows),
    hasFailure: anyFailing(allRows),
  };
}

function toYear(key: string, label: string, sections: SectionView[]): YearView {
  const rows = sections.flatMap((s) => s.rows);
  return { key, label, sections, result: computeQpi(rows), totalUnits: creditUnits(rows) };
}

export function useQpiCalculator(program: Program | null, state: ProgramState): QpiSummary | null {
  return useMemo(() => (program ? buildSummary(program, state) : null), [program, state]);
}
