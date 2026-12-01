import { Link } from 'react-router-dom';
import { TitleBand } from '../components/PageHeader';

const steps = [
  { title: 'Pick your program', body: 'Every subject and its units, already filled in' },
  { title: 'Type your grades', body: 'Letters or numbers; the QPI moves as you go' },
  { title: 'Check your honors', body: 'Latin honors, plus Dean’s and President’s List' },
];

/** Sample readout on the welcome card (illustrative numbers). */
const sample = [
  { label: 'First Year', qpi: '3.48', strong: true },
  { label: '1st Semester', qpi: '3.41' },
  { label: '2nd Semester', qpi: '3.55' },
];

export default function Landing() {
  return (
    <TitleBand className="flex min-h-[calc(100dvh-3rem)] flex-col">
      <section className="mx-auto w-full max-w-4xl flex-1 px-4 pt-6 pb-8 sm:px-6 sm:pt-12 lg:flex lg:items-center lg:py-16">
        <div className="grid gap-8 rounded-2xl border border-line bg-paper p-6 shadow-[0_30px_60px_-30px_rgb(2_20_60/0.55)] sm:p-10 md:grid-cols-2 md:gap-12">
          <div>
            <img src="/logo.png" alt="" width={28} height={28} className="size-7 rounded-[22%]" />
            <h1 className="mt-6 text-[2.25rem] leading-[1.05] font-extrabold tracking-tight text-ink sm:text-[2.5rem]">
              Your QPI,
              <br />
              worked out.
            </h1>
            <p className="mt-4 text-[14.5px] leading-relaxed text-ink-muted">
              Your AdDU curriculum is already here. Type your grades and your semestral, yearly and
              cumulative QPI update as you go.
            </p>
            <ol className="mt-7 space-y-4">
              {steps.map((s, i) => (
                <li key={s.title} className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-md bg-brand-soft text-[12px] font-extrabold text-brand">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-[13.5px] font-bold text-ink">{s.title}</span>
                    <span className="block text-[12.5px] text-ink-faint">{s.body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex flex-col">
            <div className="rounded-xl border border-line bg-surface p-5">
              <div className="flex items-center justify-between">
                <p className="eyebrow">Cumulative QPI</p>
                <span className="text-[11px] font-semibold text-ink-faint">Sample</span>
              </div>
              <div className="mt-2 flex items-end gap-3">
                <span className="figure text-[3.25rem] text-ink">3.52</span>
                <span className="mb-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11.5px] font-bold text-amber-800">
                  Cum Laude
                </span>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-line">
                <div className="h-full w-[38%] rounded-full bg-brand" />
              </div>
              <ul className="mt-4 divide-y divide-line text-[13px]">
                {sample.map((r) => (
                  <li key={r.label} className="flex justify-between py-2">
                    <span className={r.strong ? 'font-bold text-ink' : 'text-ink-muted'}>
                      {r.label}
                    </span>
                    <span className="font-extrabold text-ink tabular-nums">{r.qpi}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 space-y-2 md:mt-auto md:pt-6">
              <Link
                to="/calculator"
                className="flex h-11 w-full items-center justify-center rounded-lg bg-brand text-[14px] font-bold text-white transition-colors hover:bg-brand-hover"
              >
                Open the calculator
              </Link>
              <Link
                to="/schedule"
                className="flex h-10 w-full items-center justify-center rounded-lg text-[13.5px] font-bold text-ink hover:bg-surface"
              >
                Make my schedule
              </Link>
              <p className="pt-2 text-center text-[12px] text-ink-faint">
                No login. Everything stays on this device.
              </p>
            </div>
          </div>
        </div>
      </section>
      <p className="px-4 pb-24 text-center text-[11.5px] text-ice/80 lg:pb-6">
        Unofficial student project. Not affiliated with Ateneo de Davao University.
      </p>
    </TitleBand>
  );
}
