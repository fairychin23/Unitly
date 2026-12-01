import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Layers, Ruler, Scale } from 'lucide-react';
import { Page } from '../components/PageHeader';
import { GRADE_POINTS, NEUTRAL_LABELS, NEUTRAL_MARKS } from '../lib/grades';
import { HONORS, LIST_MIN_UNITS, SEMESTER_LISTS } from '../lib/qpi';

const LETTERS = ['A', 'B+', 'B', 'C+', 'C', 'D', 'F', 'FD'];
const POLICY_URL = 'https://www.addu.edu.ph/academic-policies/';

/** The worked example: two subjects, shown as the calculator would add them up. */
const EXAMPLE = [
  { code: 'CS 3142', grade: 'A', units: 3 },
  { code: 'GE 1106', grade: 'C', units: 2 },
];

/** "3.80 – 4.00", "3.60 – 3.79", … from a descending list of minimums. */
function ranges(mins: readonly { min: number; label: string }[]) {
  return mins.map((t, i) => ({
    label: t.label,
    min: t.min,
    range: `${t.min.toFixed(2)} – ${i === 0 ? '4.00' : (mins[i - 1].min - 0.01).toFixed(2)}`,
  }));
}

/** Where a QPI sits on the 3.00–4.00 honors scale, as a percentage. */
const onScale = (q: number) => `${((q - 3) / 1) * 100}%`;

