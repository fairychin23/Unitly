import { useState } from 'react';
import type { SectionView } from '../hooks/useQpiCalculator';
import type { ProgramActions } from '../hooks/useProgramState';
import { formatQpi, formatUnits, semesterList } from '../lib/qpi';
import { titleCase } from '../lib/text';
import { SubjectRow } from './SubjectRow';
import { Plus, RotateCcw } from 'lucide-react';

interface Props {
  section: SectionView;
  actions: ProgramActions;
  precise: boolean;
}

/** One semester: a label row above a compact, hairline-divided table of subjects. */
export function SemesterCard({ section, actions, precise }: Props) {
  const [newId, setNewId] = useState<string | null>(null);
  const { result } = section;
  const projected = !section.completed && section.hasGrades && section.key !== 'other';
  const list =
    section.key !== 'other'
      ? semesterList(result.qpi, result.gradedUnits, section.hasFailure)
      : null;

  return (
    <section>
      <header className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 px-1">
        <h3 className="text-[12.5px] font-extrabold text-ink dark:text-slate-100">
          {section.label}
        </h3>
        {projected && (
          <span className="rounded-full bg-brand-soft px-2 py-px text-[10.5px] font-bold text-brand">
            Projected
          </span>
        )}
        {list && (
          <span className="rounded-full bg-amber-100 px-2 py-px text-[10.5px] font-bold text-amber-800">
            {list}
          </span>
        )}
        <span className="ml-auto flex items-center gap-3 text-[12px] text-ink-faint">
          {section.key !== 'other' && (
            <label className="flex cursor-pointer items-center gap-1.5 select-none hover:text-ink-muted">
              <input
                type="checkbox"
                checked={section.completed}
                onChange={(e) => actions.setCompleted(section.key, e.target.checked)}
                className="size-3.5 accent-addu"
              />
              Completed
            </label>
          )}
          {result.qpi === null ? (
            <span>no grades yet</span>
          ) : (
            <span className="tabular-nums">
              {formatUnits(result.gradedUnits)}/{formatUnits(section.totalUnits)} u ·{' '}
              <span className="font-extrabold text-ink">{formatQpi(result.qpi, precise)}</span>
            </span>
          )}
        </span>
      </header>

      <div
        className={`overflow-hidden rounded-card border bg-paper dark:bg-slate-900 ${
          projected ? 'border-dashed border-addu/40' : 'border-line'
        }`}
      >
        <ul>
          {section.rows.map((row) => (
            <SubjectRow
              key={row.id}
              row={row}
              section={section.key}
              actions={actions}
              autoFocus={row.id === newId}
            />
          ))}
        </ul>

        {section.removed.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-3 py-2 text-[12px] text-ink-faint sm:px-4">
            <span>Removed:</span>
            {section.removed.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => actions.restoreSubject(r.id)}
                aria-label={`Restore ${r.code}`}
                title={`Restore ${titleCase(r.title)}`}
                className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 font-semibold text-ink-muted ring-1 ring-line transition-colors hover:text-brand hover:ring-brand/30"
              >
                {r.code}
                <RotateCcw aria-hidden className="size-3" />
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setNewId(actions.addCustom(section.key))}
          className="flex w-full items-center gap-1.5 border-t border-line px-3 py-2.5 text-left text-[12.5px] font-medium text-ink-faint transition-colors hover:bg-surface hover:text-brand sm:px-4"
        >
          <Plus aria-hidden className="size-3.5" /> Add a subject
        </button>
      </div>
    </section>
  );
}
