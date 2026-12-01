import { forwardRef, useId, useMemo, useState } from 'react';
import type { Program } from '../types/curriculum';
import { titleCase } from '../lib/text';
import { Search } from 'lucide-react';

interface Props {
  programs: Program[];
  selected: Program | null;
  onSelect: (p: Program) => void;
  autoFocus?: boolean;
}

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

function matches(p: Program, query: string): boolean {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const hay = `${p.code} ${squash(p.code)} ${p.description} ${p.division}`.toLowerCase();
  const squashedQuery = squash(query);
  return (
    tokens.every((t) => hay.includes(t)) ||
    (squashedQuery.length > 1 && squash(p.code).includes(squashedQuery))
  );
}

export const ProgramSelector = forwardRef<HTMLInputElement, Props>(function ProgramSelector(
  { programs, selected, onSelect, autoFocus },
  ref,
) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();

  const results = useMemo(
    () => programs.filter((p) => matches(p, query)).slice(0, 60),
    [programs, query],
  );

  const choose = (p: Program) => {
    onSelect(p);
    setQuery('');
    setOpen(false);
    (document.activeElement as HTMLElement | null)?.blur();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      if (open && results[active]) {
        e.preventDefault();
        choose(results[active]);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <label htmlFor={`${listId}-input`} className="sr-only">
        Degree program
      </label>
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-faint"
        />
        <input
          ref={ref}
          autoFocus={autoFocus}
          id={`${listId}-input`}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && results[active] ? `${listId}-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          value={query}
          placeholder={
            selected
              ? `${selected.code} — change program…`
              : 'Search your program, e.g. BS CS, Nursing, AIS'
          }
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
          className="h-11 w-full rounded-lg border border-line-strong bg-paper pr-4 pl-10 text-[14px] font-medium text-ink outline-none placeholder:font-normal placeholder:text-ink-faint focus:border-addu focus:ring-2 focus:ring-addu/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-addu-light dark:focus:ring-addu-light/20"
        />
      </div>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-40 mt-1.5 max-h-80 w-full overflow-auto rounded-xl bg-paper p-1 shadow-pop dark:border-slate-700 dark:bg-slate-900"
        >
          {results.length === 0 && (
            <li className="px-3 py-3 text-sm text-slate-500">No programs match “{query}”.</li>
          )}
          {results.map((p, i) => (
            <li
              key={p.code}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(p)}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${
                i === active ? 'bg-addu/10 dark:bg-addu-light/15' : ''
              }`}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-semibold text-ink dark:text-slate-100">
                  {p.code}
                  {selected?.code === p.code && (
                    <span className="ml-2 text-xs font-normal text-addu dark:text-addu-light">
                      current
                    </span>
                  )}
                </span>
                <span className="block truncate text-[12.5px] text-ink-muted dark:text-slate-400">
                  {titleCase(p.description)}
                </span>
              </span>
              {p.division && (
                <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {p.division}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});
