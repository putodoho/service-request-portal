import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ServiceRequestStatus } from '../../../types/domain';
import { ApiError } from '../../../shared/api/client';
import { ErrorState } from '../../../shared/components/ErrorState';
import { formatDateTime } from '../../../shared/utils/formatDate';
import { allowedTransitions } from '../statusTransitions';
import { STATUS_LABELS } from '../labels';
import { transitionActionLabel } from '../transitionLabels';
import { useRequestQuery } from '../hooks/useRequestQuery';
import { useUpdateStatusMutation } from '../hooks/useUpdateStatusMutation';
import { ChangeStatusModal } from '../components/ChangeStatusModal';
import { PriorityBadge } from '../components/PriorityBadge';
import { StatusBadge } from '../components/StatusBadge';

export function RequestDetailPage() {
  const { requestId = '' } = useParams();
  const { data, isPending, isError, error, refetch } = useRequestQuery(requestId);
  const mutation = useUpdateStatusMutation(requestId);
  const [pendingTransition, setPendingTransition] =
    useState<ServiceRequestStatus | null>(null);
  const [hasConflict, setHasConflict] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  if (isPending) {
    return (
      <div
        aria-hidden="true"
        className="animate-pulse rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="h-4 w-32 rounded bg-slate-200" />
        <div className="mt-4 h-6 w-2/3 rounded bg-slate-200" />
        <div className="mt-6 h-3 w-full rounded bg-slate-200" />
        <div className="mt-2 h-3 w-5/6 rounded bg-slate-200" />
      </div>
    );
  }

  if (isError) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-slate-200 bg-white px-6 py-16 text-center">
          <p className="font-medium text-slate-900">Service request not found</p>
          <p className="text-sm text-slate-500">{error.problem.detail}</p>
          <Link
            to="/requests"
            className="mt-1 rounded-md bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Back to requests
          </Link>
        </div>
      );
    }
    return <ErrorState error={error} onRetry={() => void refetch()} />;
  }

  const transitions = allowedTransitions(data.status);

  const confirmTransition = (note: string | undefined): void => {
    if (!pendingTransition) return;
    mutation.mutate(
      {
        status: pendingTransition,
        version: data.version,
        ...(note ? { note } : {}),
      },
      {
        onSuccess: (updated) => {
          setPendingTransition(null);
          setAnnouncement(`Status updated to ${STATUS_LABELS[updated.status]}.`);
        },
        onError: (err) => {
          if (err instanceof ApiError && err.status === 409) {
            setPendingTransition(null);
            setHasConflict(true);
          }
          // 422 stays visible inside the modal.
        },
      },
    );
  };

  const refreshAfterConflict = (): void => {
    setHasConflict(false);
    mutation.reset();
    void refetch();
  };

  return (
    <article className="flex flex-col gap-4">
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <Link to="/requests" className="text-sm text-brand-700 hover:underline">
        ← Back to requests
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{data.title}</h1>
          <p className="mt-1 font-mono text-xs text-slate-500">{data.id}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={data.status} />
          <PriorityBadge priority={data.priority} />
        </div>
      </header>

      {hasConflict && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3"
        >
          <div>
            <p className="text-sm font-medium text-amber-900">
              This request was updated by someone else.
            </p>
            <p className="text-sm text-amber-800">
              Refresh to see the latest version.
            </p>
          </div>
          <button
            type="button"
            onClick={refreshAfterConflict}
            className="rounded-md border border-amber-300 bg-white px-3 py-1.5 text-sm font-medium text-amber-900 hover:bg-amber-100"
          >
            Refresh
          </button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="flex flex-col gap-4">
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Description</h2>
            <p className="mt-2 text-sm whitespace-pre-wrap text-slate-700">
              {data.description}
            </p>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Details</h2>
            <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Category</dt>
                <dd className="mt-0.5 text-slate-900">{data.category}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Requester</dt>
                <dd className="mt-0.5 text-slate-900">
                  {data.requesterName}{' '}
                  <span className="text-slate-500">({data.requesterEmail})</span>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Created</dt>
                <dd className="mt-0.5 text-slate-900">
                  {formatDateTime(data.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Last updated</dt>
                <dd className="mt-0.5 text-slate-900">
                  {formatDateTime(data.updatedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Version</dt>
                <dd className="mt-0.5 font-mono text-xs text-slate-500">
                  v{data.version}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <aside className="self-start rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Change status</h2>
          {transitions.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">
              This request is closed. No further changes are allowed.
            </p>
          ) : (
            <>
              <p className="mt-1 text-sm text-slate-500">
                Choose the next status for this request.
              </p>
              <div className="mt-3 flex flex-col gap-2">
                {transitions.map((to, index) => (
                  <button
                    key={to}
                    type="button"
                    onClick={() => setPendingTransition(to)}
                    className={
                      index === 0
                        ? 'rounded-md bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700'
                        : 'rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50'
                    }
                  >
                    {transitionActionLabel(data.status, to)}
                  </button>
                ))}
              </div>
            </>
          )}
        </aside>
      </div>

      {pendingTransition && (
        <ChangeStatusModal
          from={data.status}
          to={pendingTransition}
          isPending={mutation.isPending}
          error={mutation.error}
          onConfirm={confirmTransition}
          onCancel={() => {
            setPendingTransition(null);
            mutation.reset();
          }}
        />
      )}
    </article>
  );
}
