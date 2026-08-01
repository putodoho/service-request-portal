import { useAuth } from 'react-oidc-context';

/** Sign-in screen from the design: a centered card with a single SSO action. */
export function SignInPage() {
  const auth = useAuth();

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 text-center shadow-sm">
        <span
          aria-hidden="true"
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-lg font-semibold text-white"
        >
          CS
        </span>
        <h1 className="mt-4 text-lg font-semibold text-slate-900">
          Customer Service Request Portal
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage and resolve customer service requests efficiently.
        </p>
        {auth.error && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            Sign-in failed: {auth.error.message}
          </p>
        )}
        <button
          type="button"
          onClick={() => void auth.signinRedirect()}
          className="mt-4 w-full rounded-md bg-brand-600 px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Sign in with SSO
        </button>
        <p className="mt-3 text-xs text-slate-400">
          You will be redirected to our secure sign-in provider.
        </p>
      </div>
    </main>
  );
}
