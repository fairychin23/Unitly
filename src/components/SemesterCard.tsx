import { useState } from "react";
import type { SectionView } from "../hooks/useQpiCalculator";
import type { ProgramActions } from "../hooks/useProgramState";
import { formatQpi, formatUnits, semesterList } from "../lib/qpi";
import { titleCase } from "../lib/text";
import { SubjectRow } from "./SubjectRow";

interface Props {
  section: SectionView;
  actions: ProgramActions;
  precise: boolean;
}

export function SemesterCard({ section, actions, precise }: Props) {
  const [newId, setNewId] = useState<string | null>(null);
  const { result } = section;
  const projected = !section.completed && section.hasGrades && section.key !== "other";
  const list = section.key !== "other" ? semesterList(result.qpi, result.gradedUnits, section.hasFailure) : null;

  return (
    <section
      className={`overflow-hidden rounded-card bg-paper shadow-sheet dark:bg-slate-900 ${
        projected ? "border border-dashed border-addu/40 dark:border-addu-light/40" : ""
      }`}
    >
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
        <div className="min-w-0 flex-1">
          <h3 className="flex flex-wrap items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
            {section.label}
            {projected && (
              <span className="rounded-full bg-addu/10 px-2 py-0.5 text-[11px] font-medium text-addu dark:bg-addu-light/15 dark:text-addu-light">
                Projected
              </span>
            )}
            {list && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
                {list}
              </span>
            )}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {formatUnits(result.gradedUnits)} / {formatUnits(section.totalUnits)} units graded
          </p>
        </div>
        {section.key !== "other" && (
          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-600 select-none dark:text-slate-400">
            <input
              type="checkbox"
              checked={section.completed}
              onChange={(e) => actions.setCompleted(section.key, e.target.checked)}
              className="size-4 accent-addu"
            />
            Completed
          </label>
        )}
        <div className="text-right">
          <div className="text-[10px] font-medium tracking-wide text-slate-400 uppercase">Sem QPI</div>
          <div className="font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatQpi(result.qpi, precise)}
          </div>
        </div>
      </header>

      <ul className="px-1.5 sm:px-2">
        {section.rows.map((row) => (
          <SubjectRow key={row.id} row={row} section={section.key} actions={actions} autoFocus={row.id === newId} />
        ))}
      </ul>

      {section.removed.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 px-4 pt-2 text-xs text-slate-500 sm:px-5 dark:text-slate-400">
          <span>Removed:</span>
          {section.removed.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => actions.restoreSubject(r.id)}
              aria-label={`Restore ${r.code}`}
              title={`Restore ${titleCase(r.title)}`}
              className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1 font-medium text-slate-600 ring-1 ring-slate-200 transition-colors hover:text-addu hover:ring-addu/40 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
            >
              {r.code}
              <span aria-hidden>↺</span>
            </button>
          ))}
        </div>
      )}

      <div className="px-1.5 pt-1 pb-1.5 sm:px-2 sm:pb-2">
        <button
          type="button"
          onClick={() => setNewId(actions.addCustom(section.key))}
          className="flex h-11 w-full items-center justify-center gap-1.5 rounded-lg text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-addu dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-addu-light"
        >
          <span className="text-lg leading-none">+</span> Add subject
        </button>
      </div>
    </section>
  );
}
