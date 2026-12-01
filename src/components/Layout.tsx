import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { KEYS, readItem, writeItem } from '../lib/storage';
import {
  BookOpen,
  Calculator,
  CalendarCheck,
  CalendarDays,
  ChartLine,
  House,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Smartphone,
  Sun,
} from 'lucide-react';
import { SidebarSlotContext } from './sidebarSlot';
import { useThemePreference, type ThemePreference } from '../hooks/useTheme';

const THEMES: Record<ThemePreference, { label: string; Icon: typeof Sun; next: ThemePreference }> =
  {
    system: { label: 'System', Icon: Monitor, next: 'light' },
    light: { label: 'Light', Icon: Sun, next: 'dark' },
    dark: { label: 'Dark', Icon: Moon, next: 'system' },
  };

/** `phoneTab: false` keeps a link out of the phone tab bar (it lives in the header there). */
const navLinks: {
  to: string;
  label: string;
  short: string;
  Icon: typeof House;
  end: boolean;
  phoneTab?: boolean;
}[] = [
  { to: '/', label: 'Home', short: 'Home', Icon: House, end: true },
  { to: '/calculator', label: 'QPI calculator', short: 'QPI', Icon: ChartLine, end: false },
  { to: '/semester', label: 'Semester QPI', short: 'Semester', Icon: CalendarCheck, end: false },
  { to: '/grades', label: 'Grade calculator', short: 'Grades', Icon: Calculator, end: false },
  { to: '/schedule', label: 'Schedule', short: 'Schedule', Icon: CalendarDays, end: false },
  {
    to: '/how-it-works',
    label: 'About QPI',
    short: 'About',
    Icon: BookOpen,
    end: false,
    phoneTab: false,
  },
];

/**
 * App shell: a slim top bar; on desktop a left sidebar (page slot + navigation) that collapses
 * to an icon rail, on phones a bottom tab bar. Pages lay out their own content area.
 */
