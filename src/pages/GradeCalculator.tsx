import { useEffect, useMemo, useState } from 'react';
import { TitleBand } from '../components/PageHeader';
import { KEYS, readItem, writeItem } from '../lib/storage';
import {
  courseResult,
  defaultGradeState,
  LETTER_BANDS,
  neededForTarget,
  newId,
  newItem,
  PASSING,
  sanitizeGradeState,
  type GradeCalcState,
  type Term,
  type TermItem,
} from '../lib/termGrades';
import { Plus, X } from 'lucide-react';

const fmt = (n: number | null, d = 2) => (n === null ? '—' : n.toFixed(d));

function loadState(): GradeCalcState {
  const raw = readItem(KEYS.gradeCalc);
  if (!raw) return defaultGradeState();
  try {
    return sanitizeGradeState(JSON.parse(raw));
  } catch {
    return defaultGradeState();
  }
}

/** Number input that allows a blank value (null). */
function NumField({
  value,
  onChange,
  label,
  className = '',
  placeholder,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  label: string;
  className?: string;
  placeholder?: string;
}) {
  return (
    <input
      type="number"
      inputMode="decimal"
      min="0"
      step="any"
      aria-label={label}
      placeholder={placeholder}
      value={value ?? ''}
      onChange={(e) => {
        const v = e.target.value.trim();
        const n = Number(v);
        onChange(v === '' || !Number.isFinite(n) ? null : n);
      }}
      className={`h-8 rounded-md border border-line-strong bg-paper px-2 text-right text-[13px] font-semibold tabular-nums outline-none placeholder:font-normal placeholder:text-ink-faint focus:border-addu focus:ring-2 focus:ring-addu/20 ${className}`}
    />
  );
}

const textField =
  'h-8 min-w-0 rounded-md border border-transparent bg-transparent px-2 text-[13px] outline-none placeholder:text-ink-faint hover:border-line focus:border-addu focus:bg-paper focus:ring-2 focus:ring-addu/20';

