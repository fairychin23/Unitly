import { describe, expect, it } from "vitest";
import { computeQpi, formatQpi, latinHonor, roundQpi, semesterList } from "./qpi";

describe("computeQpi", () => {
  it("weights by units", () => {
    const r = computeQpi([
      { units: 3, points: 4 },
      { units: 2, points: 3 },
    ]);
    expect(r.gradedUnits).toBe(5);
    expect(r.qualityPoints).toBe(18);
    expect(r.qpi).toBeCloseTo(3.6);
  });

  it("excludes 0-unit, neutral and blank rows", () => {
    const r = computeQpi([
      { units: 3, points: 3 },
      { units: 0, points: 4 },
      { units: 3, points: null },
    ]);
    expect(r.qpi).toBe(3);
    expect(r.gradedUnits).toBe(3);
  });

  it("returns null when nothing is graded", () => {
    expect(computeQpi([]).qpi).toBeNull();
    expect(computeQpi([{ units: 3, points: null }]).qpi).toBeNull();
    expect(formatQpi(null)).toBe("—");
  });

  it("pools units rather than averaging averages", () => {
    const sem1 = [{ units: 6, points: 4 }];
    const sem2 = [{ units: 2, points: 2 }];
    expect(computeQpi([...sem1, ...sem2]).qpi).toBe(3.5); // not (4+2)/2 = 3
  });
});

describe("graduation honors (AdDU 20.2)", () => {
  it("applies the official cutoffs at the boundaries", () => {
    expect(latinHonor(4)).toBe("Summa Cum Laude");
    expect(latinHonor(3.8)).toBe("Summa Cum Laude");
    expect(latinHonor(3.7999)).toBe("Magna Cum Laude");
    expect(latinHonor(3.6)).toBe("Magna Cum Laude");
    expect(latinHonor(3.5999)).toBe("Cum Laude");
    expect(latinHonor(3.4)).toBe("Cum Laude");
    expect(latinHonor(3.3999)).toBeNull();
    expect(latinHonor(null)).toBeNull();
  });

  it("reads the cutoff against the QPI rounded to four decimals", () => {
    expect(roundQpi(3.39995)).toBe(3.4);
    expect(latinHonor(3.39995)).toBe("Cum Laude");
    expect(latinHonor(3.39994)).toBeNull();
  });

  it("is ruled out by any F or FD", () => {
    expect(latinHonor(3.9, true)).toBeNull();
  });

  it("is robust to float noise", () => {
    const r = computeQpi([
      { units: 6, points: 3.5 },
      { units: 3, points: 3 },
      { units: 1, points: 4 },
    ]); // (21 + 9 + 4) / 10 = 3.4
    expect(latinHonor(r.qpi)).toBe("Cum Laude");
  });
});

describe("President's and Dean's List (AdDU 20.1)", () => {
  it("uses the semestral cutoffs", () => {
    expect(semesterList(3.7, 18)).toBe("President's List");
    expect(semesterList(3.6999, 18)).toBe("Dean's List");
    expect(semesterList(3.4, 18)).toBe("Dean's List");
    expect(semesterList(3.3999, 18)).toBeNull();
    expect(semesterList(null, 18)).toBeNull();
  });

  it("needs at least 15 units and no F or FD", () => {
    expect(semesterList(3.9, 15)).toBe("President's List");
    expect(semesterList(3.9, 14)).toBeNull();
    expect(semesterList(3.9, 18, true)).toBeNull();
  });
});

describe("formatQpi", () => {
  it("shows 2 decimals, and the official 4-decimal rounding in precise mode", () => {
    expect(formatQpi(3.44999)).toBe("3.45");
    expect(formatQpi(3.44999, true)).toBe("3.4500");
    expect(formatQpi(3.44994, true)).toBe("3.4499");
    expect(formatQpi(4, true)).toBe("4.0000");
  });
});
