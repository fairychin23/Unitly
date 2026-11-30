import { describe, expect, it } from "vitest";
import type { Program } from "../types/curriculum";
import { emptyState } from "../lib/storage";
import { buildSummary } from "./useQpiCalculator";

const program: Program = {
  code: "T",
  description: "Test",
  division: "X",
  years: [
    { year: 0, semesters: [{ semester: 0, subjects: [{ id: "o", code: "O", title: "Other", units: 3 }] }] },
    {
      year: 1,
      semesters: [
        {
          semester: 1,
          subjects: [
            { id: "a", code: "A1", title: "", units: 3 },
            { id: "b", code: "B1", title: "", units: 3 },
            { id: "n", code: "NSTP", title: "", units: 0 },
          ],
        },
        { semester: 2, subjects: [{ id: "c", code: "C1", title: "", units: 2 }] },
      ],
    },
  ],
};

describe("buildSummary", () => {
  it("computes semester, year and cumulative QPI", () => {
    const s = emptyState();
    s.grades = { a: "A", b: "3.0", n: "A", c: "C", o: "w" };
    const sum = buildSummary(program, s);

    const [y1, other] = sum.years;
    expect(y1.sections[0].result.qpi).toBe(3.5); // (12+9)/6, NSTP ignored
    expect(y1.sections[1].result.qpi).toBe(2);
    expect(y1.result.qpi).toBeCloseTo(25 / 8);
    expect(other.label).toBe("Other / Unscheduled");
    expect(sum.cumulative.gradedUnits).toBe(8); // W excluded
    expect(sum.totalUnits).toBe(11);
    expect(sum.actual).toBeNull();
  });

  it("applies unit overrides, custom subjects and completed marks", () => {
    const s = emptyState();
    s.grades = { a: "A", c: "C", x: "B" };
    s.unitOverrides = { a: 5 };
    s.custom = { "1-1": [{ id: "x", code: "FE", title: "Elective", units: 3 }] };
    s.completed = { "1-1": true };
    const sum = buildSummary(program, s);

    const sem1 = sum.years[0].sections[0];
    expect(sem1.result.gradedUnits).toBe(8);
    expect(sem1.result.qpi).toBeCloseTo((20 + 9) / 8);
    expect(sum.actual?.qpi).toBeCloseTo((20 + 9) / 8);
    expect(sum.cumulative.gradedUnits).toBe(10);
  });
});
