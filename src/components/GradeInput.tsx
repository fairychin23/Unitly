import { useEffect, useRef, useState } from "react";
import { NEUTRAL_LABELS, NEUTRAL_MARKS, NUMERIC_GRADES, parseGrade } from "../lib/grades";

interface Props {
  value: string;
  onChange: (v: string) => void;
  label: string;
}

/** Move focus to the next/previous grade input on the page. */
function focusSibling(from: HTMLElement, dir: 1 | -1) {
  const all = Array.from(document.querySelectorAll<HTMLInputElement>("input[data-grade-input]"));
  const next = all[all.indexOf(from as HTMLInputElement) + dir];
  if (next) {
    next.focus();
    next.select();
  }
}

export function GradeInput({ value, onChange, label }: Props) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const parsed = parseGrade(value);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const pick = (g: string) => {
    onChange(g);
    setOpen(false);
  };

  const neutral = parsed.valid && parsed.mark !== "" && parsed.points === null;

  return (
    <div ref={wrap} className="relative flex items-stretch">
      <input
        data-grade-input
        aria-label={`Grade for ${label}`}
        aria-invalid={!parsed.valid}
        title={!parsed.valid ? "Use A, B+, B, C+, C, D, F, FD, W, WP, S, U, INC or 4.0–0" : NEUTRAL_LABELS[parsed.mark]}
        value={value}
        placeholder="—"
        inputMode="text"
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        maxLength={4}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        onFocus={(e) => e.target.select()}
        onBlur={() => {
          if (parsed.valid && parsed.mark !== value) onChange(parsed.mark);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === "ArrowDown") {
            e.preventDefault();
            if (parsed.valid && parsed.mark !== value) onChange(parsed.mark);
            focusSibling(e.currentTarget, 1);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            focusSibling(e.currentTarget, -1);
          }
        }}
        className={`h-11 w-14 rounded-l-lg border bg-white text-center font-mono text-base font-semibold uppercase outline-none focus:z-10 focus:ring-4 dark:bg-slate-900 ${
          !parsed.valid
            ? "border-red-500 text-red-600 ring-red-500/20 focus:ring-red-500/25 dark:text-red-400"
            : neutral
              ? "border-slate-300 text-slate-500 focus:border-addu focus:ring-addu/20 dark:border-slate-700 dark:text-slate-400"
              : "border-slate-300 text-slate-900 focus:border-addu focus:ring-addu/20 dark:border-slate-700 dark:text-slate-100 dark:focus:border-addu-light"
        }`}
      />
      <button
        type="button"
        aria-label={`Pick grade for ${label}`}
        aria-haspopup="menu"
        aria-expanded={open}
        tabIndex={-1}
        onClick={() => setOpen((o) => !o)}
        className="grid h-11 w-9 place-items-center rounded-r-lg border border-l-0 border-slate-300 bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-addu dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"
      >
        <svg viewBox="0 0 20 20" className="size-4" fill="currentColor">
          <path d="M5.2 7.2a.75.75 0 0 1 1.06 0L10 10.94l3.74-3.74a.75.75 0 1 1 1.06 1.06l-4.27 4.27a.75.75 0 0 1-1.06 0L5.2 8.26a.75.75 0 0 1 0-1.06z" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute top-12 right-0 z-30 w-60 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="grid grid-cols-4 gap-1.5">
            {NUMERIC_GRADES.map((g) => (
              <button
                key={g}
                type="button"
                role="menuitem"
                onClick={() => pick(g)}
                className={`h-11 rounded-lg font-mono text-sm font-semibold ${
                  parsed.mark === g
                    ? "bg-addu text-white"
                    : "bg-slate-100 text-slate-800 hover:bg-addu/10 hover:text-addu dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-addu-light/20"
                }`}
              >
                {g}
              </button>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-5 gap-1.5 border-t border-slate-100 pt-2 dark:border-slate-800">
            {NEUTRAL_MARKS.map((g) => (
              <button
                key={g}
                type="button"
                role="menuitem"
                title={NEUTRAL_LABELS[g]}
                onClick={() => pick(g)}
                className={`h-10 rounded-lg font-mono text-xs font-semibold ${
                  parsed.mark === g
                    ? "bg-slate-700 text-white dark:bg-slate-300 dark:text-slate-900"
                    : "bg-slate-50 text-slate-500 hover:bg-slate-200 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:bg-slate-700"
                }`}
              >
                {g}
              </button>
            ))}
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => pick("")}
            className="mt-2 h-9 w-full rounded-lg text-sm text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            Clear grade
          </button>
        </div>
      )}
    </div>
  );
}
