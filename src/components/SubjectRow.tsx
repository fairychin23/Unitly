import { useState } from 'react';
import type { RowView } from '../hooks/useQpiCalculator';
import type { ProgramActions } from '../hooks/useProgramState';
import { formatUnits } from '../lib/qpi';
import { titleCase } from '../lib/text';
import { GradeInput } from './GradeInput';
import { RotateCcw, X } from 'lucide-react';

interface Props {
  row: RowView;
  section: string;
  actions: ProgramActions;
  autoFocus?: boolean;
}

const fieldCls =
  'rounded-md border border-slate-300 bg-paper px-2 text-sm outline-none focus:border-addu focus:ring-2 focus:ring-addu/20 dark:border-slate-700 dark:bg-slate-900 dark:focus:border-addu-light';

function parseUnits(v: string): number | null {
  const n = Number(v);
  return v.trim() !== '' && Number.isFinite(n) && n >= 0 && n <= 30
    ? Math.round(n * 10) / 10
    : null;
}

function UnitsEditor({ row, actions }: { row: RowView; actions: ProgramActions }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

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
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') setEditing(false);
        }}
        className={`${fieldCls} h-9 w-14 text-center`}
      />
    );

  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        tabIndex={-1}
        title={
          row.overridden
            ? `Changed from the curriculum's ${formatUnits(row.baseUnits)} units. Click to edit.`
            : 'Click to edit units'
        }
        onClick={() => {
          setDraft(String(row.units));
          setEditing(true);
        }}
        className={`relative h-7 min-w-7 rounded-md px-1 text-[12px] font-semibold tabular-nums hover:bg-slate-100 ${
          row.overridden ? 'text-ink-muted' : 'text-ink-faint'
        }`}
      >
        {formatUnits(row.units)}
        {/* Quiet marker for units that differ from the curriculum (edited or from the SIS). */}
        {row.overridden && (
          <span aria-hidden className="absolute top-1 right-0.5 size-1 rounded-full bg-brand" />
        )}
      </button>
      {row.overridden && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={`Reset units for ${row.code}`}
          title="Reset to curriculum units"
          onClick={() => actions.setUnitOverride(row.id, null)}
          className="grid size-5 place-items-center text-slate-400 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 hover:text-slate-700 focus-visible:opacity-100"
        >
          <RotateCcw aria-hidden className="size-3" />
        </button>
      )}
    </span>
  );
}

function RemoveButton({
  label,
  onClick,
  className = '',
}: {
  label: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={`Remove ${label}`}
      title="Remove subject"
      onClick={onClick}
      className={`grid size-7 shrink-0 place-items-center rounded-md text-ink-faint transition hover:bg-red-50 hover:text-red-600 focus-visible:opacity-100 dark:hover:bg-red-950/40 ${className}`}
    >
      <X aria-hidden className="size-4" />
    </button>
  );
}

export function SubjectRow({ row, section, actions, autoFocus }: Props) {
  const nonCredit = row.units === 0;
  const gradeLabel = row.code || row.title || 'custom subject';

  if (row.custom && !row.imported) {
    return (
      <li className="flex flex-wrap items-center gap-2 border-b border-line bg-brand-soft/40 px-3 py-2 last:border-b-0 sm:flex-nowrap sm:px-4 dark:bg-addu-light/[0.04]">
        <input
          autoFocus={autoFocus}
          aria-label="Custom subject code"
          placeholder="Code"
          value={row.code}
          onChange={(e) => actions.updateCustom(section, row.id, { code: e.target.value })}
          className={`${fieldCls} h-9 w-24 font-semibold`}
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
          <GradeInput
            value={row.gradeText}
            label={gradeLabel}
            onChange={(v) => actions.setGrade(row.id, v)}
          />
          <RemoveButton label={gradeLabel} onClick={() => actions.removeCustom(section, row.id)} />
        </div>
      </li>
    );
  }

  return (
    <li className="group flex items-center gap-2 border-b border-line px-3 py-1.5 transition-colors last:border-b-0 hover:bg-surface sm:gap-3 sm:px-4">
      <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-4">
        <span className="block text-[13.5px] font-semibold whitespace-nowrap text-ink sm:w-24 sm:shrink-0 dark:text-slate-100">
          {row.code}
        </span>
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="truncate text-[12.5px] font-medium text-ink-muted dark:text-slate-300">
            {titleCase(row.title)}
          </span>
          {(nonCredit || row.excluded) && (
            <span
              title={row.excluded ? 'ASF and NSTP grades are not included in the QPI' : undefined}
              className="shrink-0 rounded bg-slate-100 px-1.5 py-px text-[10.5px] font-semibold whitespace-nowrap text-ink-muted dark:bg-slate-800 dark:text-slate-400"
            >
              {row.excluded ? 'excluded' : 'non-credit'}
            </span>
          )}
        </span>
      </div>
      <UnitsEditor row={row} actions={actions} />
      <GradeInput
        value={row.gradeText}
        label={gradeLabel}
        onChange={(v) => actions.setGrade(row.id, v)}
      />
      <RemoveButton
        label={gradeLabel}
        onClick={() =>
          row.custom ? actions.removeCustom(section, row.id) : actions.removeSubject(row.id)
        }
        className="-ml-1 sm:opacity-0 sm:group-hover:opacity-100"
      />
    </li>
  );
}
