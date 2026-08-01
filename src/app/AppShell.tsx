import { useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { useAuth } from 'react-oidc-context';

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || 'U';
}

export function AppShell() {
  const auth = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const profile = auth.user?.profile;
  const displayName =
    profile?.name ?? profile?.preferred_username ?? profile?.email ?? 'User';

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

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2 rounded-full py-1 pr-2 pl-1 hover:bg-slate-100"
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white"
              >
                {initialsOf(displayName)}
              </span>
              <span className="hidden text-sm text-slate-700 md:inline">
                {displayName}
              </span>
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 z-40 mt-1 w-44 rounded-md border border-slate-200 bg-white py-1 shadow-lg"
              >
                <p className="truncate px-3 py-1.5 text-xs text-slate-500">
                  {profile?.email}
                </p>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void auth.signoutRedirect()}
                  className="w-full px-3 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-50"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
