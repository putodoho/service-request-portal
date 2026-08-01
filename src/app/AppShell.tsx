import { Link, Outlet } from 'react-router-dom';

export function AppShell() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link
            to="/requests"
            className="flex items-center gap-2 font-semibold text-slate-900"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-sm text-white"
            >
              CS
            </span>
            <span className="hidden sm:inline">Customer Service Request Portal</span>
            <span className="sm:hidden">CS Request Portal</span>
          </Link>
          {/* Day 4: user menu with sign-out lands here */}
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600"
          >
            DV
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
