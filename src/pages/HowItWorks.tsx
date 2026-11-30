import Card from '../components/Card';
import PageHeader from '../components/PageHeader';
import { GRADE_POINTS, NEUTRAL_LABELS, NEUTRAL_MARKS } from '../lib/grades';
import { DEANS_LIST_MIN, HONORS } from '../lib/qpi';

const LETTERS = ['A', 'B+', 'B', 'C+', 'C', 'D', 'F', 'FD'];

export default function HowItWorks() {
  return (
    <section className="space-y-6 sm:space-y-8">
      <PageHeader title="How QPI Works">
        Your Quality Point Index is the unit-weighted average of your grade points.
      </PageHeader>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold text-ink">The formula</h2>
        <p className="rounded-xl bg-surface p-4 text-center font-mono text-sm text-ink sm:text-base">
          QPI = Σ (grade point × units) ÷ Σ units
        </p>
        <p className="text-sm text-ink-muted">
          Example: an A (4.0) in a 3-unit subject and a C (2.0) in a 2-unit subject gives (12 + 4) ÷ 5 ={' '}
          <strong className="text-ink">3.20</strong>. Bigger subjects pull harder.
        </p>
        <p className="text-sm text-ink-muted">
          Yearly and cumulative QPI pool all the units together — they are not an average of your semester QPIs.
        </p>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">Grade points</h2>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {LETTERS.map((g) => (
            <div key={g} className="rounded-xl bg-surface p-3 text-center">
              <div className="font-mono text-lg font-bold text-brand">{g}</div>
              <div className="text-xs text-ink-muted">{GRADE_POINTS[g].toFixed(1)}</div>
            </div>
          ))}
        </div>
        <div className="text-sm text-ink-muted">
          <p className="mb-2">These marks don’t count toward your QPI (they add no points and no units):</p>
          <ul className="flex flex-wrap gap-2">
            {NEUTRAL_MARKS.map((m) => (
              <li key={m} className="rounded-full bg-surface px-3 py-1">
                <span className="font-mono font-semibold text-ink">{m}</span> {NEUTRAL_LABELS[m]}
              </li>
            ))}
          </ul>
          <p className="mt-3">Subjects with 0 units, like NSTP or non-credit seminars, are also left out.</p>
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold text-ink">Honors</h2>
        <ul className="divide-y divide-line text-sm">
          {HONORS.map((h) => (
            <li key={h.label} className="flex justify-between py-2">
              <span className="text-ink">{h.label}</span>
              <span className="font-mono text-ink-muted">{h.min.toFixed(2)}+ cumulative</span>
            </li>
          ))}
          <li className="flex justify-between py-2">
            <span className="text-ink">Dean’s List</span>
            <span className="font-mono text-ink-muted">{DEANS_LIST_MIN.toFixed(2)}+ in a semester</span>
          </li>
        </ul>
        <p className="text-xs text-ink-muted">
          These are the standard cutoffs. Check the current AdDU Student Handbook for exact rules, such as minimum grade
          requirements.
        </p>
      </Card>
    </section>
  );
}
