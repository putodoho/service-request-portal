import { ApiError } from '../api/client';
import { userManager } from '../../features/auth/authConfig';

interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
}

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const problem = error instanceof ApiError ? error.problem : undefined;
  const isSessionExpired = error instanceof ApiError && error.status === 401;

  if (isSessionExpired) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center gap-3 rounded-lg border border-slate-200 bg-white px-6 py-16 text-center"
      >
        <div
          className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-2xl"
          aria-hidden="true"
        >
          🔒
        </div>
        <p className="font-medium text-slate-900">Your session has expired</p>
        <p className="text-sm text-slate-500">Please sign in again to continue.</p>
        <button
          type="button"
          onClick={() => void userManager.signinRedirect()}
          className="mt-1 rounded-md bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Sign in again
        </button>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-lg border border-slate-200 bg-white px-6 py-16 text-center"
    >
      <div
        className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-2xl"
        aria-hidden="true"
      >
        ⚠️
      </div>
      <p className="font-medium text-slate-900">
        {problem?.title ?? 'Something went wrong'}
      </p>
      <p className="text-sm text-slate-500">
        {problem?.detail ?? "We couldn't load the data. Please try again."}
      </p>
      {problem?.traceId && (
        <p className="font-mono text-xs text-slate-400">
          Trace ID: {problem.traceId}
        </p>
      )}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 rounded-md bg-brand-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          Retry
        </button>
      )}
    </div>
  );
}
