import { Link } from 'react-router-dom';
import Card from '../components/Card';
import PageHeader from '../components/PageHeader';

const features = [
  {
    title: 'Your real curriculum',
    body: 'Pick your AdDU program and every subject, unit and semester is already laid out.',
  },
  {
    title: 'Instant QPI',
    body: 'Semestral, yearly and cumulative QPI update as you type, with honors and Dean’s List badges.',
  },
  {
    title: 'What-if planning',
    body: 'Type grades you’re aiming for in future semesters and see where your QPI lands.',
  },
  {
    title: 'Schedule maker',
    body: 'Paste your schedule from SIS and get a clean weekly timetable you can save as an image.',
  },
];

export default function Landing() {
  return (
    <section className="space-y-6 sm:space-y-8">
      <PageHeader title="Your QPI, instantly.">
        A free QPI calculator and schedule planner for Ateneo de Davao students. No login — everything stays in your
        browser.
      </PageHeader>
      <Card className="space-y-6">
        <div className="flex flex-wrap gap-3">
          <Link
            to="/calculator"
            className="inline-block rounded-full bg-brand px-5 py-2.5 text-sm font-medium text-white shadow-raise transition-colors hover:bg-brand-hover"
          >
            Open calculator
          </Link>
          <Link
            to="/schedule"
            className="inline-block rounded-full px-5 py-2.5 text-sm font-medium text-brand ring-1 ring-line ring-inset transition-colors hover:bg-surface"
          >
            Make my schedule
          </Link>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {features.map((f) => (
            <li key={f.title} className="rounded-xl bg-surface p-4">
              <h2 className="font-semibold text-ink">{f.title}</h2>
              <p className="mt-1 text-sm text-ink-muted">{f.body}</p>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}
