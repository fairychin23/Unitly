import { useState } from "react";
import type { YearView } from "../hooks/useQpiCalculator";
import type { ProgramActions } from "../hooks/useProgramState";
import { formatQpi, formatUnits } from "../lib/qpi";
import { SemesterCard } from "./SemesterCard";

interface Props {
  year: YearView;
  actions: ProgramActions;
  precise: boolean;
}

export function YearSection({ year, actions, precise }: Props) {
  const [open, setOpen] = useState(true);

  return (
    <div id={year.key}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="group flex w-full items-center gap-3 rounded-xl px-1 py-2 text-left"
      >
        <svg
          viewBox="0 0 20 20"
          className={`size-5 shrink-0 text-slate-400 transition-transform ${open ? "rotate-90" : ""}`}
          fill="currentColor"
        >
          <path d="M7.2 5.2a.75.75 0 0 1 1.06 0l4.27 4.27a.75.75 0 0 1 0 1.06L8.26 14.8a.75.75 0 0 1-1.06-1.06L10.94 10 7.2 6.26a.75.75 0 0 1 0-1.06z" />
        </svg>
        <h2 className="flex-1 text-lg font-bold text-addu-dark group-hover:text-addu dark:text-white">{year.label}</h2>
        <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
          {formatUnits(year.result.gradedUnits)}/{formatUnits(year.totalUnits)} u
        </span>
        <span className="rounded-lg bg-addu-dark px-2.5 py-1 font-mono text-sm font-bold text-white tabular-nums dark:bg-addu">
          {formatQpi(year.result.qpi, precise)}
        </span>
      </button>

      {open && (
        <div className="mt-2 grid gap-4 lg:grid-cols-2">
          {year.sections.map((s) => (
            <SemesterCard key={s.key} section={s} actions={actions} precise={precise} />
          ))}
        </div>
      )}
    </div>
  );
}
