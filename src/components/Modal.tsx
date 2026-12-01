import { useCallback, useEffect, useId, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface Props {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Called once the exit animation has finished. */
  onClose: () => void;
  /** Tailwind max-width class for the panel. */
  width?: string;
  /** Body; gets `close` so actions can animate the dialog out before finishing. */
  children: (close: (after?: () => void) => void) => ReactNode;
  footer?: (close: (after?: () => void) => void) => ReactNode;
  bodyClassName?: string;
}

const EXIT_MS = 230;

/**
 * Dialog shell with enter and exit motion: a bottom sheet that slides up on phones,
 * a centered panel that scales in on larger screens. Escape, backdrop click and the
 * close button all animate out first, then call `onClose`.
 */
export function Modal({
  title,
  subtitle,
  onClose,
  width = 'max-w-2xl',
  children,
  footer,
  bodyClassName = '',
}: Props) {
  const [closing, setClosing] = useState(false);
  const titleId = useId();

  const close = useCallback(
    (after?: () => void) => {
      if (closing) return;
      setClosing(true);
      window.setTimeout(() => {
        after?.();
        onClose();
      }, EXIT_MS);
    },
    [closing, onClose],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [close]);

  // Portal to <body> so `position: fixed` is always relative to the window, even when an
  // ancestor has a transform (page transitions) that would otherwise trap it.
  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center bg-navy/40 backdrop-blur-[2px] sm:items-center sm:p-4 ${
        closing ? 'animate-fade-out' : 'animate-fade-in'
      }`}
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`flex max-h-[92dvh] w-full ${width} flex-col rounded-t-card border border-line bg-paper shadow-[0_30px_80px_-30px_rgb(2_20_60/0.55)] sm:rounded-card ${
          closing
            ? 'animate-sheet-out sm:animate-dialog-out'
            : 'animate-sheet-in sm:animate-dialog-in'
        }`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 pt-5 pb-4">
          <div>
            <h2 id={titleId} className="text-[1.125rem] font-extrabold tracking-tight text-ink">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-ink-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={() => close()}
            aria-label="Close"
            className="-mt-1 -mr-1 rounded-md p-1.5 text-ink-faint transition-colors hover:bg-surface hover:text-ink"
          >
            <X className="size-4 transition-transform duration-300 ease-out hover:rotate-90" />
          </button>
        </header>

        <div className={`min-h-0 flex-1 overflow-y-auto ${bodyClassName}`}>{children(close)}</div>

        {footer && (
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3.5">
            {footer(close)}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
}