function Section({
  title,
  kicker,
  delay,
  children,
}: {
  title: string;
  kicker: string;
  delay: number;
  children: ReactNode;
}) {
  return (
    <section
      className="animate-rise rounded-card border border-line bg-paper p-5 sm:p-7"
      style={{ animationDelay: `${delay}ms` }}
    >
      <p className="eyebrow">{kicker}</p>
      <h2 className="mt-1 text-[1.375rem] font-extrabold tracking-tight text-ink">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Note({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex gap-3 rounded-xl bg-surface p-3.5 text-[13px] leading-relaxed text-ink-muted">
      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
        {icon}
      </span>
      <span>{children}</span>
    </li>
  );
}

function Requirement({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2 text-[13px] text-ink-muted">
      <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" />
      <span>{children}</span>
    </li>
  );
}

export default function HowItWorks() {
  const exampleUnits = EXAMPLE.reduce((t, s) => t + s.units, 0);
  const examplePoints = EXAMPLE.reduce((t, s) => t + GRADE_POINTS[s.grade] * s.units, 0);
  const honors = ranges(HONORS);
  const lists = ranges(SEMESTER_LISTS);
  // One marker per cutoff; Cum Laude and Dean's List share 3.40, so they share a marker.
  const short = (label: string) => label.replace(' Cum Laude', '').replace(/(’|')s List/, '’s');
  const byMin = new Map<number, { min: number; labels: string[]; honor: boolean; list: boolean }>();
  for (const [items, kind] of [
    [honors, 'honor'],
    [lists, 'list'],
  ] as const) {
    for (const t of items) {
      const m = byMin.get(t.min) ?? { min: t.min, labels: [], honor: false, list: false };
      m.labels.push(short(t.label));
      m[kind] = true;
      byMin.set(t.min, m);
    }
  }
  const markers = [...byMin.values()].sort((a, b) => a.min - b.min);

  return (
    <Page title="About QPI">
      <Section kicker="The formula" title="How your QPI is worked out" delay={0}>
        <p className="rounded-xl bg-surface px-4 py-3.5 text-center font-mono text-[13px] text-ink sm:text-[15px]">
          QPI = Σ (grade point × units) ÷ Σ units
        </p>

        {/* Worked example, laid out like a receipt */}
        <div className="mt-4 overflow-hidden rounded-xl border border-line">
          <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-4 border-b border-line bg-surface px-4 py-2 text-[11px] font-bold tracking-[0.04em] text-ink-faint uppercase">
            <span>Subject</span>
            <span className="text-right">Points</span>
            <span className="text-right">Units</span>
            <span className="w-10 text-right">Total</span>
          </div>
          {EXAMPLE.map((s) => (
            <div
              key={s.code}
              className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-x-4 border-b border-line px-4 py-2.5 text-[13.5px] tabular-nums"
            >
              <span className="font-semibold text-ink">
                {s.code}
                <span className="ml-2 rounded-md border border-line px-1.5 py-px text-[12px] font-bold">
                  {s.grade}
                </span>
              </span>
              <span className="text-right text-ink-muted">{GRADE_POINTS[s.grade].toFixed(1)}</span>
              <span className="text-right text-ink-muted">× {s.units}</span>
              <span className="w-10 text-right font-semibold text-ink">
                {GRADE_POINTS[s.grade] * s.units}
              </span>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-3 px-4 py-3">
            <span className="text-[13px] text-ink-muted tabular-nums">
              {examplePoints} ÷ {exampleUnits} units
            </span>
            <span className="figure text-[2rem] text-brand">
              {(examplePoints / exampleUnits).toFixed(2)}
            </span>
          </div>
        </div>

        <ul className="mt-4 grid gap-2.5 sm:grid-cols-3">
          <Note icon={<Scale aria-hidden className="size-4" />}>
            <b className="text-ink">Bigger subjects pull harder.</b> A 5-unit grade counts more than
            a 2-unit one.
          </Note>
          <Note icon={<Layers aria-hidden className="size-4" />}>
            <b className="text-ink">Years pool their units.</b> Yearly and cumulative QPI are not an
            average of semester QPIs.
          </Note>
          <Note icon={<Ruler aria-hidden className="size-4" />}>
            <b className="text-ink">Four decimals.</b> The official QPI is rounded to 4 places, and
            honors are checked against that.
          </Note>
        </ul>
      </Section>

      <Section kicker="Grade points" title="What each grade is worth" delay={80}>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {LETTERS.map((g) => {
            const p = GRADE_POINTS[g];
            return (
              <div
                key={g}
                className="relative overflow-hidden rounded-xl border border-line bg-surface p-3 text-center"
              >
                {/* Fill shows how much of a 4.0 the grade is worth. */}
                <span
                  aria-hidden
                  className="absolute inset-x-0 bottom-0 bg-brand/12"
                  style={{ height: `${(p / 4) * 100}%` }}
                />
                <span className="relative block font-mono text-lg font-extrabold text-ink">
                  {g}
                </span>
                <span className="relative block text-[12px] font-semibold text-ink-muted tabular-nums">
                  {p.toFixed(1)}
                </span>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-[13px] text-ink-muted">
          <span className="font-mono font-semibold text-ink">FD</span> is Failure Debarred, given
          for absences over the limit. It counts as 0, like an F.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-[13px] font-bold text-ink">Don’t count at all</p>
            <p className="mt-0.5 text-[12.5px] text-ink-muted">No points and no units.</p>
            <ul className="mt-2.5 flex flex-wrap gap-1.5">
              {NEUTRAL_MARKS.map((m) => (
                <li
                  key={m}
                  className="rounded-full border border-line bg-surface px-2.5 py-1 text-[12px] text-ink-muted"
                >
                  <span className="font-mono font-semibold text-ink">{m}</span> {NEUTRAL_LABELS[m]}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-[13px] font-bold text-ink">Graded, but excluded</p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-muted">
              <b className="text-ink">ASF and NSTP</b> carry units but stay out of the QPI. They
              still have to be passed: an F or FD in ASF means dismissal. 0-unit subjects are left
              out too.
            </p>
          </div>
        </div>
        <p className="mt-4 rounded-xl bg-surface px-4 py-3 text-[13px] text-ink-muted">
          <b className="text-ink">Retakes count twice.</b> Both the failed grade and the passing one
          go into the QPI.
        </p>
      </Section>

      <Section kicker="Honors" title="Where the cutoffs are" delay={160}>
        {/* One QPI line from 3.00 to 4.00 with every cutoff marked */}
        <div className="px-6 pt-16 pb-2 sm:px-8">
          <div className="relative h-2 rounded-full bg-gradient-to-r from-line via-brand/40 to-brand">
            {markers.map((m, i) => (
              <div
                key={m.min}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ left: onScale(m.min) }}
              >
                <span
                  className={`block size-3 rounded-full border-2 border-paper ${
                    m.honor ? 'bg-amber-500' : 'bg-brand'
                  } ${m.honor && m.list ? 'ring-2 ring-brand' : ''}`}
                />
                {/* Labels alternate above and below the line so neighbours never collide. */}
                <span
                  className={`absolute left-1/2 flex -translate-x-1/2 flex-col items-center text-center leading-tight ${
                    i % 2 === 0 ? 'bottom-4 flex-col-reverse' : 'top-4'
                  }`}
                >
                  <span className="text-[11px] font-extrabold text-ink tabular-nums">
                    {m.min.toFixed(2)}
                  </span>
                  {m.labels.map((label) => (
                    <span
                      key={label}
                      className={`text-[10.5px] font-semibold whitespace-nowrap ${
                        honors.some((h) => short(h.label) === label)
                          ? 'text-amber-700'
                          : 'text-brand'
                      }`}
                    >
                      {label}
                    </span>
                  ))}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-14 flex justify-between text-[11px] text-ink-faint tabular-nums">
            <span>3.00</span>
            <span>4.00</span>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-line p-4">
            <p className="flex items-center gap-2 text-[14px] font-bold text-ink">
              <span className="size-2.5 rounded-full bg-amber-500" /> Graduation honors
            </p>
            <p className="mt-0.5 text-[12px] text-ink-faint">Cumulative QPI</p>
            <ul className="mt-3 divide-y divide-line">
              {honors.map((h) => (
                <li key={h.label} className="flex items-center justify-between py-2 text-[13px]">
                  <span className="rounded-full bg-amber-100 px-2 py-px text-[11.5px] font-bold text-amber-800">
                    {h.label}
                  </span>
                  <span className="font-mono text-ink-muted">{h.range}</span>
                </li>
              ))}
            </ul>
            <ul className="mt-3 space-y-1.5">
              <Requirement>No F or FD in any subject</Requirement>
              <Requirement>At least 80% of required courses taken at AdDU</Requirement>
              <Requirement>For transferees, only AdDU grades count</Requirement>
            </ul>
          </div>

          <div className="rounded-xl border border-line p-4">
            <p className="flex items-center gap-2 text-[14px] font-bold text-ink">
              <span className="size-2.5 rounded-full bg-brand" /> President’s and Dean’s List
            </p>
            <p className="mt-0.5 text-[12px] text-ink-faint">One semester’s QPI</p>
            <ul className="mt-3 divide-y divide-line">
              {lists.map((l) => (
                <li key={l.label} className="flex items-center justify-between py-2 text-[13px]">
                  <span className="rounded-full bg-amber-100 px-2 py-px text-[11.5px] font-bold text-amber-800">
                    {l.label}
                  </span>
                  <span className="font-mono text-ink-muted">{l.range}</span>
                </li>
              ))}
            </ul>
            <ul className="mt-3 space-y-1.5">
              <Requirement>At least {LIST_MIN_UNITS} units that semester</Requirement>
              <Requirement>No F or FD that semester</Requirement>
              <Requirement>Perk: unlimited cuts the following semester</Requirement>
            </ul>
          </div>
        </div>
      </Section>

      <div
        className="flex animate-rise flex-col items-start justify-between gap-3 rounded-card border border-line bg-paper p-5 sm:flex-row sm:items-center"
        style={{ animationDelay: '240ms' }}
      >
        <p className="text-[12.5px] leading-relaxed text-ink-muted">
          Rules from the{' '}
          <a
            href={POLICY_URL}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-brand hover:underline"
          >
            AdDU Academic Policies
          </a>
          . Unitly is unofficial: your SIS grades and the Registrar have the final word.
        </p>
        <Link
          to="/calculator"
          className="press group inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-[13px] font-bold text-white shadow-[0_8px_20px_-10px_rgb(3_62_165/0.8)] hover:bg-brand-hover"
        >
          Work out my QPI
          <ArrowRight
            aria-hidden
            className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
          />
        </Link>
      </div>
    </Page>
  );
}
