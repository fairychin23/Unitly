import type { QpiSummary } from "../hooks/useQpiCalculator";
import { formatQpi, formatUnits, latinHonor } from "../lib/qpi";

interface Props {
  programCode: string;
  summary: QpiSummary;
  precise: boolean;
  onTogglePrecise: () => void;
  onChangeProgram: () => void;
}

/** Live QPI readout that sticks to the top of the screen while grades are entered. */
export function QpiSummaryBar({ programCode, summary, precise, onTogglePrecise, onChangeProgram }: Props) {
  const cum = summary.cumulative;
  const actual = summary.actual;
  const honor = latinHonor(cum.qpi, summary.hasFailure);

  return (
    <div className="sticky top-0 z-20 -mx-4 bg-brand px-4 py-2.5 text-white shadow-raise sm:mx-0 sm:rounded-card sm:px-5">
      <div className="flex items-center gap-3 sm:gap-6">
        <div className="min-w-0">
          <div className="text-[10px] font-medium tracking-wide text-white/65 uppercase">
            {actual ? "Projected" : "Cumulative QPI"}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-mono text-2xl leading-tight font-bold tabular-nums sm:text-3xl">
              {formatQpi(cum.qpi, precise)}
            </span>
            {honor && (
              <span className="rounded-full bg-amber-300 px-2 py-0.5 text-[11px] font-bold whitespace-nowrap text-amber-950">
                {honor}
              </span>
            )}
          </div>
        </div>

        {actual && (
          <div className="min-w-0 border-l border-white/20 pl-3 sm:pl-6">
            <div className="text-[10px] font-medium tracking-wide text-white/65 uppercase">Actual</div>
            <div className="font-mono text-xl leading-tight font-bold tabular-nums sm:text-2xl">
              {formatQpi(actual.qpi, precise)}
            </div>
          </div>
        )}

        <div className="hidden border-l border-white/20 pl-6 sm:block">
          <div className="text-[10px] font-medium tracking-wide text-white/65 uppercase">Units graded</div>
          <div className="font-mono text-lg tabular-nums">
            {formatUnits(cum.gradedUnits)}
            <span className="text-white/55"> / {formatUnits(summary.totalUnits)}</span>
          </div>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onTogglePrecise}
            aria-pressed={precise}
            title="Show the official 4-decimal QPI used for honors"
            className={`hidden h-9 rounded-lg px-2 font-mono text-xs sm:block ${
              precise ? "bg-white text-brand" : "text-white/80 hover:bg-white/10"
            }`}
          >
            .0000
          </button>
          <button
            type="button"
            onClick={onChangeProgram}
            title="Change program"
            className="h-9 max-w-28 truncate rounded-lg bg-white/15 px-2.5 text-xs font-semibold hover:bg-white/25"
          >
            {programCode}
          </button>
        </div>
      </div>

      <div className="mt-1 flex items-center justify-between text-[11px] text-white/65 sm:hidden">
        <span>
          {formatUnits(cum.gradedUnits)} / {formatUnits(summary.totalUnits)} units graded
        </span>
        <button
          type="button"
          onClick={onTogglePrecise}
          aria-pressed={precise}
          className={`rounded px-1.5 py-0.5 font-mono ${precise ? "bg-white text-brand" : "text-white/75"}`}
        >
          {precise ? "4 decimals" : "2 decimals"}
        </button>
      </div>
    </div>
  );
}