export default function Layout() {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [collapsed, setCollapsed] = useState(() => readItem(KEYS.sidebarCollapsed) === '1');
  const sidebar = useMemo(() => ({ slot, collapsed }), [slot, collapsed]);
  const toggleSidebar = () =>
    setCollapsed((c) => {
      writeItem(KEYS.sidebarCollapsed, c ? null : '1');
      return !c;
    });
  const { pathname } = useLocation();
  const [theme, setTheme] = useThemePreference();
  const ThemeIcon = THEMES[theme].Icon;
  const current = navLinks.find((l) => (l.end ? pathname === l.to : pathname.startsWith(l.to)));

  return (
    <SidebarSlotContext.Provider value={sidebar}>
      <div className="flex min-h-dvh flex-col bg-canvas">
        <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
          <div className="flex h-12 items-center gap-2 px-4 lg:px-3">
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden size-8 place-items-center rounded-md text-ink-faint transition-colors hover:bg-surface hover:text-ink lg:grid"
            >
              {collapsed ? (
                <PanelLeftOpen aria-hidden className="size-4" />
              ) : (
                <PanelLeftClose aria-hidden className="size-4" />
              )}
            </button>
            <Link
              to="/"
              className="flex shrink-0 items-center gap-2 text-[15px] font-extrabold tracking-tight text-ink"
            >
              <img
                src={`${import.meta.env.BASE_URL}logo.png`}
                alt=""
                width={24}
                height={24}
                className="size-6 rounded-[22%]"
              />
              <span>
                Unit<span className="text-brand">ly</span>
              </span>
            </Link>
            {current && current.to !== '/' && (
              <span className="hidden min-w-0 items-center gap-2 text-[13px] text-ink-faint sm:flex">
                <span aria-hidden>/</span>
                <span className="truncate font-medium text-ink-muted">{current.label}</span>
              </span>
            )}
            <span className="ml-auto hidden items-center gap-1.5 text-xs text-ink-faint sm:flex">
              <Smartphone aria-hidden className="size-3.5" />
              Saved on this device
            </span>
            {/* On phones About isn't a tab, so it sits here as an icon. */}
            <NavLink
              to="/how-it-works"
              aria-label="About QPI"
              title="About QPI"
              className={({ isActive }) =>
                `press ml-auto grid size-8 place-items-center rounded-full border transition-colors sm:ml-3 lg:hidden ${
                  isActive
                    ? 'border-brand/30 bg-brand-soft text-brand'
                    : 'border-line text-ink-muted hover:bg-surface hover:text-ink'
                }`
              }
            >
              <BookOpen aria-hidden className="size-4" />
            </NavLink>
            <button
              type="button"
              onClick={() => setTheme(THEMES[theme].next)}
              aria-label={`Theme: ${THEMES[theme].label}. Switch to ${THEMES[THEMES[theme].next].label}`}
              title={`Theme: ${THEMES[theme].label} (click for ${THEMES[THEMES[theme].next].label})`}
              className="press ml-2 inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-2.5 text-[12px] font-semibold text-ink-muted transition-colors hover:bg-surface hover:text-ink sm:ml-3"
            >
              <span key={theme} className="inline-flex animate-pop">
                <ThemeIcon aria-hidden className="size-3.5" />
              </span>
              {THEMES[theme].label}
            </button>
          </div>
        </header>

        <div
          className={`flex-1 lg:grid ${collapsed ? 'lg:grid-cols-[3.5rem_minmax(0,1fr)]' : 'lg:grid-cols-[15rem_minmax(0,1fr)]'}`}
        >
          <aside className="sticky top-12 hidden h-[calc(100dvh-3rem)] flex-col overflow-x-hidden overflow-y-auto border-r border-line bg-paper lg:flex">
            {/* The page slot stays mounted while collapsed so its portal keeps working; it's just hidden. */}
            <div
              ref={setSlot}
              className={`border-b border-line empty:hidden ${collapsed ? 'hidden' : ''}`}
            />
            <nav className={`space-y-0.5 ${collapsed ? 'p-2' : 'p-3'}`} aria-label="Main">
              {navLinks.map(({ to, label, Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  title={collapsed ? label : undefined}
                  aria-label={collapsed ? label : undefined}
                  className={({ isActive }) =>
                    `flex items-center rounded-lg text-[13.5px] transition-colors ${
                      collapsed ? 'justify-center py-2.5' : 'gap-2.5 px-2.5 py-2'
                    } ${isActive ? 'bg-brand-soft font-bold text-brand' : 'font-medium text-ink-muted hover:bg-surface hover:text-ink'}`
                  }
                >
                  <Icon aria-hidden className={collapsed ? 'size-5' : 'size-4'} />
                  {!collapsed && label}
                </NavLink>
              ))}
            </nav>
            {!collapsed && (
              <p className="mt-auto px-5 py-4 text-[11.5px] leading-relaxed text-ink-faint">
                Unofficial student project. Not affiliated with Ateneo de Davao University.
              </p>
            )}
          </aside>

          {/* Home is fully blue edge to edge, so it carries its own bottom space and disclaimer. */}
          <main className={`min-w-0 ${pathname === '/' ? '' : 'pb-20 lg:pb-0'}`}>
            {/* Each page settles in when you navigate to it. */}
            <div key={pathname} className="animate-page-in">
              <Outlet />
            </div>
            {pathname !== '/' && (
              <p className="px-4 pt-2 pb-6 text-center text-[11.5px] text-ink-faint lg:hidden">
                Unofficial student project. Not affiliated with Ateneo de Davao University.
              </p>
            )}
          </main>
        </div>

        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        >
          {navLinks
            .filter((l) => l.phoneTab !== false)
            .map(({ to, short, Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 py-2 text-[11px] ${isActive ? 'font-bold text-brand' : 'font-medium text-ink-faint'}`
                }
              >
                <Icon aria-hidden className="size-5" />
                {short}
              </NavLink>
            ))}
        </nav>
      </div>
    </SidebarSlotContext.Provider>
  );
}
