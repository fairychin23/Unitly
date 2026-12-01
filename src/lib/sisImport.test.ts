import { describe, expect, it } from 'vitest';
import type { Program } from '../types/curriculum';
import { buildSisState, parseSis, rankPrograms, sameSubjectTitle } from './sisImport';

const HEADER =
  'YEAR LEVEL\tSEMESTER\tSUBJ. NO\tDESCRIPTIVE TITLE\tUNITS\tGRADE\tPREREQUISITE\tREMARKS';
const PASTE = [
  HEADER,
  '1st Yr.\t1st Semester\tPhilo 1000\tPHILOSOPHY\t3\t\t\t',
  '1st Yr.\t1st Semester\tCS 1131\tCOMPUTER PROGRAMMING 1\t3\tA\t\t',
  '1st Yr.\t1st Semester\tGE 1108\tMATHEMATICS IN THE MODERN WORLD\t3\tB+\t\t',
  '1st Yr.\t2nd Semester\tCS 1233\tCOMPUTER PROGRAMMING 2\t3\tB+\tCS 1131\t',
  '1st Yr.\tSummer\tCS 1334\tDISCRETE STRUCTURES 2\t3\tC\t\t',
  '2nd Yr.\t2nd Semester\tMATH 2272\tINTEGRAL CALCULUS\t5\tC+\tMATH 2171\t',
  '4th Yr.\t2nd Semester\tCS 4253\tSOCIAL ISSUES AND PROFESSIONAL PRACTICE\t3\t\tGE 1109, CS 3350',
].join('\n');

const program: Program = {
  code: 'BS-COMPSC',
  description: 'BACHELOR OF SCIENCE IN COMPUTER SCIENCE',
  division: 'CS',
  years: [
    {
      year: 1,
      semesters: [
        {
          semester: 1,
          subjects: [
            { id: 'a', code: 'CS 1131', title: 'Computer Programming 1', units: 3 },
            { id: 'b', code: 'GE 1101', title: 'PHILOSOPHICAL METHODS', units: 3 },
          ],
        },
        {
          semester: 2,
          subjects: [{ id: 'c', code: 'GE 1108', title: 'MATH IN THE MODERN WORLD', units: 3 }],
        },
        {
          semester: 3,
          subjects: [{ id: 'd', code: 'CS 1334', title: 'DISCRETE STRUCTURES 2', units: 2 }],
        },
      ],
    },
  ],
};

describe('parseSis', () => {
  it('reads tab-separated rows and skips the header', () => {
    const { rows, skipped } = parseSis(PASTE);
    expect(skipped).toEqual([]);
    expect(rows).toHaveLength(7);
    expect(rows[0]).toEqual({
      year: 1,
      semester: 1,
      code: 'Philo 1000',
      title: 'PHILOSOPHY',
      units: 3,
      grade: '',
    });
    expect(rows[3]).toMatchObject({ year: 1, semester: 2, code: 'CS 1233', grade: 'B+' });
    expect(rows[4]).toMatchObject({ semester: 3, grade: 'C' });
    expect(rows[5]).toMatchObject({ year: 2, units: 5, grade: 'C+' });
    expect(rows[6]).toMatchObject({ year: 4, grade: '' });
  });

  it('falls back to space-separated rows', () => {
    const text = [
      '1st Yr. 1st Semester GE 3118 ELECTIVE 1 3 B+',
      '2nd Yr. 1st Semester PE 2116 PATH-FIT III 2 A PE 1114',
      '2nd Yr. 1st Semester CS 2135 DATA STRUCTURES AND ALGORITHMS 3 B CS 1334, CS 1233',
      '3rd Yr. 2nd Semester CS 3247 NETWORKS AND COMMUNICATIONS 3',
    ].join('\n');
    const { rows, skipped } = parseSis(text);
    expect(skipped).toEqual([]);
    expect(rows.map((r) => [r.code, r.title, r.units, r.grade])).toEqual([
      ['GE 3118', 'ELECTIVE 1', 3, 'B+'],
      ['PE 2116', 'PATH-FIT III', 2, 'A'],
      ['CS 2135', 'DATA STRUCTURES AND ALGORITHMS', 3, 'B'],
      ['CS 3247', 'NETWORKS AND COMMUNICATIONS', 3, ''],
    ]);
  });

  it("reports lines it can't read", () => {
    expect(parseSis('hello world').skipped).toEqual(['hello world']);
  });
});

