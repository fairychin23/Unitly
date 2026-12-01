import { useCallback, useEffect, useRef, useState } from "react";
import { emptyState, loadProgramState, saveProgramState, type CustomSubject, type ProgramState } from "../lib/storage";

/** Per-program student data with debounced autosave to localStorage. */
export function useProgramState(programCode: string | null) {
  const [state, setState] = useState<ProgramState>(() => (programCode ? loadProgramState(programCode) : emptyState()));
  const loadedFor = useRef(programCode);
  const pending = useRef<{ code: string; state: ProgramState } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    if (pending.current) {
      saveProgramState(pending.current.code, pending.current.state);
      pending.current = null;
    }
  }, []);

  // Switching programs: save the old one immediately, then load the new one.
  useEffect(() => {
    if (loadedFor.current === programCode) return;
    flush();
    loadedFor.current = programCode;
    setState(programCode ? loadProgramState(programCode) : emptyState());
  }, [programCode, flush]);

  // Make sure nothing is lost when the tab closes.
  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  const update = useCallback(
    (fn: (s: ProgramState) => ProgramState) => {
      setState((prev) => {
        const next = fn(prev);
        const code = loadedFor.current;
        if (code) {
          pending.current = { code, state: next };
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(flush, 300);
        }
        return next;
      });
    },
    [flush],
  );

  const actions = {
    setGrade: (id: string, grade: string) =>
      update((s) => {
        const grades = { ...s.grades };
        if (grade.trim() === "") delete grades[id];
        else grades[id] = grade;
        return { ...s, grades };
      }),
    setUnitOverride: (id: string, units: number | null) =>
      update((s) => {
        const unitOverrides = { ...s.unitOverrides };
        if (units === null) delete unitOverrides[id];
        else unitOverrides[id] = units;
        return { ...s, unitOverrides };
      }),
    setCompleted: (section: string, done: boolean) =>
      update((s) => {
        const completed = { ...s.completed };
        if (done) completed[section] = true;
        else delete completed[section];
        return { ...s, completed };
      }),
    addCustom: (section: string): string => {
      const id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      update((s) => ({
        ...s,
        custom: { ...s.custom, [section]: [...(s.custom[section] ?? []), { id, code: "", title: "", units: 3 }] },
      }));
      return id;
    },
    updateCustom: (section: string, id: string, patch: Partial<Omit<CustomSubject, "id">>) =>
      update((s) => ({
        ...s,
        custom: { ...s.custom, [section]: (s.custom[section] ?? []).map((c) => (c.id === id ? { ...c, ...patch } : c)) },
      })),
    removeCustom: (section: string, id: string) =>
      update((s) => {
        const list = (s.custom[section] ?? []).filter((c) => c.id !== id);
        const custom = { ...s.custom };
        if (list.length) custom[section] = list;
        else delete custom[section];
        const grades = { ...s.grades };
        delete grades[id];
        return { ...s, custom, grades };
      }),
    /** Hide a curriculum subject from the plan and every QPI. Its grade is kept for restoring. */
    removeSubject: (id: string) => update((s) => ({ ...s, removed: { ...s.removed, [id]: true } })),
    restoreSubject: (id: string) =>
      update((s) => {
        const removed = { ...s.removed };
        delete removed[id];
        return { ...s, removed };
      }),
    clearGrades: () => update((s) => ({ ...s, grades: {} })),
    replace: (next: ProgramState) => update(() => next),
  };

  return { state, actions };
}

export type ProgramActions = ReturnType<typeof useProgramState>["actions"];
