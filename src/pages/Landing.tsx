import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PixelOcean } from '../components/PixelOcean';
import { BAND_BACKGROUND, Waves } from '../components/Waves';
import { useIsDark } from '../hooks/useTheme';
import { useTweenedNumber } from '../hooks/useTweenedNumber';

const steps = [
  { title: 'Pick your program', body: 'Every subject and its units, already filled in.' },
  { title: 'Type your grades', body: 'Letters or numbers. The QPI moves as you go.' },
  { title: 'Check your honors', body: 'Latin honors, plus Dean’s and President’s List.' },
];

/** Illustrative numbers for the hero cards. */
const years = [
  { label: 'First Year', qpi: '3.48' },
  { label: 'Second Year', qpi: '3.57' },
];

const grades = [
  { code: 'CS 1131', title: 'Computer Programming 1', grade: 'A' },
  { code: 'MATH 2171', title: 'Differential Calculus', grade: 'B+' },
  { code: 'GE 1106', title: 'Purposive Communication', grade: 'A' },
];

export default function Landing() {
  const qpi = useTweenedNumber(3.52, { duration: 1400 });
  const dark = useIsDark();

  return (
    <div className="relative flex min-h-[calc(100dvh-3rem)] flex-col overflow-hidden bg-canvas">
      {/* Pixel sea: blue up top, breaking into dithered spray, with a little boat on the wave */}
      <div className="relative flex flex-1 flex-col">
        <PixelOcean
          tone={dark ? 'night' : 'pale'}
          boatAt={0.5}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        <section className="relative mx-auto grid w-full max-w-6xl flex-1 items-center gap-14 px-5 pt-12 pb-56 sm:px-10 md:pb-40 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:gap-10 lg:px-14 lg:pt-16 lg:pb-36">
          {/* Headline and actions */}
          <div>
            <img
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt=""
              width={36}
              height={36}
              className="size-9 animate-rise rounded-[22%]"
            />
            <h1 className="mt-8 animate-rise text-[3.25rem] leading-[0.98] font-extrabold tracking-[-0.035em] [animation-delay:80ms] sm:text-[4.25rem] lg:text-[4.75rem]">
              <span className="block text-brand">Your QPI,</span>
              <span className="block text-ink">worked out.</span>
            </h1>

            <div className="mt-10 flex animate-rise flex-wrap items-center gap-x-7 gap-y-3 [animation-delay:200ms]">
              <Link
                to="/calculator"
                className="press inline-flex h-12 items-center rounded-lg bg-brand px-6 text-[15px] font-bold text-white shadow-[0_12px_28px_-14px_rgb(3_62_165/0.95)] hover:bg-brand-hover hover:shadow-[0_16px_32px_-14px_rgb(3_62_165/1)]"
              >
                Open the calculator
              </Link>
              <Link
                to="/schedule"
                className="group inline-flex items-center gap-1.5 text-[15px] font-bold text-ink hover:text-brand"
              >
                Make my schedule
                <ArrowRight
                  aria-hidden
                  className="size-4 transition-transform duration-300 ease-out group-hover:translate-x-1"
                />
              </Link>
            </div>
            <p className="mt-6 animate-rise text-[12.5px] text-ink-faint [animation-delay:260ms]">
              No login. Everything stays on this device.
            </p>
          </div>

          {/* Visual: a semester sheet with the blue QPI card resting on it */}
          <div className="relative mx-auto w-full max-w-[400px] md:mr-0">
            {/* Semester sheet (back) */}
            <div className="ml-auto w-[88%] animate-rise rounded-card border border-line bg-paper p-5 shadow-[0_24px_60px_-34px_rgb(11_31_75/0.45)] [animation-delay:200ms]">
              <div className="flex items-center justify-between">
                <p className="text-[12.5px] font-extrabold text-ink">1st Semester</p>
                <span className="animate-pop rounded-full bg-amber-100 px-2 py-px text-[10.5px] font-bold text-amber-800 [animation-delay:1000ms]">
                  President’s List
                </span>
              </div>
              <ul className="mt-3 divide-y divide-line">
                {grades.map((g) => (
                  <li key={g.code} className="flex items-center gap-3 py-2">
                    <span className="w-[4.5rem] shrink-0 text-[12.5px] font-semibold text-ink">
                      {g.code}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[12px] text-ink-muted">
                      {g.title}
                    </span>
                    <span className="grid h-7 w-10 shrink-0 place-items-center rounded-md border border-line text-[12px] font-bold text-ink">
                      {g.grade}
                    </span>
                  </li>
                ))}
              </ul>
              {/* Room for the blue card to overlap */}
              <div className="h-28" />
            </div>

            {/* Blue QPI card (front), the one strong accent */}
            <div
              className="relative isolate -mt-28 w-[78%] animate-rise overflow-hidden rounded-card px-6 pt-5 pb-5 text-white shadow-[0_34px_70px_-30px_rgb(2_30_90/0.8)] [animation-delay:340ms]"
              style={{ background: BAND_BACKGROUND }}
            >
              <Waves className="absolute inset-x-0 bottom-0 -z-10 h-[75%] w-full" />
              <p className="text-[11px] font-bold tracking-[0.06em] text-ice/90 uppercase">
                Cumulative QPI
              </p>
              <div className="mt-1.5 flex items-end gap-2.5">
                <span className="figure text-[3.25rem]">{qpi.toFixed(2)}</span>
                <span className="mb-1.5 animate-pop rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 [animation-delay:900ms]">
                  Cum Laude
                </span>
              </div>
              <ul className="mt-4 divide-y divide-white/15 border-t border-white/15">
                {years.map((y, i) => (
                  <li
                    key={y.label}
                    className="flex animate-fade-in justify-between py-2 text-[13px]"
                    style={{ animationDelay: `${600 + i * 110}ms` }}
                  >
                    <span className="text-ice">{y.label}</span>
                    <span className="font-extrabold tabular-nums">{y.qpi}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>

      {/* Numbered steps, full width like a footer rail */}
      <div className="relative border-t border-line bg-paper/80 backdrop-blur-sm">
        <ol className="mx-auto grid max-w-6xl sm:grid-cols-3">
          {steps.map((s, i) => (
            <li
              key={s.title}
              className="animate-rise border-b border-line px-5 py-6 last:border-b-0 sm:border-r sm:border-b-0 sm:px-10 sm:py-8 sm:first:pl-10 sm:last:border-r-0 lg:first:pl-14"
              style={{ animationDelay: `${320 + i * 90}ms` }}
            >
              <span className="font-mono text-[12px] text-ink-faint">0{i + 1}</span>
              <p className="mt-5 text-[17px] font-bold tracking-tight text-ink sm:mt-7">
                {s.title}
              </p>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted">{s.body}</p>
            </li>
          ))}
        </ol>
        <p className="border-t border-line px-4 pt-4 pb-24 text-center text-[11.5px] text-ink-faint lg:pb-4">
          Unofficial student project. Not affiliated with Ateneo de Davao University.
        </p>
      </div>
    </div>
  );
}
