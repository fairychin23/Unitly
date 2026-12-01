import { describe, expect, it } from 'vitest';
import {
  computeSemester,
  currentTermLabel,
  sanitizeSemesterState,
  type SemRow,
} from './semesterCalc';

const row = (code: string, units: number, grade: string): SemRow => ({
  id: code,
  code,
  units,
  grade,
});

describe('currentTermLabel', () => {
  it('follows the August–May school year', () => {
    expect(currentTermLabel(new Date(2026, 11, 1))).toBe('1st Semester 2026–2027');
    expect(currentTermLabel(new Date(2027, 1, 10))).toBe('2nd Semester 2026–2027');
    expect(currentTermLabel(new Date(2027, 5, 20))).toBe('Summer 2027');
  });
});

describe('computeSemester', () => {
  it('computes the QPI and leaves ASF/NSTP out', () => {
    const r = computeSemester([
      row('CS 3142', 3, 'A'),
      row('CS 3143', 3, 'B+'),
      row('MATH 2138', 3, 'A'),
      row('CS 3144', 3, 'A'),
      row('CS 3145', 3, 'B+'),
      row('ASF 1101', 2, 'C'),
    ]);
    expect(r.qpi).toBeCloseTo(3.8);
    expect(r.gradedUnits).toBe(15);
    expect(r.totalUnits).toBe(15);
    expect(r.list).toBe("President's List");
    expect(r.hint).toBeNull();
  });

  it('explains the unit minimum', () => {
    const r = computeSemester([row('CS 1', 3, 'A'), row('CS 2', 3, 'A'), row('CS 3', 3, '')]);
    expect(r.list).toBeNull();
    expect(r.hint).toMatch(/15 graded units \(6 so far\)/);
  });

  it('points to the next list', () => {
    const r = computeSemester(
      Array.from({ length: 5 }, (_, i) => row(`X ${i}`, 3, i < 3 ? 'A' : 'B')),
    );
    expect(r.list).toBe("Dean's List");
    expect(r.hint).toBe("President's List from 3.70.");
  });

  it('rules lists out on a failing mark', () => {
    const r = computeSemester([
      ...Array.from({ length: 5 }, (_, i) => row(`X ${i}`, 3, 'A')),
      row('Y', 3, 'F'),
    ]);
    expect(r.list).toBeNull();
    expect(r.hasFailure).toBe(true);
    expect(r.hint).toMatch(/F or FD/);
  });
});

describe('sanitizeSemesterState', () => {
  it('drops bad rows and keeps good ones', () => {
    const s = sanitizeSemesterState({
      term: 'T',
      rows: [row('A 1', 3, 'A'), { id: 1 }, { ...row('B', -1, '') }],
    });
    expect(s.term).toBe('T');
    expect(s.rows.map((r) => r.code)).toEqual(['A 1']);
  });
});
