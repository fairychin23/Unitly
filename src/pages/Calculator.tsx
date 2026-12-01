import { useMemo, useState } from 'react';
import { ProgramSelector } from '../components/ProgramSelector';
import { QpiSummary } from '../components/QpiSummary';
import { TitleBand } from '../components/PageHeader';
import { SemesterCard } from '../components/SemesterCard';
import { SisImportDialog } from '../components/SisImportDialog';
import { ShareQpiDialog } from '../components/ShareQpiDialog';
import { Share2 } from 'lucide-react';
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
  loadProgramState,
  parseBackup,
  readItem,
  saveProgramState,
  writeItem,
  type ProgramState,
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
  const [sisOpen, setSisOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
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

  const stateHasData = (s: ProgramState) =>
    [s.grades, s.custom, s.unitOverrides, s.completed, s.removed].some(
      (o) => Object.keys(o).length > 0,
    );

  const applySisImport = (code: string, next: ProgramState) => {
    if (code === program?.code) {
      actions.replace(next);
    } else {
      saveProgramState(code, next);
      setProgramCode(code);
      writeItem(KEYS.lastProgram, code);
      setChanging(false);
    }
    setYearKey(null);
    setSisOpen(false);
  };

  const sisDialog = sisOpen && (
    <SisImportDialog
      programs={programs}
      current={program}
      hasDataFor={(code) =>
        code === program?.code ? hasData : stateHasData(loadProgramState(code))
      }
      onClose={() => setSisOpen(false)}
      onImport={applySisImport}
    />
  );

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
        <div className="mt-8 rounded-card border border-line bg-paper px-4 py-3.5">
          <p className="text-[13.5px] font-bold text-ink">Already have grades on the SIS?</p>
          <p className="mt-0.5 text-[13px] text-ink-muted">
            Paste your curriculum table and Unitly finds your program and fills in every grade.
          </p>
          <button
            type="button"
            onClick={() => setSisOpen(true)}
            className="mt-2 text-[13px] font-bold text-brand hover:underline"
          >
            Import from SIS
          </button>
        </div>
        {sisDialog}
      </section>
    );
  }

  const toolbar = (
    <Toolbar
      hasData={hasData}
      onExport={() => downloadBackup(program.code, fetchedAt, state)}
      onImport={handleImport}
      onImportSis={() => setSisOpen(true)}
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
                    className={`w-full rounded-lg px-2.5 py-1.5 text-left transition-colors duration-200 ${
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
              <span className="flex shrink-0 items-center gap-4">
                <button
                  type="button"
                  onClick={() => setSisOpen(true)}
                  className="text-[12px] font-bold text-white/80 hover:text-white hover:underline"
                >
                  Import from SIS
                </button>
                {changeButton(true)}
              </span>
            </div>
            <QpiSummary
              summary={summary}
              precise={precise}
              onTogglePrecise={() => setPrecise((p) => !p)}
              variant="compact"
              tone="onBlue"
            />
            {summary.cumulative.qpi !== null && (
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="press group inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-brand shadow-[0_8px_24px_-12px_rgb(0_0_0/0.45)] hover:bg-ice hover:shadow-[0_12px_28px_-12px_rgb(0_0_0/0.55)]"
              >
                <Share2
                  aria-hidden
                  className="size-4 transition-transform duration-300 ease-out group-hover:-rotate-12"
                />
                Share QPI
              </button>
            )}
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
                    className={`press shrink-0 rounded-full border px-3 py-1.5 text-[12.5px] whitespace-nowrap transition-colors duration-200 ${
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
            <div className={`mt-4 animate-rise ${collapsed ? '' : 'lg:mt-0'} lg:mb-2`}>
              <ProgramSelector
                programs={programs}
                selected={program}
                onSelect={selectProgram}
                autoFocus
              />
              <p className="mt-2 text-[12px] text-ink-muted">
                Shifted programs?{' '}
                <button
                  type="button"
                  onClick={() => setSisOpen(true)}
                  className="font-bold text-brand hover:underline"
                >
                  Import from SIS
                </button>{' '}
                to bring your grades into the new curriculum. Your old program's data is kept.
              </p>
            </div>
          )}

          {year ? (
            <div
              key={year.key}
              className={`mt-5 animate-page-in ${collapsed || changing ? '' : 'lg:mt-0'}`}
            >
              <div className="mb-4 flex items-baseline justify-between gap-3">
                <h2 className="text-[1.375rem] font-extrabold tracking-tight text-ink">
                  {year.label}
                </h2>
                <span className="text-[12px] text-ink-faint tabular-nums">
                  {yearStatus(year, precise)}
                </span>
              </div>
              <div className="space-y-6">
                {year.sections.map((s, i) => (
                  <div
                    key={s.key}
                    className="animate-rise"
                    style={{ animationDelay: `${60 + i * 70}ms` }}
                  >
                    <SemesterCard section={s} actions={actions} precise={precise} />
                  </div>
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
      {sisDialog}
      {shareOpen && (
        <ShareQpiDialog
          program={program}
          summary={summary}
          precise={precise}
          onClose={() => setShareOpen(false)}
        />
      )}
    </>
  );
}
