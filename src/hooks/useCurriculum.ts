import { useEffect, useState } from "react";
import type { CurriculumDataset } from "../types/curriculum";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: CurriculumDataset };

export function useCurriculum(): State {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    fetch(`${import.meta.env.BASE_URL}data/curriculum.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: CurriculumDataset) => {
        if (!data || !Array.isArray(data.programs)) throw new Error("Unexpected curriculum format");
        if (!cancelled) setState({ status: "ready", data });
      })
      .catch((e: Error) => {
        if (!cancelled) setState({ status: "error", message: e.message });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