describe('rankPrograms', () => {
  it('scores programs by shared subject codes', () => {
    const other: Program = { ...program, code: 'X', years: [] };
    const ranked = rankPrograms([other, program], parseSis(PASTE).rows);
    expect(ranked.map((r) => r.program.code)).toEqual(['BS-COMPSC']);
    expect(ranked[0].score).toBeCloseTo(3 / 7);
  });
});

describe('buildSisState', () => {
  it('mirrors the SIS: reuses same-semester subjects, adds the rest, hides the unlisted', () => {
    const r = buildSisState(program, parseSis(PASTE).rows);
    // CS 1131 (1-1) and CS 1334 (1-3) line up; GE 1108 is 1-1 on the SIS but 1-2 in the curriculum.
    expect(r.matched).toBe(2);
    expect(r.added).toBe(5);
    expect(r.state.grades.a).toBe('A');
    expect(r.state.grades.d).toBe('C');
    expect(r.state.unitOverrides).toEqual({ d: 3 });
    expect(r.state.removed).toEqual({ b: true, c: true });
    expect(r.hidden).toBe(2);
    expect(r.state.custom['1-1'].map((c) => c.code)).toEqual(['Philo 1000', 'GE 1108']);
    expect(r.state.custom['4-2'][0]).toMatchObject({ code: 'CS 4253', units: 3 });
    const ge = r.state.custom['1-1'][1];
    expect(r.state.grades[ge.id]).toBe('B+');
    expect(r.state.completed).toEqual({ '1-1': true, '1-2': true, '1-3': true, '2-2': true });
    expect(r.graded).toBe(5);
  });
});

describe('sameSubjectTitle', () => {
  it('tolerates small wording changes', () => {
    expect(
      sameSubjectTitle(
        'CARE OF MOTHER, CHILD, ADOLESCENT LEC (WELL CLIENTS)',
        'Care of Mother, Child, and Adolescent Lec (Well Clients)',
      ),
    ).toBe(true);
    expect(
      sameSubjectTitle('HEALTH CARE ETHICS (BIOETHICS)', 'Health Care Ethics (Bioethics)'),
    ).toBe(true);
  });

  it('rejects different subjects and different components', () => {
    expect(sameSubjectTitle('NUTRITION AND DIET THERAPY LEC', 'Pharmacology')).toBe(false);
    expect(
      sameSubjectTitle('NUTRITION AND DIET THERAPY LAB', 'Nutrition and Diet Therapy Lec'),
    ).toBe(false);
    expect(
      sameSubjectTitle(
        'CARE OF MOTHER, CHILD, ADOLESCENT LEC (WELL CLIENTS)',
        'Care of Mother, Child, and Adolescent Rle (Well Clients)',
      ),
    ).toBe(false);
  });
});

describe('buildSisState with reused codes', () => {
  // Older curriculum: the same NCM codes mean different subjects than on this student's SIS.
  const nursing: Program = {
    code: 'BSN',
    description: 'BACHELOR OF SCIENCE IN NURSING',
    division: 'SON',
    years: [
      {
        year: 2,
        semesters: [
          {
            semester: 1,
            subjects: [
              { id: 'p', code: 'NCM 2142', title: 'PHARMACOLOGY', units: 2 },
              {
                id: 'm',
                code: 'NCM 2143',
                title: 'CARE OF MOTHER, CHILD, AND ADOLESCENT LEC (WELL CLIENTS)',
                units: 1,
              },
              { id: 'e', code: 'NCM 2147', title: 'HEALTH CARE ETHICS (BIOETHICS)', units: 3 },
            ],
          },
        ],
      },
    ],
  };
  const sis = [
    '2nd Yr.\t1st Semester\tNCM 2142\tNUTRITION AND DIET THERAPY LEC\t2\tA\t\t',
    '2nd Yr.\t1st Semester\tNCM 2143\tNUTRITION AND DIET THERAPY LAB\t1\tA\t\t',
    '2nd Yr.\t1st Semester\tNCM 2147\tHEALTH CARE ETHICS (BIOETHICS)\t3\tA\t\t',
  ].join('\n');

  it('adds subjects whose titles differ instead of relabelling them', () => {
    const r = buildSisState(nursing, parseSis(sis).rows);
    expect(r.matched).toBe(1);
    expect(r.state.grades.e).toBe('A');
    expect(r.state.removed).toEqual({ p: true, m: true });
    expect(r.state.custom['2-1'].map((c) => [c.code, c.title, c.units])).toEqual([
      ['NCM 2142', 'NUTRITION AND DIET THERAPY LEC', 2],
      ['NCM 2143', 'NUTRITION AND DIET THERAPY LAB', 1],
    ]);
  });
});
