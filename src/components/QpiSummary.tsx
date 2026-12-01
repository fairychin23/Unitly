import type { QpiSummary as Summary } from '../hooks/useQpiCalculator';
import { useTweenedNumber } from '../hooks/useTweenedNumber';
import { formatQpi, formatUnits, latinHonor } from '../lib/qpi';

interface Props {
  summary: Summary;
  precise: boolean;
  onTogglePrecise: () => void;
  /** "panel" for the desktop side panel, "compact" for the top of the page on phones. */
  variant: 'panel' | 'compact';
  /** "onBlue" for use inside the blue title band. */
  tone?: 'light' | 'onBlue';
}

/** The cumulative QPI readout: big figure, honors, and progress through the curriculum's units. */
export function QpiSummary({ summary, precise, onTogglePrecise, variant, tone = 'light' }: Props) {
  const cum = summary.cumulative;
  const actual = summary.actual;
  const honor = latinHonor(cum.qpi, summary.hasFailure);
  const total = summary.totalUnits;
  const pct = total > 0 ? Math.min(100, (cum.gradedUnits / total) * 100) : 0;
  // Numbers count up on load and glide to new values as grades change.
  const shownQpi = useTweenedNumber(cum.qpi ?? 0, { duration: 1100 });
  const shownActual = useTweenedNumber(actual?.qpi ?? 0, { duration: 1100 });
  const shownUnits = useTweenedNumber(cum.gradedUnits, { duration: 1100 });
  const shownPct = useTweenedNumber(pct, { duration: 1100 });
  // Whole numbers while counting, then the exact value (units can be halves).
  const units = shownUnits === cum.gradedUnits ? cum.gradedUnits : Math.round(shownUnits);
  const compact = variant === 'compact';
  const blue = tone === 'onBlue';
  const c = blue
    ? {
        label: 'text-ice',
        figure: 'text-white',
        faint: 'text-ice/80',
        track: 'bg-white/20',
        fill: 'bg-white',
        toggle: 'border-white/25',
        on: 'bg-white text-brand',
        off: 'text-ice hover:text-white',
        rule: 'border-white/20',
        muted: 'text-ice',
      }
    : {
        label: '',
        figure: 'text-ink',
        faint: 'text-ink-faint',
        track: 'bg-line',
        fill: 'bg-brand',
        toggle: 'border-line',
        on: 'bg-brand-soft text-brand',
        off: 'text-ink-faint hover:text-ink',
        rule: 'border-line',
        muted: 'text-ink-muted',
      };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className={`eyebrow ${blue ? '!text-ice' : ''}`}>
          {actual ? 'Projected QPI' : 'Cumulative QPI'}
        </p>
        <div
          className={`flex rounded-md border p-0.5 text-[11px] font-bold ${c.toggle}`}
          role="group"
          aria-label="Decimal places"
        >
          {[false, true].map((p) => (
            <button
              key={String(p)}
              type="button"
              aria-pressed={precise === p}
              onClick={() => precise !== p && onTogglePrecise()}
              title={p ? 'The official 4-decimal QPI used for honors' : 'Rounded to 2 decimals'}
              className={`rounded px-1.5 py-0.5 tabular-nums ${precise === p ? c.on : c.off}`}
            >
              {p ? '.0000' : '.00'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-x-3 gap-y-1.5">
        <span className={`figure ${c.figure} ${compact ? 'text-[3.25rem]' : 'text-[2.75rem]'}`}>
          {cum.qpi === null ? (
            <span className="figure-ghost" aria-label="No QPI yet">
              {precise ? '0.0000' : '0.00'}
            </span>
          ) : (
            formatQpi(shownQpi, precise)
          )}
        </span>
        {honor ? (
          <span
            key={honor}
            className="mb-1 animate-pop rounded-full bg-amber-100 px-2.5 py-0.5 text-[11.5px] font-bold text-amber-800"
          >
            {honor}
          </span>
        ) : (
          cum.qpi === null && <span className={`mb-1.5 text-[13px] ${c.faint}`}>no grades yet</span>
        )}
      </div>

      <div>
        <div
          className={`h-1.5 overflow-hidden rounded-full ${c.track}`}
          role="progressbar"
          aria-label="Units graded"
          aria-valuenow={Math.round(pct)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className={`h-full rounded-full ${c.fill}`} style={{ width: `${shownPct}%` }} />
        </div>
        <div className={`mt-1.5 flex justify-between text-[12px] tabular-nums ${c.faint}`}>
          <span>{formatUnits(units)} units graded</span>
          <span>{formatUnits(Math.max(0, total - units))} left</span>
        </div>
      </div>

      {actual && (
        <div className={`flex items-baseline justify-between border-t pt-3 text-[13px] ${c.rule}`}>
          <span className={c.muted}>Actual, completed semesters</span>
          <span className={`font-extrabold tabular-nums ${c.figure}`}>
            {actual.qpi === null ? formatQpi(null) : formatQpi(shownActual, precise)}
          </span>
        </div>
      )}
    </div>
  );
}
