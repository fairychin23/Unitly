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
import { DEANS_LIST_MIN, HONORS } from "../lib/qpi";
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
        <PageHeader title="QPI Calculator">
          Pick your program and type in your grades — your semestral, yearly and cumulative QPI update instantly.
        </PageHeader>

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

      {!program && curriculum.status === "ready" && (
        <Card className="space-y-2 text-sm text-ink-muted">
          <p className="font-medium text-ink">Start by choosing your degree program above.</p>
          <p>
            Search by code (BS-IT), name (Computer Science) or division (NS). Your grades are saved in this browser only
            — no login, nothing uploaded.
          </p>
        </Card>
      )}

      {program && summary && (
        <>
          <Card className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-ink sm:text-xl">{program.description}</h2>
              <p className="text-sm text-ink-muted">
                {program.code}
                {program.division && ` · ${program.division}`} · Type a grade (A, B+, 3.5…) or tap the arrow. Enter
                jumps to the next subject.
              </p>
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

      <div className="space-y-1.5 text-xs text-ink-muted">
        {fetchedAt && (
          <p>
            Curriculum data fetched <strong className="font-semibold text-ink">{fetchedAt}</strong> · {programs.length}{" "}
            programs.
          </p>
        )}
        <p>
          Honors shown are estimates: {HONORS.map((h) => `${h.label} ${h.min.toFixed(2)}`).join(", ")}, and Dean's List{" "}
          {DEANS_LIST_MIN.toFixed(2)} per semester. Confirm cutoffs and any extra requirements in the current AdDU
          Student Handbook.
        </p>
      </div>
    </section>
  );
}
