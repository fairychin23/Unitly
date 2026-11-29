import { useState } from "react";
import type { SectionView } from "../hooks/useQpiCalculator";
import type { ProgramActions } from "../hooks/useProgramState";
import { formatQpi, formatUnits, isDeansList } from "../lib/qpi";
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
  const deans = section.key !== "other" && isDeansList(result.qpi);

  return (
    <section
      className={`overflow-hidden rounded-2xl border bg-white shadow-sm dark:bg-slate-900 ${
        projected ? "border-dashed border-addu/40 dark:border-addu-light/40" : "border-slate-200 dark:border-slate-800"
      }`}
    >
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-100 px-3 py-3 sm:px-4 dark:border-slate-800">
        <div className="min-w-0 flex-1">
          <h3 className="flex flex-wrap items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
            {section.label}
            {projected && (
              <span className="rounded-full bg-addu/10 px-2 py-0.5 text-[11px] font-medium text-addu dark:bg-addu-light/15 dark:text-addu-light">
                Projected
              </span>
            )}
            {deans && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
                Dean's List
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

      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {section.rows.map((row) => (
          <SubjectRow key={row.id} row={row} section={section.key} actions={actions} autoFocus={row.id === newId} />
        ))}
      </ul>

      <button
        type="button"
        onClick={() => setNewId(actions.addCustom(section.key))}
        className="flex h-11 w-full items-center justify-center gap-1.5 border-t border-slate-100 text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-addu dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-addu-light"
      >
        <span className="text-lg leading-none">+</span> Add subject
      </button>
    </section>
  );
}
