import { useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, CalendarDays, Plus, Share2, X } from 'lucide-react';
import { GradeInput } from '../components/GradeInput';
import { ImportSemesterDialog } from '../components/ImportSemesterDialog';
import { TitleBand } from '../components/PageHeader';
import { SemesterShareDialog } from '../components/SemesterShareDialog';
import { useTweenedNumber } from '../hooks/useTweenedNumber';
import { isExcludedFromQpi } from '../lib/grades';
import { formatQpi, formatUnits } from '../lib/qpi';
import { parseSisSchedule } from '../lib/schedule';
import {
  blankRow,
  computeSemester,
  defaultSemesterState,
  rowsFromSchedule,
  sanitizeSemesterState,
  type SemesterState,
  type SemRow,
} from '../lib/semesterCalc';
import { KEYS, readItem, writeItem } from '../lib/storage';

/** Where the Schedule page keeps the table pasted from the SIS. */
const SCHEDULE_KEY = 'unitly.schedule.v1';

function loadState(): SemesterState {
  const raw = readItem(KEYS.semesterCalc);
  if (!raw) return defaultSemesterState();
  try {
    return sanitizeSemesterState(JSON.parse(raw));
  } catch {
    return defaultSemesterState();
  }
}

const field =
  'h-9 min-w-0 rounded-md border border-transparent bg-transparent px-2 text-[13.5px] outline-none placeholder:text-ink-faint hover:border-line focus:border-addu focus:bg-paper focus:ring-2 focus:ring-addu/20';

/**
 * Units box that can be cleared while typing: it keeps its own text and only reports valid
 * numbers. Left empty (or invalid), it goes back to the last good value on blur.
 */
