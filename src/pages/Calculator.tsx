import { useMemo, useState } from 'react';
import { ProgramSelector } from '../components/ProgramSelector';
import { QpiSummary } from '../components/QpiSummary';
import { TitleBand } from '../components/PageHeader';
import { SemesterCard } from '../components/SemesterCard';
import { CalculatorSkeleton, PickerSkeleton } from '../components/Skeleton';
import { SidebarContent } from '../components/shell';
import { useSidebarCollapsed } from '../components/sidebarSlot';
import { Toolbar } from '../components/Toolbar';
import { useCurriculum } from '../hooks/useCurriculum';
import { useProgramState } from '../hooks/useProgramState';
import { useQpiCalculator, type YearView } from '../hooks/useQpiCalculator';
import { formatQpi, formatUnits } from '../lib/qpi';
import { titleCase } from '../lib/text';
import {
  downloadBackup,
  emptyState,
  KEYS,
  parseBackup,
  readItem,
  saveProgramState,
  writeItem,
} from '../lib/storage';
import type { Program } from '../types/curriculum';

/** "no grades yet" or "3.45 · 12/45 u" for a year. */
function yearStatus(y: YearView, precise: boolean): string {
  return y.result.qpi === null
    ? 'no grades yet'
    : `${formatQpi(y.result.qpi, precise)} · ${formatUnits(y.result.gradedUnits)}/${formatUnits(y.totalUnits)} u`;
}

