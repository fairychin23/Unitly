import { useEffect, useMemo, useRef, useState } from 'react';
import { useTweenedNumber } from '../hooks/useTweenedNumber';
import { Modal } from './Modal';
import { buildSisState, parseSis, rankPrograms } from '../lib/sisImport';
import type { ProgramState } from '../lib/storage';
import { titleCase } from '../lib/text';
import type { Program } from '../types/curriculum';

interface Props {
  programs: Program[];
  /** The program open right now, preferred when it matches as well as the best guess. */
  current: Program | null;
  /** Whether a program already has saved data, to warn before replacing it. */
  hasDataFor: (code: string) => boolean;
  onClose: () => void;
  onImport: (programCode: string, state: ProgramState) => void;
}

const PLACEHOLDER =
  'In the AdDU SIS, open your Curriculum / Grades page, select the whole table (from YEAR LEVEL down to the last subject), copy it and paste it here.\n\nYEAR LEVEL  SEMESTER      SUBJ. NO  DESCRIPTIVE TITLE          UNITS  GRADE\n1st Yr.     1st Semester  CS 1131   COMPUTER PROGRAMMING 1     3      A';

/** Paste the SIS curriculum table and turn it into this program's plan and grades. */
export function SisImportDialog({ programs, current, hasDataFor, onClose, onImport }: Props) {
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    area.current?.focus({ preventScroll: true });
  }, []);

  const parsed = useMemo(() => parseSis(text), [text]);
  const ranked = useMemo(() => rankPrograms(programs, parsed.rows), [programs, parsed.rows]);

  const guess = useMemo(() => {
    if (!ranked.length) return current?.code ?? null;
    const best = ranked[0];
    const cur = current && ranked.find((r) => r.program.code === current.code);
    return cur && cur.score >= best.score - 0.05 ? cur.program.code : best.program.code;
  }, [ranked, current]);

  const targetCode = picked ?? guess;
  const target = programs.find((p) => p.code === targetCode) ?? null;
  const result = useMemo(
    () => (target && parsed.rows.length ? buildSisState(target, parsed.rows) : null),
    [target, parsed.rows],
  );

  const scoreOf = new Map(ranked.map((r) => [r.program.code, r.score]));
  const ordered = [
    ...ranked.map((r) => r.program),
    ...programs.filter((p) => !scoreOf.has(p.code)).sort((a, b) => a.code.localeCompare(b.code)),
  ];

  const graded = parsed.rows.filter((r) => r.grade).length;
  const overwrites = target ? hasDataFor(target.code) : false;

  return (
    <Modal
      title="Import from SIS"
      subtitle="Brings in your subjects, semesters, units and grades exactly as the SIS lists them."
      onClose={onClose}
      bodyClassName="space-y-4 px-5 py-4"
      footer={(close) => (
        <>
          {overwrites && result && (
            <p className="mr-auto animate-fade-in text-[12px] text-amber-700">
              Replaces what's saved for {target?.code}.
            </p>
          )}
          <button
            type="button"
            onClick={() => close()}
            className="press rounded-full px-4 py-2 text-sm font-medium text-ink-muted hover:bg-surface hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!result || !target}
            onClick={() => {
              if (!target || !result) return;
              const { code } = target;
              const { state } = result;
              close(() => onImport(code, state));
            }}
            className="press rounded-full bg-brand px-5 py-2 text-sm font-medium text-white shadow-[0_8px_20px_-10px_rgb(3_62_165/0.8)] hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          >
            Import {parsed.rows.length > 0 ? `${parsed.rows.length} subjects` : ''}
          </button>
        </>
      )}
    >
      {() => (
        <>
          <div>
            <label htmlFor="sis-import-paste" className="sr-only">
              Pasted SIS table
            </label>
            <textarea
              ref={area}
              id="sis-import-paste"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setPicked(null);
              }}
              rows={7}
              spellCheck={false}
              placeholder={PLACEHOLDER}
              className="block w-full resize-y rounded-xl border border-line bg-paper px-3 py-2.5 font-mono text-base leading-relaxed text-ink placeholder:text-ink-muted/70 focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none sm:text-xs"
            />
            {text.trim() && (
              <p
                key={parsed.rows.length === 0 ? 'none' : 'some'}
                className="mt-1.5 animate-fade-in text-[12px] text-ink-muted"
              >
                {parsed.rows.length === 0 ? (
                  <span className="text-red-600">
                    No subjects found. Copy the whole table, including the year and semester
                    columns.
                  </span>
                ) : (
                  <>
                    Found <b className="text-ink">{parsed.rows.length}</b> subjects,{' '}
                    <b className="text-ink">{graded}</b> with grades.
                    {parsed.skipped.length > 0 && (
                      <span className="text-amber-700">
                        {' '}
                        {parsed.skipped.length} line{parsed.skipped.length === 1 ? '' : 's'}{' '}
                        couldn't be read and will be skipped.
                      </span>
                    )}
                  </>
                )}
              </p>
            )}
          </div>

          {parsed.rows.length > 0 && (
            <div className="animate-rise space-y-4">
              <div>
                <label htmlFor="sis-import-program" className="eyebrow mb-1.5 block">
                  Program
                </label>
                <select
                  id="sis-import-program"
                  value={targetCode ?? ''}
                  onChange={(e) => setPicked(e.target.value || null)}
                  className="block w-full rounded-lg border border-line bg-paper px-3 py-2 text-[14px] text-ink focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none"
                >
                  {!targetCode && <option value="">Pick your program</option>}
                  {ordered.map((p) => {
                    const s = scoreOf.get(p.code);
                    return (
                      <option key={p.code} value={p.code}>
                        {titleCase(p.description)} ({p.code})
                        {s !== undefined ? ` · ${Math.round(s * 100)}% match` : ''}
                      </option>
                    );
                  })}
                </select>
                {!picked && ranked.length > 0 && (
                  <p className="mt-1 text-[12px] text-ink-faint">
                    Picked from the subject codes you pasted.
                  </p>
                )}
              </div>

              {result && target && (
                <div className="rounded-xl border border-line bg-surface px-4 py-3 text-[13px] text-ink-muted">
                  <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4">
                    <Stat n={result.matched} label="matched" />
                    <Stat n={result.added} label="added" />
                    <Stat n={result.graded} label="grades" />
                    <Stat n={result.completedSections} label="semesters done" />
                  </ul>
                  <p className="mt-2.5 text-[12px] leading-relaxed">
                    {result.added > 0 &&
                      'Subjects that aren’t in the same semester of the loaded curriculum are added as your own. '}
                    {result.hidden > 0 &&
                      `${result.hidden} curriculum subject${result.hidden === 1 ? '' : 's'} not on your SIS will be hidden (you can restore them). `}
                    Semesters with grades are marked Completed.
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </Modal>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  const shown = Math.round(useTweenedNumber(n, { duration: 700 }));
  return (
    <li>
      <b className="block text-[1.125rem] leading-tight font-extrabold text-ink tabular-nums">
        {shown}
      </b>
      {label}
    </li>
  );
}
