import type { ReactNode } from 'react';
import { useAuth } from 'react-oidc-context';
import { SignInPage } from './SignInPage';

/**
 * Route guard: renders children only for an authenticated session.
 * While the OIDC library resolves the session (including the redirect
 * callback) a lightweight splash is shown; unauthenticated visitors get
 * the sign-in screen without losing the URL they asked for.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const auth = useAuth();

  if (auth.isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p role="status" className="text-sm text-slate-500">
          Checking your session…
        </p>
      </main>
    );
  }

  if (!auth.isAuthenticated) {
    return <SignInPage />;
  }

  return <>{children}</>;
}
