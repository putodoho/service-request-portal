import { Link } from 'react-router-dom';
import type { ServiceRequest } from '../../../types/domain';
import { formatDateTime } from '../../../shared/utils/formatDate';
import { PriorityBadge } from './PriorityBadge';
import { StatusBadge } from './StatusBadge';

/** Mobile view: stacked cards from the design reference. Hidden at `md` and up. */
export function RequestCards({ items }: { items: ServiceRequest[] }) {
  return (
    <ul className="flex flex-col gap-3 md:hidden">
      {items.map((request) => (
        <li key={request.id}>
          <Link
            to={`/requests/${request.id}`}
            className="block rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-300"
          >
            <p className="font-medium text-slate-900">{request.title}</p>
            <p className="mt-0.5 font-mono text-xs text-slate-500">{request.id}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={request.status} />
              <PriorityBadge priority={request.priority} />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {request.requesterName} · {formatDateTime(request.createdAt)}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
