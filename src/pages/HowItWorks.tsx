import Card from '../components/Card';
import PageHeader from '../components/PageHeader';
import { GRADE_POINTS, NEUTRAL_LABELS, NEUTRAL_MARKS } from '../lib/grades';
import { HONORS, LIST_MIN_UNITS, SEMESTER_LISTS } from '../lib/qpi';

const LETTERS = ['A', 'B+', 'B', 'C+', 'C', 'D', 'F', 'FD'];
const POLICY_URL = 'https://www.addu.edu.ph/academic-policies/';

/** "3.80 – 4.00", "3.60 – 3.79", … from a descending list of minimums. */
function ranges(mins: readonly { min: number; label: string }[]) {
  return mins.map((t, i) => ({
    label: t.label,
    range: `${t.min.toFixed(2)} – ${i === 0 ? '4.00' : (mins[i - 1].min - 0.01).toFixed(2)}`,
  }));
}

export default function HowItWorks() {
  return (
    <section className="space-y-6 sm:space-y-8">
      <PageHeader title="How QPI Works" />

      <Card className="space-y-3">
        <h2 className="font-serif text-2xl font-bold text-ink">The formula</h2>
        <p className="rounded-xl bg-surface p-4 text-center font-mono text-sm text-ink sm:text-base">
          QPI = Σ (grade point × units) ÷ Σ units
        </p>
        <p className="text-sm text-ink-muted">
          Example: an A (4.0) in a 3-unit subject and a C (2.0) in a 2-unit subject gives (12 + 4) ÷ 5 ={' '}
          <strong className="text-ink">3.20</strong>. Bigger subjects pull harder.
        </p>
        <p className="text-sm text-ink-muted">
          Yearly and cumulative QPI pool all the units together — they are not an average of your semester QPIs. The
          official QPI is rounded off to four decimal places, and honors are checked against that value.
        </p>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-serif text-2xl font-bold text-ink">Grade points</h2>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {LETTERS.map((g) => (
            <div key={g} className="rounded-xl bg-surface p-3 text-center">
              <div className="font-mono text-lg font-bold text-brand">{g}</div>
              <div className="text-xs text-ink-muted">{GRADE_POINTS[g].toFixed(1)}</div>
            </div>
          ))}
        </div>
        <p className="text-sm text-ink-muted">
          <span className="font-mono font-semibold text-ink">FD</span> is Failure Debarred, given for absences over
          the limit. It counts as 0, like an F.
        </p>
        <div className="text-sm text-ink-muted">
          <p className="mb-2">These marks don’t count toward your QPI (they add no points and no units):</p>
          <ul className="flex flex-wrap gap-2">
            {NEUTRAL_MARKS.map((m) => (
              <li key={m} className="rounded-full bg-surface px-3 py-1">
                <span className="font-mono font-semibold text-ink">{m}</span> {NEUTRAL_LABELS[m]}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-ink-muted">
          <strong className="font-semibold text-ink">ASF and NSTP are not included in the QPI</strong>, even though they
          carry units. They still have to be passed: an F or FD in ASF means dismissal. Subjects with 0 units are left
          out too.
        </p>
        <p className="text-sm text-ink-muted">
          A subject you failed and retook counts twice: both the failed and the passing grade go into the QPI.
        </p>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-serif text-2xl font-bold text-ink">Graduation honors</h2>
        <ul className="divide-y divide-line text-sm">
          {ranges(HONORS).map((h) => (
            <li key={h.label} className="flex justify-between py-2">
              <span className="text-ink">{h.label}</span>
              <span className="font-mono text-ink-muted">{h.range} cumulative</span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-ink-muted">
          You also need no F or FD in any subject, and at least 80% of your required courses taken at AdDU. For
          transferees, only grades earned at AdDU count.
        </p>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-serif text-2xl font-bold text-ink">President’s and Dean’s List</h2>
        <ul className="divide-y divide-line text-sm">
          {ranges(SEMESTER_LISTS).map((l) => (
            <li key={l.label} className="flex justify-between py-2">
              <span className="text-ink">{l.label}</span>
              <span className="font-mono text-ink-muted">{l.range} in a semester</span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-ink-muted">
          You need at least {LIST_MIN_UNITS} units that semester and no F or FD. Honor students get unlimited cuts the
          following semester.
        </p>
      </Card>

      <p className="text-xs text-ink-muted">
        Rules from the{' '}
        <a href={POLICY_URL} target="_blank" rel="noreferrer" className="font-medium text-brand underline">
          AdDU Academic Policies
        </a>
        . Unitly is unofficial; your SIS grades and the Registrar have the final word.
      </p>
    </section>
  );
}
