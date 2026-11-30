import { describe, expect, it } from 'vitest';
import { titleCase } from './text';

describe('titleCase', () => {
  it('lower-cases small words after the first', () => {
    expect(titleCase('BACHELOR OF SCIENCE IN DATA SCIENCE')).toBe('Bachelor of Science in Data Science');
  });
  it('keeps acronyms, roman numerals and numbers upper-case', () => {
    expect(titleCase('DS THESIS WRITING 2')).toBe('DS Thesis Writing 2');
    expect(titleCase('PATHFIT 1')).toBe('PATHFIT 1');
    expect(titleCase('NSTP - CIVIC WELFARE TRAINING SERVICE II')).toBe('NSTP - Civic Welfare Training Service II');
  });
  it('capitalises past leading punctuation', () => {
    expect(titleCase('PHYSICS (LAB)')).toBe('Physics (Lab)');
    expect(titleCase("SENIORS' INTEGRATION PROGRAM")).toBe("Seniors' Integration Program");
  });
  it('capitalises a small word when it comes first', () => {
    expect(titleCase('THE CONTEMPORARY WORLD')).toBe('The Contemporary World');
  });
});
