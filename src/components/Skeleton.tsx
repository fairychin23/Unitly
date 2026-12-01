import { TitleBand } from './PageHeader';
import { SidebarContent } from './shell';

/** One placeholder block. `onBlue` for use inside the blue title band. */
export function Skeleton({
  className = '',
  onBlue = false,
}: {
  className?: string;
  onBlue?: boolean;
}) {
  return (
    <div
      aria-hidden
      className={`animate-pulse rounded-md ${onBlue ? 'bg-white/20' : 'bg-line'} ${className}`}
    />
  );
}

/** Varying title widths so placeholder rows don't look stamped out. */
const TITLE_WIDTHS = ['w-48', 'w-40', 'w-56', 'w-36', 'w-64', 'w-44'];

function SemesterSkeleton({ rows }: { rows: number }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between px-1">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3 w-20" />
      </div>
      <div className="overflow-hidden rounded-card border border-line bg-paper">
        {Array.from({ length: rows }, (_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 border-b border-line px-3 py-2.5 last:border-b-0 sm:px-4"
          >
            <div className="min-w-0 flex-1 space-y-1.5 sm:flex sm:items-center sm:gap-4 sm:space-y-0">
              <Skeleton className="h-3.5 w-16 sm:w-20" />
              <Skeleton className={`h-3 ${TITLE_WIDTHS[i % TITLE_WIDTHS.length]} max-w-full`} />
            </div>
            <Skeleton className="h-3 w-3" />
            <Skeleton className="h-8 w-[4.25rem]" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Calculator while the curriculum loads: band, year list, and two semester tables. */
export function CalculatorSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading your curriculum…</span>

      <SidebarContent>
        <div className="space-y-1 p-3">
          <Skeleton className="mx-1.5 mb-2.5 h-3 w-24" />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-1.5 px-2.5 py-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-2.5 w-16" />
            </div>
          ))}
        </div>
      </SidebarContent>

      <TitleBand>
        <div className="space-y-4 px-4 pt-6 pb-7 sm:px-6 lg:px-8 lg:pt-7 lg:pb-8">
          <div className="flex items-center justify-between">
            <Skeleton onBlue className="h-4 w-64 max-w-[70%]" />
            <Skeleton onBlue className="h-3.5 w-12" />
          </div>
          <Skeleton onBlue className="h-3 w-28" />
          <div className="flex items-end gap-3">
            <Skeleton onBlue className="h-12 w-36" />
            <Skeleton onBlue className="mb-1 h-5 w-24 rounded-full" />
          </div>
          <div className="space-y-2">
            <Skeleton onBlue className="h-1.5 w-full rounded-full" />
            <div className="flex justify-between">
              <Skeleton onBlue className="h-3 w-24" />
              <Skeleton onBlue className="h-3 w-14" />
            </div>
          </div>
        </div>
      </TitleBand>

      <div className="space-y-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        <div className="flex gap-1.5 lg:hidden">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-8 w-24 rounded-full" />
          ))}
        </div>
        <div className="flex items-baseline justify-between">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
        <SemesterSkeleton rows={6} />
        <SemesterSkeleton rows={5} />
      </div>
    </div>
  );
}

/** Program picker while the program list loads. */
export function PickerSkeleton() {
  return (
    <section
      role="status"
      aria-live="polite"
      className="mx-auto w-full max-w-xl px-4 py-10 sm:py-16"
    >
      <span className="sr-only">Loading programs…</span>
      <Skeleton className="h-3 w-20" />
      <Skeleton className="mt-3 h-8 w-80 max-w-full" />
      <Skeleton className="mt-3 h-3.5 w-full" />
      <Skeleton className="mt-2 h-3.5 w-2/3" />
      <Skeleton className="mt-6 h-11 w-full rounded-lg" />
    </section>
  );
}
