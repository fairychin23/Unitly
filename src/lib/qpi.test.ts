import { describe, expect, it } from "vitest";
import { computeQpi, formatQpi, isDeansList, latinHonor } from "./qpi";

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

describe("honors", () => {
  it("applies cutoffs at the boundaries", () => {
    expect(latinHonor(3.85)).toBe("Summa Cum Laude");
    expect(latinHonor(3.8499)).toBe("Magna Cum Laude");
    expect(latinHonor(3.65)).toBe("Magna Cum Laude");
    expect(latinHonor(3.6499)).toBe("Cum Laude");
    expect(latinHonor(3.45)).toBe("Cum Laude");
    expect(latinHonor(3.4499)).toBeNull();
    expect(latinHonor(null)).toBeNull();
  });

  it("dean's list at 3.35", () => {
    expect(isDeansList(3.35)).toBe(true);
    expect(isDeansList(3.3499)).toBe(false);
    expect(isDeansList(null)).toBe(false);
  });

  it("is robust to float noise", () => {
    // (3.5*3 + 3.5*3 + 3*1) / 7 ≈ 3.4285…; construct an exact 3.45 via units
    const r = computeQpi([
      { units: 9, points: 3.5 },
      { units: 1, points: 3 },
    ]);
    expect(r.qpi).toBeCloseTo(3.45);
    expect(latinHonor(r.qpi)).toBe("Cum Laude");
  });
});

describe("formatQpi", () => {
  it("rounds to 2 and truncates to 4 in precise mode", () => {
    expect(formatQpi(3.44999)).toBe("3.45");
    expect(formatQpi(3.44999, true)).toBe("3.4499");
    expect(formatQpi(4, true)).toBe("4.0000");
  });
});
