import { useMemo, useRef, useState } from "react";
import Card from "../components/Card";
import PageHeader from "../components/PageHeader";
import { ProgramSelector } from "../components/ProgramSelector";
import { QpiSummaryBar } from "../components/QpiSummaryBar";
import { Toolbar } from "../components/Toolbar";
import { YearSection } from "../components/YearSection";
import { useCurriculum } from "../hooks/useCurriculum";
import { useProgramState } from "../hooks/useProgramState";
import { useQpiCalculator } from "../hooks/useQpiCalculator";
import { titleCase } from "../lib/text";
import { downloadBackup, emptyState, KEYS, parseBackup, readItem, saveProgramState, writeItem } from "../lib/storage";
import type { Program } from "../types/curriculum";

export default function Calculator() {
  const curriculum = useCurriculum();
  const programs = useMemo(() => (curriculum.status === "ready" ? curriculum.data.programs : []), [curriculum]);
  const fetchedAt = curriculum.status === "ready" ? curriculum.data.fetchedAt : "";

  const [programCode, setProgramCode] = useState<string | null>(() => readItem(KEYS.lastProgram));
  const program: Program | null = useMemo(
    () => programs.find((p) => p.code === programCode) ?? null,
    [programs, programCode],
  );

  const { state, actions } = useProgramState(program ? program.code : null);
  const summary = useQpiCalculator(program, state);
  const [precise, setPrecise] = useState(false);
  const selectorRef = useRef<HTMLInputElement>(null);

  const selectProgram = (p: Program) => {
    setProgramCode(p.code);
    writeItem(KEYS.lastProgram, p.code);
  };

  const hasData =
    Object.keys(state.grades).length > 0 ||
    Object.keys(state.custom).length > 0 ||
    Object.keys(state.unitOverrides).length > 0 ||
    Object.keys(state.completed).length > 0;

  const handleImport = async (file: File) => {
    const parsed = parseBackup(await file.text());
    if (!parsed) {
      alert("That file isn't a Unitly backup.");
      return;
    }
    const target = parsed.program && programs.some((p) => p.code === parsed.program) ? parsed.program : program?.code;
    if (!target) {
      alert("Pick a program first, then import.");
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

  return (
    <section className="space-y-6 sm:space-y-8">
      <div className="space-y-4">
        <PageHeader title="QPI Calculator" />

        {curriculum.status === "loading" && (
          <div className="h-14 animate-pulse rounded-xl bg-white/30" aria-label="Loading curriculum" />
        )}
        {curriculum.status === "error" && (
          <p className="rounded-xl bg-white p-4 text-sm text-red-700 shadow-sheet">
            Couldn't load the curriculum ({curriculum.message}). Check that <code>public/data/curriculum.json</code>{" "}
            exists.
          </p>
        )}
        {curriculum.status === "ready" && (
          <ProgramSelector ref={selectorRef} programs={programs} selected={program} onSelect={selectProgram} />
        )}
      </div>

      {program && summary && (
        <>
          <Card className="space-y-4">
            <div>
              <h2 className="font-serif text-2xl font-bold text-ink sm:text-[1.75rem]">{titleCase(program.description)}</h2>
            </div>
            <Toolbar
              hasData={hasData}
              onExport={() => downloadBackup(program.code, fetchedAt, state)}
              onImport={handleImport}
              onClearGrades={() => {
                if (confirm(`Clear all grades for ${program.code}? Custom subjects and unit edits are kept.`))
                  actions.clearGrades();
              }}
              onReset={() => {
                if (confirm(`Reset ${program.code}? This removes grades, custom subjects, unit edits and completed marks.`))
                  actions.replace(emptyState());
              }}
            />
          </Card>

          <QpiSummaryBar
            programCode={program.code}
            summary={summary}
            precise={precise}
            onTogglePrecise={() => setPrecise((p) => !p)}
            onChangeProgram={() => {
              window.scrollTo({ top: 0, behavior: "smooth" });
              setTimeout(() => selectorRef.current?.focus(), 250);
            }}
          />

          <div className="space-y-8">
            {summary.years.length === 0 && <p className="text-ink-muted">This program has no subjects in the loaded data.</p>}
            {summary.years.map((y) => (
              <YearSection key={y.key} year={y} actions={actions} precise={precise} />
            ))}
          </div>
        </>
      )}

    </section>
  );
}
