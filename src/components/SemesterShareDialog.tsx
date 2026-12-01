import { useRef, useState } from 'react';
import { Check, Copy, Download, Share2 } from 'lucide-react';
import { Modal } from './Modal';
import { BAND_BACKGROUND, Waves } from './Waves';
import { parseGrade } from '../lib/grades';
import { formatQpi, formatUnits } from '../lib/qpi';
import type { SemesterResult, SemRow } from '../lib/semesterCalc';
import { canShareFiles, renderPng, shareOrDownload } from '../lib/shareImage';

interface Props {
  term: string;
  rows: SemRow[];
  result: SemesterResult;
  precise: boolean;
  onClose: () => void;
}

/** Preview and share an image of one semester's QPI. */
export function SemesterShareDialog({ term, rows, result, precise, onClose }: Props) {
  const card = useRef<HTMLDivElement>(null);
  const [showSubjects, setShowSubjects] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shareSheet = canShareFiles() && window.matchMedia('(pointer: coarse)').matches;

  const qpi = formatQpi(result.qpi, precise);
  const graded = rows.filter((r) => parseGrade(r.grade).mark !== '');
  const label = term.trim() || 'This semester';

  const shareText = `My ${label} QPI is ${qpi}${result.list ? ` (${result.list})` : ''}. Worked out with Unitly: ${window.location.origin}`;

  const share = async () => {
    if (!card.current) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await renderPng(card.current);
      await shareOrDownload(blob, `unitly-semester-qpi-${qpi}.png`, {
        title: 'My semester QPI',
        text: shareText,
        preferShare: shareSheet,
      });
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError'))
        setError("Couldn't make the image. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Couldn't copy. Your browser blocked the clipboard.");
    }
  };

  return (
    <Modal
      title="Share your semester QPI"
      onClose={onClose}
      width="max-w-md"
      bodyClassName="bg-surface px-5 py-5"
      footer={() => (
        <>
          <button
            type="button"
            onClick={copy}
            className="press inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-ink-muted hover:bg-surface hover:text-ink"
          >
            <span key={String(copied)} className="inline-flex animate-pop">
              {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
            </span>
            {copied ? 'Copied' : 'Copy text'}
          </button>
          <button
            type="button"
            onClick={share}
            disabled={busy}
            className="press inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-2 text-sm font-medium text-white shadow-[0_8px_20px_-10px_rgb(3_62_165/0.8)] hover:bg-brand-hover disabled:cursor-wait disabled:opacity-60"
          >
            {shareSheet ? <Share2 className="size-4" /> : <Download className="size-4" />}
            {busy ? 'Making image…' : shareSheet ? 'Share image' : 'Download image'}
          </button>
        </>
      )}
    >
      {() => (
        <>
          {/* The image: fixed 360px wide so it looks the same on every screen. */}
          <div className="mx-auto w-[360px] max-w-full animate-rise overflow-hidden rounded-card shadow-[0_20px_40px_-24px_rgb(2_20_60/0.6)] [animation-delay:90ms]">
            <div
              ref={card}
              className="force-light relative isolate w-[360px] overflow-hidden px-7 pt-7 pb-6 text-white"
              style={{ background: BAND_BACKGROUND }}
            >
              <Waves className="absolute inset-x-0 bottom-0 -z-10 h-[72%] w-full" />
              <div className="flex items-center gap-2">
                <img
                  src={`${import.meta.env.BASE_URL}logo.png`}
                  alt=""
                  width={22}
                  height={22}
                  className="size-[22px] rounded-[22%] bg-white"
                />
                <span className="text-[14px] font-extrabold tracking-tight">Unitly</span>
              </div>

              <p className="pt-6 text-[13px] leading-snug font-semibold text-ice">{label}</p>
              <p className="mt-4 text-[11px] font-bold tracking-[0.06em] text-ice/90 uppercase">
                Semester QPI
              </p>
              <p className="figure mt-1 text-[4.5rem] leading-none">{qpi}</p>
              {result.list && (
                <span className="mt-3 inline-block animate-pop rounded-full bg-amber-100 px-3 py-1 text-[12px] font-bold text-amber-800 [animation-delay:320ms]">
                  {result.list}
                </span>
              )}

              {graded.length > 0 && (
                <div className="collapse-y" data-open={showSubjects}>
                  <div>
                    <ul className="mt-6 divide-y divide-white/15 border-y border-white/15">
                      {graded.map((r) => (
                        <li
                          key={r.id}
                          className="flex items-baseline justify-between gap-3 py-1.5 text-[12.5px]"
                        >
                          <span className="truncate text-ice">
                            {r.code.trim() || 'Subject'}
                            <span className="ml-1.5 text-ice/60">{formatUnits(r.units)} u</span>
                          </span>
                          <span className="font-extrabold">{parseGrade(r.grade).mark}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <div className="mt-5 flex items-center justify-between text-[11.5px] text-ice/80">
                <span className="tabular-nums">{formatUnits(result.gradedUnits)} units graded</span>
                <span>{window.location.host}</span>
              </div>
            </div>
          </div>

          <div className="mx-auto mt-4 flex w-[360px] max-w-full text-[13px] text-ink-muted">
            <label className="flex cursor-pointer items-center gap-1.5 select-none">
              <input
                type="checkbox"
                checked={showSubjects}
                onChange={(e) => setShowSubjects(e.target.checked)}
                className="size-3.5 accent-addu"
              />
              Show subjects and grades
            </label>
          </div>
          {error && (
            <p className="mx-auto mt-3 w-[360px] max-w-full text-[12.5px] text-red-600">{error}</p>
          )}
        </>
      )}
    </Modal>
  );
}