function UnitsField({
  value,
  label,
  onChange,
}: {
  value: number;
  label: string;
  onChange: (units: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  const [synced, setSynced] = useState(value);
  // Pick up changes made elsewhere (imports, Start over) without fighting the person typing.
  if (value !== synced) {
    setSynced(value);
    setDraft(String(value));
  }
  const parse = (t: string) => {
    const n = Number(t);
    return t.trim() !== '' && Number.isFinite(n) && n >= 0 && n <= 30 ? n : null;
  };
  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={label}
      value={draft}
      onChange={(e) => {
        const t = e.target.value.replace(/[^\d.]/g, '');
        setDraft(t);
        const n = parse(t);
        if (n !== null && n !== value) {
          setSynced(n);
          onChange(n);
        }
      }}
      onFocus={(e) => e.target.select()}
      onBlur={() => {
        if (parse(draft) === null) setDraft(String(value));
      }}
      className={`${field} w-14 text-center font-semibold text-ink tabular-nums`}
    />
  );
}

/** Quick QPI for one semester: list this term's subjects, pick grades, share the result. */
export default function SemesterCalculator() {
  const [state, setState] = useState<SemesterState>(loadState);
  const [sharing, setSharing] = useState(false);
  const [importing, setImporting] = useState(false);
  const result = useMemo(() => computeSemester(state.rows), [state.rows]);
  const shownQpi = useTweenedNumber(result.qpi ?? 0, { duration: 900 });

  useEffect(() => {
    const t = window.setTimeout(() => writeItem(KEYS.semesterCalc, JSON.stringify(state)), 250);
    return () => window.clearTimeout(t);
  }, [state]);

  const scheduled = useMemo(() => {
    const raw = readItem(SCHEDULE_KEY);
    return raw ? parseSisSchedule(raw).subjects : [];
  }, []);

  const update = (id: string, patch: Partial<SemRow>) =>
    setState((s) => ({ ...s, rows: s.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  const remove = (id: string) =>
    setState((s) => ({ ...s, rows: s.rows.filter((r) => r.id !== id) }));
  const add = () => setState((s) => ({ ...s, rows: [...s.rows, blankRow()] }));
  const hasGrades = state.rows.some((r) => r.grade.trim() !== '');

  const fillFromSchedule = () => {
    if (
      hasGrades &&
      !confirm(
        'Replace this list with the subjects from your schedule? Grades you entered are cleared.',
      )
    )
      return;
    setState((s) => ({ ...s, rows: rowsFromSchedule(scheduled) }));
  };

  const fillFromCurriculum = (rows: SemRow[], term: string) => {
    if (
      hasGrades &&
      !confirm(
        `Replace this list with ${term} from your curriculum? Grades you entered here are cleared.`,
      )
    )
      return;
    setState({ term, rows });
  };

  const pct =
    result.totalUnits > 0 ? Math.min(100, (result.gradedUnits / result.totalUnits) * 100) : 0;

  return (
    <>
      <TitleBand>
        <div className="mx-auto w-full max-w-3xl space-y-4 px-4 pt-6 pb-7 sm:px-6 lg:px-10 lg:pt-7 lg:pb-8">
          <div className="flex items-center justify-between gap-3">
            <input
              aria-label="Semester name"
              placeholder="Semester name"
              value={state.term}
              onChange={(e) => setState((s) => ({ ...s, term: e.target.value }))}
              className="-ml-2 h-8 min-w-0 flex-1 rounded-md bg-transparent px-2 text-[15px] font-bold text-white outline-none placeholder:font-semibold placeholder:text-ice/70 hover:bg-white/10 focus:bg-white/10"
            />
          </div>
          <p className="eyebrow !text-ice">Semester QPI</p>
          <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
            <span className="figure text-[3.25rem]">
              {result.qpi === null ? (
                <span className="figure-ghost" aria-label="No QPI yet">
                  0.00
                </span>
              ) : (
                formatQpi(shownQpi)
              )}
            </span>
            {result.list && (
              <span
                key={result.list}
                className="mb-1.5 animate-pop rounded-full bg-amber-100 px-2.5 py-0.5 text-[11.5px] font-bold text-amber-800"
              >
                {result.list}
              </span>
            )}
            {result.qpi === null && (
              <span className="mb-1.5 text-[13px] text-ice/80">pick a grade to start</span>
            )}
          </div>
          <div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-white transition-[width] duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between gap-3 text-[12px] text-ice/80 tabular-nums">
              <span>
                {formatUnits(result.gradedUnits)}/{formatUnits(result.totalUnits)} units graded
              </span>
              {result.hint && <span className="text-right">{result.hint}</span>}
            </div>
          </div>
          {result.qpi !== null && (
            <button
              type="button"
              onClick={() => setSharing(true)}
              className="press group inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-brand shadow-[0_8px_24px_-12px_rgb(0_0_0/0.45)] hover:bg-ice"
            >
              <Share2
                aria-hidden
                className="size-4 transition-transform duration-300 ease-out group-hover:-rotate-12"
              />
              Share semester QPI
            </button>
          )}
        </div>
      </TitleBand>

      <section className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        {/* Two cards side by side when there's a schedule to use; otherwise one, full width. */}
        <div className={`grid gap-3 ${scheduled.length > 0 ? 'sm:grid-cols-2' : ''}`}>
          <button
            type="button"
            onClick={() => setImporting(true)}
            className="press flex w-full animate-rise items-center gap-3 rounded-card border border-line bg-paper px-4 py-3 text-left hover:border-brand/30 hover:bg-brand-soft/40"
          >
            <BookOpenCheck aria-hidden className="size-5 shrink-0 text-brand" />
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-bold text-ink">
                Import from my curriculum
              </span>
              <span className="block text-[12.5px] text-ink-muted">
                Pick a semester from your QPI calculator, grades included.
              </span>
            </span>
          </button>
          {scheduled.length > 0 && (
            <button
              type="button"
              onClick={fillFromSchedule}
              className="press flex w-full animate-rise items-center gap-3 rounded-card border border-line bg-paper px-4 py-3 text-left [animation-delay:40ms] hover:border-brand/30 hover:bg-brand-soft/40"
            >
              <CalendarDays aria-hidden className="size-5 shrink-0 text-brand" />
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-bold text-ink">Use my schedule</span>
                <span className="block text-[12.5px] text-ink-muted">
                  Fill in the {scheduled.length} subjects from your Schedule page, with their units.
                </span>
              </span>
            </button>
          )}
        </div>

        <div className="animate-rise overflow-hidden rounded-card border border-line bg-paper [animation-delay:60ms]">
          <div className="flex items-center gap-2 border-b border-line px-3 py-2 text-[11px] font-bold tracking-[0.04em] text-ink-faint uppercase sm:px-4">
            <span className="flex-1 pl-2">Subject</span>
            <span className="w-14 text-center">Units</span>
            <span className="w-[4.75rem] text-center">Grade</span>
            <span className="w-7" />
          </div>
          <ul>
            {state.rows.map((r, i) => {
              const excluded = isExcludedFromQpi(r.code);
              return (
                <li
                  key={r.id}
                  className="group flex items-center gap-2 border-b border-line px-3 py-1.5 sm:px-4"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <input
                      aria-label={`Subject ${i + 1}`}
                      placeholder={i === 0 ? 'e.g. CS 3142' : `Subject ${i + 1}`}
                      value={r.code}
                      onChange={(e) => update(r.id, { code: e.target.value })}
                      className={`${field} w-full font-semibold text-ink`}
                    />
                    {excluded && (
                      <span
                        title="ASF and NSTP grades are not included in the QPI"
                        className="shrink-0 rounded bg-slate-100 px-1.5 py-px text-[10.5px] font-semibold text-ink-muted"
                      >
                        excluded
                      </span>
                    )}
                  </div>
                  <UnitsField
                    value={r.units}
                    label={`Units for ${r.code || `subject ${i + 1}`}`}
                    onChange={(units) => update(r.id, { units })}
                  />
                  <GradeInput
                    value={r.grade}
                    label={r.code || `subject ${i + 1}`}
                    onChange={(v) => update(r.id, { grade: v })}
                  />
                  <button
                    type="button"
                    aria-label={`Remove ${r.code || `subject ${i + 1}`}`}
                    onClick={() => remove(r.id)}
                    className="grid size-7 shrink-0 place-items-center rounded-md text-ink-faint transition hover:bg-red-50 hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  >
                    <X aria-hidden className="size-4" />
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={add}
            className="flex w-full items-center gap-1.5 px-3 py-2.5 text-left text-[12.5px] font-medium text-ink-faint transition-colors hover:bg-surface hover:text-brand sm:px-4"
          >
            <Plus aria-hidden className="size-3.5" /> Add a subject
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-[12px] text-ink-faint">
          <p>Dean’s List from 3.40 · President’s List from 3.70 · at least 15 units, no F or FD.</p>
          <button
            type="button"
            disabled={!hasGrades && state.rows.every((r) => !r.code)}
            onClick={() => {
              if (confirm('Clear this semester and start over?')) setState(defaultSemesterState());
            }}
            className="font-semibold text-ink-muted hover:text-red-600 disabled:opacity-40"
          >
            Start over
          </button>
        </div>
      </section>

      {importing && (
        <ImportSemesterDialog onClose={() => setImporting(false)} onPick={fillFromCurriculum} />
      )}

      {sharing && (
        <SemesterShareDialog
          term={state.term}
          rows={state.rows}
          result={result}
          precise={false}
          onClose={() => setSharing(false)}
        />
      )}
    </>
  );
}