export default function GradeCalculator() {
  const [state, setState] = useState<GradeCalcState>(loadState);
  const [target, setTarget] = useState<string>('B+');
  const result = useMemo(() => courseResult(state), [state]);
  const base = state.settings.base;

  useEffect(() => {
    const t = window.setTimeout(() => writeItem(KEYS.gradeCalc, JSON.stringify(state)), 250);
    return () => window.clearTimeout(t);
  }, [state]);

  const updateTerm = (id: string, patch: Partial<Term>) =>
    setState((s) => ({ ...s, terms: s.terms.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  const updateItem = (termId: string, itemId: string, patch: Partial<TermItem>) =>
    setState((s) => ({
      ...s,
      terms: s.terms.map((t) =>
        t.id === termId
          ? { ...t, items: t.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)) }
          : t,
      ),
    }));
  const addItem = (termId: string) =>
    setState((s) => ({
      ...s,
      terms: s.terms.map((t) => (t.id === termId ? { ...t, items: [...t.items, newItem()] } : t)),
    }));
  const removeItem = (termId: string, itemId: string) =>
    setState((s) => ({
      ...s,
      terms: s.terms.map((t) =>
        t.id === termId ? { ...t, items: t.items.filter((it) => it.id !== itemId) } : t,
      ),
    }));

  const totalWeight = state.terms.reduce((s, t) => s + Math.max(0, t.weight), 0);
  const targetBand = LETTER_BANDS.find((b) => b.letter === target) ?? LETTER_BANDS[1];
  const needed = neededForTarget(state, targetBand.min);
  const projected = result.percent !== null && result.weightDone < 1;

  return (
    <>
      <TitleBand>
        <div className="mx-auto w-full max-w-4xl space-y-4 px-4 pt-6 pb-7 sm:px-6 lg:px-10 lg:pt-7 lg:pb-8">
          <div className="flex items-center justify-between gap-3">
            <input
              aria-label="Course name"
              placeholder="Course name (optional)"
              value={state.course}
              onChange={(e) => setState((s) => ({ ...s, course: e.target.value }))}
              className="-ml-2 h-8 min-w-0 flex-1 rounded-md bg-transparent px-2 text-[15px] font-bold text-white outline-none placeholder:font-semibold placeholder:text-ice/70 hover:bg-white/10 focus:bg-white/10"
            />
            <span className="shrink-0 text-[12px] font-semibold text-ice">Base {base}</span>
          </div>
          <p className="eyebrow !text-ice">{projected ? 'Projected grade' : 'Final grade'}</p>
          <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
            <span className="figure text-[3.25rem]">
              {result.percent === null ? (
                <span className="figure-ghost" aria-label="No grade yet">
                  0.00
                </span>
              ) : (
                fmt(result.percent)
              )}
            </span>
            {result.letter && (
              <span className="mb-1.5 rounded-full bg-white px-2.5 py-0.5 text-[12px] font-extrabold text-brand">
                {result.letter} · {result.points?.toFixed(1)}
              </span>
            )}
            {result.passing !== null && (
              <span
                className={`mb-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ${
                  result.passing ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                }`}
              >
                {result.passing ? 'Passing' : `Below ${PASSING}`}
              </span>
            )}
            {result.percent === null && (
              <span className="mb-1.5 text-[13px] text-ice/80">no scores yet</span>
            )}
          </div>
          <div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-white transition-[width] duration-500"
                style={{ width: `${Math.round(result.weightDone * 100)}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[12px] text-ice/80 tabular-nums">
              <span>{Math.round(result.weightDone * 100)}% of the grade scored</span>
              <span>
                {state.terms
                  .map((t, i) => `${t.name || 'Term'} ${fmt(result.terms[i].grade, 0)}`)
                  .join(' · ')}
              </span>
            </div>
          </div>
        </div>
      </TitleBand>

      <section className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <div className="grid gap-4 md:grid-cols-2">
          {state.terms.map((t, i) => {
            const r = result.terms[i];
            return (
              <div
                key={t.id}
                className="flex flex-col overflow-hidden rounded-card border border-line bg-paper"
              >
                <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
                  <input
                    aria-label="Term name"
                    value={t.name}
                    onChange={(e) => updateTerm(t.id, { name: e.target.value })}
                    className={`${textField} -ml-1 flex-1 text-[14px] font-extrabold text-ink`}
                  />
                  <label className="flex items-center gap-1 text-[12px] text-ink-faint">
                    <NumField
                      label={`${t.name} weight`}
                      value={t.weight}
                      onChange={(v) => updateTerm(t.id, { weight: v ?? 0 })}
                      className="w-14"
                    />
                    %
                  </label>
                  <span className="w-14 text-right text-[18px] font-extrabold text-ink tabular-nums">
                    {fmt(r.grade, 1)}
                  </span>
                </div>
                <ul>
                  {t.items.map((it, j) => (
                    <li
                      key={it.id}
                      className="group flex items-center gap-1.5 border-b border-line px-3 py-1.5"
                    >
                      <input
                        aria-label="Item name"
                        placeholder={j === 0 ? 'Exam, quiz, project…' : 'Item'}
                        value={it.name}
                        onChange={(e) => updateItem(t.id, it.id, { name: e.target.value })}
                        className={`${textField} -ml-2 flex-1 text-ink-muted`}
                      />
                      <NumField
                        label={`${it.name || 'Item'} score`}
                        placeholder="score"
                        value={it.score}
                        onChange={(v) => updateItem(t.id, it.id, { score: v })}
                        className="w-16"
                      />
                      <span className="text-ink-faint">/</span>
                      <NumField
                        label={`${it.name || 'Item'} total`}
                        placeholder="total"
                        value={it.total}
                        onChange={(v) => updateItem(t.id, it.id, { total: v })}
                        className="w-16"
                      />
                      <button
                        type="button"
                        aria-label={`Remove ${it.name || 'item'}`}
                        onClick={() => removeItem(t.id, it.id)}
                        className="grid size-7 shrink-0 place-items-center rounded-md text-ink-faint hover:bg-red-50 hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                      >
                        <X aria-hidden className="size-4" />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex items-center justify-between px-3 py-2 text-[12px]">
                  <button
                    type="button"
                    onClick={() => addItem(t.id)}
                    className="inline-flex items-center gap-1 font-medium text-ink-faint hover:text-brand"
                  >
                    <Plus aria-hidden className="size-3.5" /> Add a score
                  </button>
                  <span className="text-ink-faint tabular-nums">
                    {r.possible > 0
                      ? `${r.scored} / ${r.possible} raw · ${fmt((r.fraction ?? 0) * 100, 1)}%`
                      : 'no scores'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-card border border-line bg-paper p-5">
          <h2 className="text-lg font-extrabold tracking-tight text-ink">What do I need?</h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {LETTER_BANDS.filter((b) => b.letter !== 'F').map((b) => (
              <button
                key={b.letter}
                type="button"
                onClick={() => setTarget(b.letter)}
                aria-pressed={target === b.letter}
                className={`rounded-full border px-3 py-1 text-[12.5px] font-bold ${
                  target === b.letter
                    ? 'border-brand/20 bg-brand-soft text-brand'
                    : 'border-line text-ink-muted hover:text-ink'
                }`}
              >
                {b.letter} <span className="font-medium opacity-70">{b.min}+</span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-[13.5px] text-ink-muted">
            {needed === null ? (
              'Every term has scores, so there’s nothing left to plan. Clear a term to see what you’d need in it.'
            ) : needed.guaranteed ? (
              <>
                You’ll get at least <strong className="text-ink">{target}</strong> even with zeros
                in the remaining terms.
              </>
            ) : !needed.reachable ? (
              <>
                <strong className="text-ink">{target}</strong> is out of reach: you’d need{' '}
                {fmt(needed.termGrade, 1)} in the remaining terms, above 100.
              </>
            ) : (
              <>
                To finish with <strong className="text-ink">{target}</strong> ({targetBand.min}+),
                you need an average of{' '}
                <strong className="text-ink">{fmt(needed.termGrade, 1)}</strong> in the remaining
                terms, which is <strong className="text-ink">{fmt(needed.raw * 100, 1)}%</strong> of
                the raw scores
                {base > 0 ? ` on base ${base}` : ''}.
              </>
            )}
          </p>
        </div>

        <details className="group rounded-card border border-line bg-paper">
          <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3.5 text-[14px] font-extrabold text-ink">
            Customize
            <span className="text-[12px] font-semibold text-ink-faint group-open:hidden">
              Base {base} · {state.terms.length} terms
            </span>
          </summary>
          <div className="space-y-5 border-t border-line px-5 py-4 text-[13px]">
            <div>
              <p className="font-bold text-ink">Transmutation base</p>
              <p className="mt-0.5 text-ink-faint">
                Term grade = (score ÷ total) × {100 - base} + {base}. AdDU uses base 40.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {[40, 50, 0].map((b) => (
                  <button
                    key={b}
                    type="button"
                    aria-pressed={base === b}
                    onClick={() =>
                      setState((s) => ({ ...s, settings: { ...s.settings, base: b } }))
                    }
                    className={`rounded-full border px-3 py-1 font-bold ${
                      base === b
                        ? 'border-brand/20 bg-brand-soft text-brand'
                        : 'border-line text-ink-muted hover:text-ink'
                    }`}
                  >
                    {b === 0 ? 'Plain %' : `Base ${b}`}
                  </button>
                ))}
                <label className="ml-1 flex items-center gap-1.5 text-ink-faint">
                  Custom
                  <NumField
                    label="Custom base"
                    value={base}
                    onChange={(v) =>
                      v !== null &&
                      v >= 0 &&
                      v < 100 &&
                      setState((s) => ({ ...s, settings: { ...s.settings, base: v } }))
                    }
                    className="w-16"
                  />
                </label>
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                checked={state.settings.roundFinal}
                onChange={(e) =>
                  setState((s) => ({
                    ...s,
                    settings: { ...s.settings, roundFinal: e.target.checked },
                  }))
                }
                className="mt-0.5 size-4 accent-addu"
              />
              <span>
                <span className="font-bold text-ink">Round the final grade to a whole number</span>
                <span className="block text-ink-faint">
                  Turn on if your teacher rounds (87.5 becomes 88, a B+).
                </span>
              </span>
            </label>

            <div>
              <p className="font-bold text-ink">Terms and weights</p>
              <p className="mt-0.5 text-ink-faint">
                Weights add up to {Math.round(totalWeight * 100) / 100}%
                {Math.abs(totalWeight - 100) > 0.001
                  ? '; they’re scaled to 100% when combined.'
                  : '.'}
              </p>
              <ul className="mt-2 space-y-1.5">
                {state.terms.map((t) => (
                  <li key={t.id} className="flex items-center gap-2">
                    <input
                      aria-label="Term name"
                      value={t.name}
                      onChange={(e) => updateTerm(t.id, { name: e.target.value })}
                      className="h-8 min-w-0 flex-1 rounded-md border border-line-strong bg-paper px-2 font-semibold outline-none focus:border-addu focus:ring-2 focus:ring-addu/20"
                    />
                    <NumField
                      label={`${t.name} weight`}
                      value={t.weight}
                      onChange={(v) => updateTerm(t.id, { weight: v ?? 0 })}
                      className="w-16"
                    />
                    <span className="text-ink-faint">%</span>
                    <button
                      type="button"
                      aria-label={`Remove ${t.name}`}
                      disabled={state.terms.length <= 1}
                      onClick={() =>
                        setState((s) => ({ ...s, terms: s.terms.filter((x) => x.id !== t.id) }))
                      }
                      className="grid size-7 place-items-center rounded-md text-ink-faint hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                    >
                      <X aria-hidden className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() =>
                  setState((s) => ({
                    ...s,
                    terms: [
                      ...s.terms,
                      { id: newId('term'), name: 'New term', weight: 25, items: [newItem()] },
                    ],
                  }))
                }
                className="mt-2 inline-flex items-center gap-1 font-semibold text-brand hover:underline"
              >
                <Plus aria-hidden className="size-3.5" /> Add a term
              </button>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-line pt-4">
              <button
                type="button"
                onClick={() =>
                  setState((s) => ({
                    ...s,
                    settings: { base: 40, roundFinal: false },
                    terms: defaultGradeState().terms.map((d, i) => ({
                      ...d,
                      items: s.terms[i]?.items ?? d.items,
                    })),
                  }))
                }
                className="font-semibold text-ink-muted hover:text-ink"
              >
                Reset to AdDU default
              </button>
              <button
                type="button"
                onClick={() =>
                  confirm('Clear every score and start over?') && setState(defaultGradeState())
                }
                className="font-semibold text-ink-muted hover:text-red-600"
              >
                Clear all scores
              </button>
            </div>
          </div>
        </details>

        <p className="text-[12px] leading-relaxed text-ink-faint">
          Letter grades follow AdDU’s bands: A 92–100, B+ 88–91, B 84–87, C+ 80–83, C 76–79, D
          72–75, F below 72. AdDU doesn’t set term weights university-wide, so they start equal;
          match them to your syllabus. Your teacher’s computation has the final word.
        </p>
      </section>
    </>
  );
}