export default function Calculator() {
  const curriculum = useCurriculum();
  const programs = useMemo(
    () => (curriculum.status === 'ready' ? curriculum.data.programs : []),
    [curriculum],
  );
  const fetchedAt = curriculum.status === 'ready' ? curriculum.data.fetchedAt : '';

  const [programCode, setProgramCode] = useState<string | null>(() => readItem(KEYS.lastProgram));
  const program: Program | null = useMemo(
    () => programs.find((p) => p.code === programCode) ?? null,
    [programs, programCode],
  );

  const { state, actions } = useProgramState(program ? program.code : null);
  const summary = useQpiCalculator(program, state);
  const [precise, setPrecise] = useState(false);
  const [changing, setChanging] = useState(false);
  const [yearKey, setYearKey] = useState<string | null>(null);
  const collapsed = useSidebarCollapsed();

  const years = summary?.years ?? [];
  const year = years.find((y) => y.key === yearKey) ?? years[0] ?? null;

  const selectProgram = (p: Program) => {
    setProgramCode(p.code);
    writeItem(KEYS.lastProgram, p.code);
    setYearKey(null);
    setChanging(false);
  };

  const hasData =
    Object.keys(state.grades).length > 0 ||
    Object.keys(state.custom).length > 0 ||
    Object.keys(state.unitOverrides).length > 0 ||
    Object.keys(state.completed).length > 0 ||
    Object.keys(state.removed).length > 0;

  const handleImport = async (file: File) => {
    const parsed = parseBackup(await file.text());
    if (!parsed) {
      alert("That file isn't a Unitly backup.");
      return;
    }
    const target =
      parsed.program && programs.some((p) => p.code === parsed.program)
        ? parsed.program
        : program?.code;
    if (!target) {
      alert('Pick a program first, then import.');
      return;
    }
    if (!confirm(`Replace your saved data for ${target} with this backup?`)) return;
    if (target === program?.code) {
      actions.replace(parsed.state);
    } else {
      saveProgramState(target, parsed.state);
      setProgramCode(target);
      writeItem(KEYS.lastProgram, target);
    }
  };

  if (curriculum.status === 'loading') {
    // A saved program means the calculator is about to appear; otherwise the picker is.
    return programCode ? <CalculatorSkeleton /> : <PickerSkeleton />;
  }
  if (curriculum.status === 'error') {
    return (
      <p className="m-6 rounded-card border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        Couldn't load the curriculum ({curriculum.message}). Check that{' '}
        <code>public/data/curriculum.json</code> exists.
      </p>
    );
  }

  // No program yet: a focused picker.
  if (!program || !summary) {
    return (
      <section className="mx-auto w-full max-w-xl px-4 py-10 sm:py-16">
        <p className="eyebrow">Step 1 of 2</p>
        <h1 className="mt-1 text-[1.75rem] leading-tight font-extrabold tracking-tight text-ink sm:text-[2rem]">
          Which program are you in?
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Your curriculum fills in every subject and its units. You can switch programs any time.
        </p>
        <div className="mt-6">
          <ProgramSelector programs={programs} selected={null} onSelect={selectProgram} autoFocus />
        </div>
        <p className="mt-3 text-[12px] text-ink-faint">
          Search by code (BS CS), name (Nursing) or division (NS).
        </p>
      </section>
    );
  }

  const toolbar = (
    <Toolbar
      hasData={hasData}
      onExport={() => downloadBackup(program.code, fetchedAt, state)}
      onImport={handleImport}
      onClearGrades={() => {
        if (
          confirm(`Clear all grades for ${program.code}? Custom subjects and unit edits are kept.`)
        )
          actions.clearGrades();
      }}
      onReset={() => {
        if (
          confirm(
            `Start over on ${program.code}? This removes grades, custom subjects, unit edits, removed subjects and completed marks.`,
          )
        )
          actions.replace(emptyState());
      }}
    />
  );

  const changeButton = (onBlue = false) => (
    <button
      type="button"
      onClick={() => setChanging((c) => !c)}
      className={`text-[12px] font-bold hover:underline ${onBlue ? 'text-white' : 'text-brand'}`}
    >
      {changing ? 'Cancel' : 'Change'}
    </button>
  );

  const gradedYears = years.filter((y) => y.result.qpi !== null).length;

  return (
    <>
      {/* Desktop sidebar: program and year navigation */}
      <SidebarContent>
        <div className="p-3">
          <p className="px-1.5 pt-1 pb-1.5 text-[11.5px] font-semibold text-ink-faint">
            Your years · {gradedYears} of {years.length}
          </p>
          <ul className="space-y-0.5">
            {years.map((y) => {
              const active = y.key === year?.key;
              return (
                <li key={y.key}>
                  <button
                    type="button"
                    onClick={() => setYearKey(y.key)}
                    aria-current={active ? 'true' : undefined}
                    className={`w-full rounded-lg px-2.5 py-1.5 text-left transition-colors ${
                      active ? 'bg-brand-soft' : 'hover:bg-surface'
                    }`}
                  >
                    <span
                      className={`block text-[13.5px] ${active ? 'font-bold text-brand' : 'font-semibold text-ink'}`}
                    >
                      {y.label}
                    </span>
                    <span className="block text-[11.5px] text-ink-faint tabular-nums">
                      {yearStatus(y, precise)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </SidebarContent>

      <div className="min-w-0">
        {/* Blue title band: program, Change, and the big QPI readout */}
        <TitleBand>
          <div className="space-y-4 px-4 pt-6 pb-7 sm:px-6 lg:px-8 lg:pt-7 lg:pb-8">
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-[14px] font-bold lg:text-[15px]">
                {titleCase(program.description)}
              </p>
              {changeButton(true)}
            </div>
            <QpiSummary
              summary={summary}
              precise={precise}
              onTogglePrecise={() => setPrecise((p) => !p)}
              variant="compact"
              tone="onBlue"
            />
          </div>
        </TitleBand>

        <div className="px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          {/* Year pills: on phones, and on desktop while the sidebar (with its year list) is collapsed */}
          <div className={collapsed ? '' : 'lg:hidden'}>
            <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
              {years.map((y) => {
                const active = y.key === year?.key;
                return (
                  <button
                    key={y.key}
                    type="button"
                    onClick={() => setYearKey(y.key)}
                    aria-current={active ? 'true' : undefined}
                    className={`shrink-0 rounded-full border px-3 py-1.5 text-[12.5px] whitespace-nowrap ${
                      active
                        ? 'border-brand/20 bg-brand-soft font-bold text-brand'
                        : 'border-line bg-paper font-semibold text-ink-muted hover:text-ink'
                    }`}
                  >
                    {y.label}
                    {y.result.qpi !== null && (
                      <span className="ml-1.5 font-extrabold tabular-nums">
                        {formatQpi(y.result.qpi, precise)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {changing && (
            <div className={`mt-4 ${collapsed ? '' : 'lg:mt-0'} lg:mb-2`}>
              <ProgramSelector
                programs={programs}
                selected={program}
                onSelect={selectProgram}
                autoFocus
              />
            </div>
          )}

          {year ? (
            <div className={`mt-5 ${collapsed || changing ? '' : 'lg:mt-0'}`}>
              <div className="mb-4 flex items-baseline justify-between gap-3">
                <h2 className="text-[1.375rem] font-extrabold tracking-tight text-ink">
                  {year.label}
                </h2>
                <span className="text-[12px] text-ink-faint tabular-nums">
                  {yearStatus(year, precise)}
                </span>
              </div>
              <div className="space-y-6">
                {year.sections.map((s) => (
                  <SemesterCard key={s.key} section={s} actions={actions} precise={precise} />
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-6 text-sm text-ink-muted">
              This program has no subjects in the loaded data.
            </p>
          )}

          <div className="mt-8 max-w-sm rounded-card border border-line bg-paper p-2">
            {toolbar}
          </div>
        </div>
      </div>
    </>
  );
}
