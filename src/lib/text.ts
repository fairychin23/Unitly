/** Acronyms, roman numerals and numbers stay upper-case when curriculum titles are title-cased. */
const KEEP_UPPER = /^(?:[IVX]+|AI|ASF|CS|DS|GE|HCI|IS|IT|ML|NSTP|PATHFIT|PE|ROTC|STS|\d+[A-Z]?)$/;
const SMALL_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with']);

/**
 * Turns the SIS/curriculum's all-caps titles into title case:
 * "BACHELOR OF SCIENCE IN DATA SCIENCE" -> "Bachelor of Science in Data Science".
 * Leading punctuation is skipped, so "(LAB)" becomes "(Lab)".
 */
export function titleCase(t: string): string {
  return t
    .toLowerCase()
    .split(' ')
    .map((w, i) => {
      const core = w.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
      if (KEEP_UPPER.test(core.toUpperCase())) return w.toUpperCase();
      if (i > 0 && SMALL_WORDS.has(core)) return w;
      return w.replace(/[a-z]/, (c) => c.toUpperCase());
    })
    .join(' ');
}
