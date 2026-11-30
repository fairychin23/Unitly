import { Link, NavLink, Outlet } from 'react-router-dom';

const navLinks = [
  { to: '/calculator', label: 'Calculator', shortLabel: 'Calculator' },
  { to: '/schedule', label: 'Schedule', shortLabel: 'Schedule' },
  { to: '/how-it-works', label: 'How QPI Works', shortLabel: 'How' },
];

export default function Layout() {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <div>
        <header className="border-b border-line bg-paper">
          <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6">
            <Link
              to="/"
              className="flex shrink-0 items-center gap-2 font-serif text-2xl font-bold text-navy"
            >
              <img
                src="/logo.png"
                alt=""
                width={28}
                height={28}
                className="size-7 rounded-[22%] sm:size-8"
              />
              <span>
                Unit<span className="text-brand">ly</span>
              </span>
            </Link>
            <nav className="flex gap-0.5 text-sm sm:gap-1">
              {navLinks.map(({ to, label, shortLabel }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `whitespace-nowrap rounded-full px-2.5 py-1.5 transition-colors sm:px-3 ${
                      isActive
                        ? 'bg-brand-soft font-semibold text-navy'
                        : 'text-ink-muted hover:text-navy'
                    }`
                  }
                >
                  <span className="sm:hidden">{shortLabel}</span>
                  <span className="hidden sm:inline">{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-3xl px-4 pb-10 sm:px-6 sm:pb-14">
          <Outlet />
        </main>
      </div>

      <footer className="mt-auto border-t border-line">
        <p className="mx-auto max-w-3xl px-4 py-6 text-center text-xs text-ink-muted sm:px-6">
          Unofficial student project. Not affiliated with Ateneo de Davao University.
        </p>
      </footer>
    </div>
  );
}
