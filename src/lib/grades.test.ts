import { describe, expect, it } from "vitest";
import { parseGrade } from "./grades";

describe("parseGrade", () => {
  it("accepts letters in any case", () => {
    expect(parseGrade("a")).toEqual({ mark: "A", points: 4, valid: true });
    expect(parseGrade(" b+ ")).toEqual({ mark: "B+", points: 3.5, valid: true });
    expect(parseGrade("c +")).toEqual({ mark: "C+", points: 2.5, valid: true });
    expect(parseGrade("fd")).toEqual({ mark: "FD", points: 0, valid: true });
  });

  it("maps numbers to letters", () => {
    expect(parseGrade("4.0").mark).toBe("A");
    expect(parseGrade("3.50").mark).toBe("B+");
    expect(parseGrade("1").mark).toBe("D");
    expect(parseGrade("0").points).toBe(0);
  });

  it("treats neutral marks as valid with no points", () => {
    for (const m of ["w", "WP", "s", "U", "inc"]) {
      const g = parseGrade(m);
      expect(g.valid).toBe(true);
      expect(g.points).toBeNull();
    }
  });

  it("treats blank as valid and ungraded", () => {
    expect(parseGrade("")).toEqual({ mark: "", points: null, valid: true });
    expect(parseGrade(undefined).points).toBeNull();
  });

  it("rejects unknown input", () => {
    expect(parseGrade("E").valid).toBe(false);
    expect(parseGrade("1.5").valid).toBe(false);
    expect(parseGrade("5").valid).toBe(false);
    expect(parseGrade("A+").valid).toBe(false);
  });
});
