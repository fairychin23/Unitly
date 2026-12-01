import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { KEYS, readItem, writeItem } from '../lib/storage';

export type ThemePreference = 'system' | 'light' | 'dark';

const media = () => window.matchMedia('(prefers-color-scheme: dark)');
const EVENT = 'unitly-theme';

function readPreference(): ThemePreference {
  const v = readItem(KEYS.theme);
  return v === 'light' || v === 'dark' ? v : 'system';
}

/** Put the preference on <html data-theme>; "system" removes it so the media query decides. */
function apply(pref: ThemePreference) {
  const root = document.documentElement;
  if (pref === 'system') delete root.dataset.theme;
  else root.dataset.theme = pref;
  // Match the browser's toolbar / status bar to the header.
  const dark = pref === 'dark' || (pref === 'system' && media().matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#101a2e' : '#ffffff');
}

function subscribe(onChange: () => void) {
  const m = media();
  m.addEventListener('change', onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    m.removeEventListener('change', onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

const isDarkNow = () => {
  const pref = readPreference();
  return pref === 'dark' || (pref === 'system' && media().matches);
};

/** Whether the page is currently showing the dark theme (updates live). */
export function useIsDark(): boolean {
  return useSyncExternalStore(subscribe, isDarkNow, () => false);
}

/** The person's theme choice and a setter that saves and applies it. */
export function useThemePreference() {
  const pref = useSyncExternalStore(subscribe, readPreference, () => 'system' as ThemePreference);

  // Keep the toolbar colour right when the system setting flips while on "system".
  useEffect(() => apply(pref), [pref]);
  useEffect(() => subscribe(() => apply(readPreference())), []);

  const setPref = useCallback((next: ThemePreference) => {
    writeItem(KEYS.theme, next === 'system' ? null : next);
    apply(next);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [pref, setPref] as const;
}
