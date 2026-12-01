import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { Modal } from './Modal';
import { useCurriculum } from '../hooks/useCurriculum';
import { buildSummary, type SectionView } from '../hooks/useQpiCalculator';
import { formatQpi, semesterList } from '../lib/qpi';
import { blankRow, type SemRow } from '../lib/semesterCalc';
import { KEYS, loadProgramState, readItem } from '../lib/storage';
import { titleCase } from '../lib/text';

interface Props {
  onClose: () => void;
  /** The chosen semester's subjects (with any grades already entered) and a name for it. */
  onPick: (rows: SemRow[], term: string) => void;
}

/** Turn a semester from the curriculum plan into rows for the semester calculator. */
function toRows(section: SectionView): SemRow[] {
  return section.rows.map((r) => ({
    ...blankRow(r.code, r.units),
    grade: r.grade.valid ? r.grade.mark : '',
  }));
}

/** Pick one semester from the program open in the QPI calculator. */
export function ImportSemesterDialog({ onClose, onPick }: Props) {
  const curriculum = useCurriculum();
  const programCode = readItem(KEYS.lastProgram);

  const view = useMemo(() => {
    if (curriculum.status !== 'ready' || !programCode) return null;
    const program = curriculum.data.programs.find((p) => p.code === programCode);
    if (!program) return null;
    const summary = buildSummary(program, loadProgramState(program.code));
    // Only semesters that have subjects in them are worth importing.
    const years = summary.years
      .filter((y) => y.key !== 'other')
      .map((y) => ({ ...y, sections: y.sections.filter((s) => s.rows.length > 0) }))
      .filter((y) => y.sections.length > 0);
    return { program, years };
  }, [curriculum, programCode]);

  return (
    <Modal
      title="Import from my curriculum"
      subtitle={
        view
          ? `Which semester of ${titleCase(view.program.description)} do you want to show?`
          : 'Bring in a semester from your QPI calculator.'
      }
      onClose={onClose}
      width="max-w-lg"
      bodyClassName="px-5 py-4"
    >
      {(close) =>
        curriculum.status === 'loading' ? (
          <p className="py-6 text-center text-[13px] text-ink-faint">Loading your curriculum…</p>
        ) : !view ? (
          <div className="py-4 text-center">
            <p className="text-[13.5px] text-ink-muted">
              You haven’t picked a program in the QPI calculator yet.
            </p>
            <Link
              to="/calculator"
              onClick={() => close()}
              className="press mt-3 inline-flex h-10 items-center rounded-full bg-brand px-5 text-[13.5px] font-bold text-white hover:bg-brand-hover"
            >
              Open the QPI calculator
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {view.years.map((y, yi) => (
              <section
                key={y.key}
                className="animate-rise"
                style={{ animationDelay: `${yi * 50}ms` }}
              >
                <h3 className="eyebrow mb-1.5 px-1">{y.label}</h3>
                <ul className="overflow-hidden rounded-card border border-line">
                  {y.sections.map((s) => {
                    const graded = s.rows.filter((r) => r.grade.mark !== '').length;
                    const list = semesterList(s.result.qpi, s.result.gradedUnits, s.hasFailure);
                    return (
                      <li key={s.key} className="border-b border-line last:border-b-0">
                        <button
                          type="button"
                          onClick={() => {
                            const rows = toRows(s);
                            const term = `${y.label}, ${s.label}`;
                            close(() => onPick(rows, term));
                          }}
                          className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-brand-soft/50"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="text-[14px] font-bold text-ink">{s.label}</span>
                              {list && (
                                <span className="rounded-full bg-amber-100 px-2 py-px text-[10.5px] font-bold text-amber-800">
                                  {list}
                                </span>
                              )}
                            </span>
                            <span className="block text-[12px] text-ink-faint">
                              {s.rows.length} subject{s.rows.length === 1 ? '' : 's'}
                              {graded > 0 ? ` · ${graded} graded` : ' · no grades yet'}
                            </span>
                          </span>
                          {s.result.qpi !== null && (
                            <span className="text-[15px] font-extrabold text-ink tabular-nums">
                              {formatQpi(s.result.qpi)}
                            </span>
                          )}
                          <ChevronRight
                            aria-hidden
                            className="size-4 text-ink-faint transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-brand"
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )
      }
    </Modal>
  );
}
