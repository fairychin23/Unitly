import { useState } from "react";
import type { RowView } from "../hooks/useQpiCalculator";
import type { ProgramActions } from "../hooks/useProgramState";
import { formatUnits } from "../lib/qpi";
import { titleCase } from "../lib/text";
import { GradeInput } from "./GradeInput";

interface Props {
  row: RowView;
  section: string;
  actions: ProgramActions;
  autoFocus?: boolean;
}

const fieldCls =
  "rounded-md border border-slate-300 bg-white px-2 text-sm outline-none focus:border-addu focus:ring-2 focus:ring-addu/20 dark:border-slate-700 dark:bg-slate-900 dark:focus:border-addu-light";

function parseUnits(v: string): number | null {
  const n = Number(v);
  return v.trim() !== "" && Number.isFinite(n) && n >= 0 && n <= 30 ? Math.round(n * 10) / 10 : null;
}

function UnitsEditor({ row, actions }: { row: RowView; actions: ProgramActions }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const commit = () => {
    setEditing(false);
    const n = parseUnits(draft);
    if (n === null) return;
    actions.setUnitOverride(row.id, n === row.baseUnits ? null : n);
  };

  if (editing)
    return (
      <input
        autoFocus
        type="number"
        inputMode="decimal"
        step="0.5"
        min="0"
        aria-label={`Units for ${row.code}`}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") setEditing(false);
        }}
        className={`${fieldCls} h-9 w-14 text-center`}
      />
    );

  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        tabIndex={-1}
        title={row.overridden ? `Edited (curriculum: ${formatUnits(row.baseUnits)}). Click to change.` : "Click to edit units"}
        onClick={() => {
          setDraft(String(row.units));
          setEditing(true);
        }}
        className={`h-9 min-w-10 rounded-md px-1.5 text-sm tabular-nums hover:bg-slate-100 dark:hover:bg-slate-800 ${
          row.overridden ? "font-semibold text-amber-600 dark:text-amber-400" : "text-slate-600 dark:text-slate-300"
        }`}
      >
        {formatUnits(row.units)}
        {row.overridden && "*"}
      </button>
      {row.overridden && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={`Reset units for ${row.code}`}
          title="Reset to curriculum units"
          onClick={() => actions.setUnitOverride(row.id, null)}
          className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
        >
          ↺
        </button>
      )}
    </span>
  );
}

function RemoveButton({ label, onClick, className = "" }: { label: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-label={`Remove ${label}`}
      title="Remove subject"
      onClick={onClick}
      className={`grid size-9 shrink-0 place-items-center rounded-md text-slate-400 transition hover:bg-red-50 hover:text-red-600 focus-visible:opacity-100 dark:hover:bg-red-950/40 ${className}`}
    >
      <svg viewBox="0 0 20 20" className="size-4" fill="currentColor" aria-hidden>
        <path d="M6.3 5.3a.75.75 0 0 1 1.06 0L10 7.94l2.64-2.64a.75.75 0 1 1 1.06 1.06L11.06 9l2.64 2.64a.75.75 0 1 1-1.06 1.06L10 10.06 7.36 12.7a.75.75 0 0 1-1.06-1.06L8.94 9 6.3 6.36a.75.75 0 0 1 0-1.06z" />
      </svg>
    </button>
  );
}

export function SubjectRow({ row, section, actions, autoFocus }: Props) {
  const nonCredit = row.units === 0;
  const gradeLabel = row.code || row.title || "custom subject";

  if (row.custom) {
    return (
      <li className="flex flex-wrap items-center gap-2 rounded-lg bg-addu/[0.04] px-2.5 py-3 sm:flex-nowrap sm:px-3 dark:bg-addu-light/[0.04]">
        <input
          autoFocus={autoFocus}
          aria-label="Custom subject code"
          placeholder="Code"
          value={row.code}
          onChange={(e) => actions.updateCustom(section, row.id, { code: e.target.value })}
          className={`${fieldCls} h-9 w-24 font-mono`}
        />
        <input
          aria-label="Custom subject title"
          placeholder="Title (e.g. Free Elective)"
          value={row.title}
          onChange={(e) => actions.updateCustom(section, row.id, { title: e.target.value })}
          className={`${fieldCls} h-9 min-w-0 flex-1 basis-40`}
        />
        <div className="ml-auto flex items-center gap-2">
          <input
            type="number"
            inputMode="decimal"
            step="0.5"
            min="0"
            aria-label="Custom subject units"
            value={row.units}
            onChange={(e) => {
              const n = parseUnits(e.target.value);
              if (n !== null) actions.updateCustom(section, row.id, { units: n });
            }}
            className={`${fieldCls} h-9 w-14 text-center tabular-nums`}
          />
          <GradeInput value={row.gradeText} label={gradeLabel} onChange={(v) => actions.setGrade(row.id, v)} />
          <RemoveButton label={gradeLabel} onClick={() => actions.removeCustom(section, row.id)} />
        </div>
      </li>
    );
  }

  return (
    <li className="group flex items-center gap-3 rounded-lg px-2.5 py-3 transition-colors hover:bg-slate-50 sm:px-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-mono text-sm font-semibold text-addu dark:text-addu-light">{row.code}</span>
          {(nonCredit || row.excluded) && (
            <span
              title={row.excluded ? "ASF and NSTP grades are not included in the QPI" : undefined}
              className="rounded bg-slate-100 px-1.5 py-px text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400"
            >
              {row.excluded ? "not in QPI" : "non-credit"}
            </span>
          )}
        </div>
        <p className="text-[0.9375rem] leading-snug text-ink dark:text-slate-300">{titleCase(row.title)}</p>
      </div>
      <UnitsEditor row={row} actions={actions} />
      <GradeInput value={row.gradeText} label={gradeLabel} onChange={(v) => actions.setGrade(row.id, v)} />
      <RemoveButton
        label={gradeLabel}
        onClick={() => actions.removeSubject(row.id)}
        className="-ml-1 sm:opacity-0 sm:group-hover:opacity-100"
      />
    </li>
  );
}
