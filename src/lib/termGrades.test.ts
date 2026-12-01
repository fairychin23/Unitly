import { describe, expect, it } from 'vitest';
import {
  courseResult,
  defaultGradeState,
  letterFor,
  neededForTarget,
  rawNeeded,
  sanitizeGradeState,
  termResult,
  transmute,
  type GradeCalcState,
  type Term,
} from './termGrades';

const term = (name: string, weight: number, scores: [number, number][]): Term => ({
  id: name,
  name,
  weight,
  items: scores.map(([score, total], i) => ({ id: `${name}-${i}`, name: '', score, total })),
});

const state = (terms: Term[], base = 40, roundFinal = false): GradeCalcState => ({
  course: '',
  settings: { base, roundFinal },
  terms,
});

describe('base-40 transmutation', () => {
  it('maps 0 to 40, half to 70 and full marks to 100', () => {
    expect(transmute(0, 40)).toBe(40);
    expect(transmute(0.5, 40)).toBe(70);
    expect(transmute(1, 40)).toBe(100);
    expect(transmute(0.5, 0)).toBe(50);
  });

  it('inverts back to the raw fraction', () => {
    expect(rawNeeded(70, 40)).toBeCloseTo(0.5);
    expect(rawNeeded(72, 40)).toBeCloseTo(32 / 60);
  });

  it("sums scores and totals across a term's items", () => {
    const r = termResult(
      term('Prelim', 25, [
        [18, 20],
        [30, 50],
      ]),
      40,
    ); // 48 / 70
    expect(r.fraction).toBeCloseTo(48 / 70);
    expect(r.grade).toBeCloseTo((48 / 70) * 60 + 40);
  });

  it('ignores items with a blank score or total', () => {
    const t: Term = {
      ...term('Prelim', 25, [[10, 10]]),
      items: [
        { id: 'a', name: '', score: 10, total: 10 },
        { id: 'b', name: '', score: null, total: 50 },
        { id: 'c', name: '', score: 5, total: null },
      ],
    };
    expect(termResult(t, 40).grade).toBe(100);
  });
});

describe('AdDU letter bands', () => {
  it('reads the official cutoffs', () => {
    expect(letterFor(92).letter).toBe('A');
    expect(letterFor(91.99).letter).toBe('B+');
    expect(letterFor(88).letter).toBe('B+');
    expect(letterFor(84).letter).toBe('B');
    expect(letterFor(80).letter).toBe('C+');
    expect(letterFor(76).letter).toBe('C');
    expect(letterFor(72).letter).toBe('D');
    expect(letterFor(71.99).letter).toBe('F');
  });
});

describe('courseResult', () => {
  it('weights the terms equally by default', () => {
    const s = state([
      term('Prelim', 25, [[40, 50]]), // 88
      term('Midterm', 25, [[45, 50]]), // 94
      term('Pre-final', 25, [[35, 50]]), // 82
      term('Finals', 25, [[50, 50]]), // 100
    ]);
    const r = courseResult(s);
    expect(r.percent).toBeCloseTo(91);
    expect(r.letter).toBe('B+');
    expect(r.points).toBe(3.5);
    expect(r.passing).toBe(true);
    expect(r.weightDone).toBe(1);
  });

  it('projects from the terms with scores so far', () => {
    const r = courseResult(state([term('Prelim', 25, [[50, 50]]), term('Midterm', 25, [])]));
    expect(r.percent).toBe(100);
    expect(r.weightDone).toBe(0.5);
  });

  it('honours custom weights', () => {
    const r = courseResult(state([term('Prelim', 20, [[0, 10]]), term('Finals', 80, [[10, 10]])])); // 40, 100
    expect(r.percent).toBeCloseTo(88);
  });

  it('can round to a whole number before the letter', () => {
    const s = state([term('Prelim', 100, [[95, 120]])]); // 87.5
    expect(courseResult(s).letter).toBe('B');
    expect(courseResult({ ...s, settings: { base: 40, roundFinal: true } }).letter).toBe('B+');
  });

  it('is empty until something is scored', () => {
    const r = courseResult(defaultGradeState());
    expect(r.percent).toBeNull();
    expect(r.letter).toBeNull();
  });
});

describe('neededForTarget', () => {
  it('finds the average needed in the remaining terms', () => {
    const s = state([
      term('Prelim', 25, [[40, 50]]), // 88
      term('Midterm', 25, [[40, 50]]), // 88
      term('Pre-final', 25, []),
      term('Finals', 25, []),
    ]);
    const n = neededForTarget(s, 92)!;
    expect(n.termGrade).toBeCloseTo(96);
    expect(n.raw).toBeCloseTo(56 / 60);
    expect(n.reachable).toBe(true);
  });

  it("flags targets that perfect scores can't reach", () => {
    const s = state([term('Prelim', 50, [[0, 50]]), term('Finals', 50, [])]); // 40
    expect(neededForTarget(s, 92)!.reachable).toBe(false);
  });

  it('returns null when every term has scores', () => {
    expect(neededForTarget(state([term('Prelim', 100, [[1, 1]])]), 92)).toBeNull();
  });
});

describe('sanitizeGradeState', () => {
  it('falls back to the AdDU default', () => {
    const s = sanitizeGradeState(null);
    expect(s.settings.base).toBe(40);
    expect(s.terms.map((t) => t.name)).toEqual(['Prelim', 'Midterm', 'Pre-final', 'Finals']);
    expect(s.terms.every((t) => t.weight === 25)).toBe(true);
  });

  it('keeps valid saved data and drops bad values', () => {
    const s = sanitizeGradeState({
      course: 'CS 1130',
      settings: { base: 500, roundFinal: true },
      terms: [
        {
          id: 't',
          name: 'Quiz',
          weight: -5,
          items: [{ id: 'i', name: 'Q1', score: 'x', total: 10 }],
        },
      ],
    });
    expect(s.course).toBe('CS 1130');
    expect(s.settings).toEqual({ base: 40, roundFinal: true });
    expect(s.terms[0].weight).toBe(0);
    expect(s.terms[0].items[0]).toEqual({ id: 'i', name: 'Q1', score: null, total: 10 });
  });
});
