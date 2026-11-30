import { useRef } from "react";

interface Props {
  onExport: () => void;
  onImport: (file: File) => void;
  onClearGrades: () => void;
  onReset: () => void;
  hasData: boolean;
}

const btn =
  "inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40";
const neutral =
  "border-slate-200 bg-white text-slate-700 hover:border-addu hover:text-addu dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-addu-light dark:hover:text-addu-light";
const danger =
  "border-slate-200 bg-white text-slate-600 hover:border-red-400 hover:text-red-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-red-500 dark:hover:text-red-400";

export function Toolbar({ onExport, onImport, onClearGrades, onReset, hasData }: Props) {
  const file = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={`${btn} ${neutral}`} onClick={onExport} disabled={!hasData}>
        Export backup
      </button>
      <button type="button" className={`${btn} ${neutral}`} onClick={() => file.current?.click()}>
        Import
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
      <span className="flex-1" />
      <button type="button" className={`${btn} ${danger}`} onClick={onClearGrades} disabled={!hasData}>
        Clear grades
      </button>
      <button type="button" className={`${btn} ${danger}`} onClick={onReset} disabled={!hasData}>
        Reset program
      </button>
    </div>
  );
}
