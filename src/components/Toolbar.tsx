import { useRef } from "react";

interface Props {
  onExport: () => void;
  onImport: (file: File) => void;
  onImportSis: () => void;
  onClearGrades: () => void;
  onReset: () => void;
  hasData: boolean;
}

const item =
  "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40";

/** Backup and reset actions, as a quiet list (side panel on desktop, bottom of the page on phones). */
export function Toolbar({ onExport, onImport, onImportSis, onClearGrades, onReset, hasData }: Props) {
  const file = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-1">
      <p className="eyebrow px-2 pb-1">Your data</p>
      <button type="button" className={`${item} text-brand hover:bg-brand-soft`} onClick={onImportSis}>
        Import from SIS
      </button>
      <button type="button" className={`${item} text-ink-muted hover:bg-surface hover:text-ink`} onClick={onExport} disabled={!hasData}>
        Export backup
      </button>
      <button type="button" className={`${item} text-ink-muted hover:bg-surface hover:text-ink`} onClick={() => file.current?.click()}>
        Import backup
      </button>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImport(f);
          e.target.value = "";
        }}
      />
      <button type="button" className={`${item} text-ink-muted hover:bg-surface hover:text-ink`} onClick={onClearGrades} disabled={!hasData}>
        Clear grades
      </button>
      <button type="button" className={`${item} text-ink-muted hover:bg-red-50 hover:text-red-600`} onClick={onReset} disabled={!hasData}>
        Start over
      </button>
    </div>
  );
}
