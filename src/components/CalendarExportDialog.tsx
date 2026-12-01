import { useState } from 'react';
import { Check, Download } from 'lucide-react';
import { Modal } from './Modal';
import { buildIcs, countEvents, defaultSemesterDates } from '../lib/ics';
import { downloadBlob } from '../lib/shareImage';
import type { Subject } from '../types/schedule';

interface Props {
  subjects: Subject[];
  onClose: () => void;
}

const dateField =
  'mt-1 block h-10 w-full rounded-lg border border-line bg-paper px-3 text-[14px] text-ink focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none';

/** Download the class schedule as a calendar file, with steps for adding it to Google Calendar. */
export function CalendarExportDialog({ subjects, onClose }: Props) {
  const [dates, setDates] = useState(defaultSemesterDates);
  const [done, setDone] = useState(false);
  const valid = Boolean(dates.start && dates.end && dates.start <= dates.end);
  const events = countEvents(subjects);

  const download = () => {
    const ics = buildIcs(subjects, dates);
    downloadBlob(
      new Blob([ics], { type: 'text/calendar;charset=utf-8' }),
      'unitly-class-schedule.ics',
    );
    setDone(true);
  };

  return (
    <Modal
      title="Add to calendar"
      subtitle="Every class becomes a weekly event, from your first day of classes to your last."
      onClose={onClose}
      width="max-w-md"
      bodyClassName="space-y-5 px-5 py-4"
      footer={() => (
        <button
          type="button"
          onClick={download}
          disabled={!valid}
          className="press inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-2 text-sm font-medium text-white shadow-[0_8px_20px_-10px_rgb(3_62_165/0.8)] hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span key={String(done)} className="inline-flex animate-pop">
            {done ? <Check className="size-4" /> : <Download className="size-4" />}
          </span>
          {done ? 'Download again' : 'Download calendar file'}
        </button>
      )}
    >
      {() => (
        <>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-[12.5px] font-semibold text-ink-muted">
              First day of classes
              <input
                type="date"
                value={dates.start}
                onChange={(e) => setDates((d) => ({ ...d, start: e.target.value }))}
                className={dateField}
              />
            </label>
            <label className="text-[12.5px] font-semibold text-ink-muted">
              Last day of classes
              <input
                type="date"
                value={dates.end}
                min={dates.start}
                onChange={(e) => setDates((d) => ({ ...d, end: e.target.value }))}
                className={dateField}
              />
            </label>
          </div>
          {!valid && (
            <p className="-mt-2 text-[12.5px] text-red-600">
              The last day has to be on or after the first day.
            </p>
          )}

          <p className="rounded-xl bg-surface px-4 py-3 text-[13px] text-ink-muted">
            <b className="text-ink">{subjects.length}</b> subject{subjects.length === 1 ? '' : 's'}{' '}
            → <b className="text-ink">{events}</b> weekly event{events === 1 ? '' : 's'}, in
            Philippine time, with rooms.
          </p>

          <div className="space-y-3 text-[13px] leading-relaxed text-ink-muted">
            <div>
              <p className="font-bold text-ink">On your phone</p>
              <p>
                Open the downloaded file and choose Google Calendar (or Calendar) to add the events.
              </p>
            </div>
            <div>
              <p className="font-bold text-ink">On a computer</p>
              <p>
                In Google Calendar, open{' '}
                <a
                  href="https://calendar.google.com/calendar/r/settings/export"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-brand hover:underline"
                >
                  Settings → Import &amp; export
                </a>
                , choose the file, pick a calendar and click Import.
              </p>
            </div>
            <p className="text-[12px] text-ink-faint">
              Changed schedule later? Delete the old events and import a new file. The calendar
              doesn’t update by itself.
            </p>
          </div>
        </>
      )}
    </Modal>
  );
}
